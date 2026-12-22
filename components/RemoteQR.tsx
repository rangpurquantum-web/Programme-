'use client';
import { useState } from 'react';
// @ts-ignore
import QRCode from 'qrcode';

export default function RemoteQR({ id }: { id: string }) {
  const [img, setImg] = useState('');
  const [url, setUrl] = useState('');
  async function open() {
    const u = `${window.location.origin}/remote/${id}`;
    setUrl(u);
    setImg(await QRCode.toDataURL(u, { width: 320, margin: 2 }));
  }
  return (
    <>
      <button className="ghost" onClick={open}>Remote QR</button>
      {img && (
        <div className="qrback" onClick={() => setImg('')}>
          <div className="qrbox" onClick={(e) => e.stopPropagation()}>
            <p>ফোন দিয়ে স্ক্যান করলে Remote খুলবে</p>
            <img src={img} alt="Remote QR code" width={280} height={280} />
            <a href={url} target="_blank">Open remote</a>
            <button onClick={() => setImg('')}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
