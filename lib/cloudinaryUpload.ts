// Offline PC version: the file goes to a folder on the PC (streamed, so big videos are fine).
export function uploadLocal(file: File, onProgress: (n: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/local/upload');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      let res: any = null;
      try { res = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && res?.url) {
        onProgress(100);
        resolve(res.url);
      } else reject(new Error(res?.error || 'Upload failed'));
    };
    xhr.onerror = () => reject(new Error('Network error'));
    xhr.send(file);
  });
}

// Uploads a file to Cloudinary (chunked for big files). Returns the secure URL.
export function uploadToCloudinary(file: File, onProgress: (n: number) => void): Promise<string> {
  if (process.env.NEXT_PUBLIC_LOCAL_MODE === '1') return uploadLocal(file, onProgress);
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) return Promise.reject(new Error('Cloudinary environment variables are missing'));
  const url = `https://api.cloudinary.com/v1_1/${cloud}/auto/upload`;
  const CHUNK = 6 * 1024 * 1024;
  const total = file.size;
  const chunked = total > CHUNK;
  const uid = Date.now() + '-' + Math.random().toString(36).slice(2);

  const send = (start: number): Promise<{ secure_url?: string }> =>
    new Promise((resolve, reject) => {
      const end = chunked ? Math.min(start + CHUNK, total) : total;
      const fd = new FormData();
      fd.append('file', chunked ? file.slice(start, end) : file, file.name);
      fd.append('upload_preset', preset);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      if (chunked) {
        xhr.setRequestHeader('X-Unique-Upload-Id', uid);
        xhr.setRequestHeader('Content-Range', `bytes ${start}-${end - 1}/${total}`);
      }
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.min(99, Math.round(((start + e.loaded) / total) * 100)));
      };
      xhr.onload = () => {
        let res: any = null;
        try { res = JSON.parse(xhr.responseText); } catch {}
        if (xhr.status >= 200 && xhr.status < 300 && res) resolve(res);
        else reject(new Error(res?.error?.message || 'Upload failed'));
      };
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.send(fd);
    });

  const sendRetry = async (start: number) => {
    let last: unknown;
    for (let i = 0; i < 3; i++) {
      try { return await send(start); } catch (e) { last = e; await new Promise((r) => setTimeout(r, 1500)); }
    }
    throw last;
  };

  return (async () => {
    let res: { secure_url?: string } = {};
    for (let start = 0; start < total; start += chunked ? CHUNK : total) res = await sendRetry(start);
    if (!res.secure_url) throw new Error('Upload did not finish');
    onProgress(100);
    return res.secure_url;
  })();
}
