'use client';
import { useEffect, useState } from 'react';
// @ts-ignore
import QRCode from 'qrcode';

function Box({ name, url }: { name: string; url: string }) {
  const [img, setImg] = useState('');
  useEffect(() => {
    QRCode.toDataURL(url, { width: 320, margin: 2 }).then(setImg);
  }, [url]);
  return (
    <div style={{ flex: '1 1 200px', maxWidth: 260 }}>
      <p><b>{name}</b></p>
      {img && <img src={img} alt={name + ' QR code'} style={{ width: 'min(220px, 40vh)', height: 'auto' }} />}
      <p style={{ userSelect: 'all' }}>{url}</p>
    </div>
  );
}

export default function PhoneQR({ ips }: { ips: string[] }) {
  const [i, setI] = useState(0);
  if (!ips[i]) return <p style={{ textAlign: 'center' }}>কোনো নেটওয়ার্ক পাওয়া যায়নি।</p>;
  const remote = ips[i] + '/remote';
  const camera = 'https://' + new URL(ips[i]).hostname + ':3443/camera';
  return (
    <div style={{ textAlign: 'center', wordBreak: 'break-all' }}>
      <p>ফোন আর পিসি একই Wi-Fi-তে রেখে স্ক্যান করুন</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16 }}>
        <Box name="Remote" url={remote} />
        <Box name="Camera" url={camera} />
      </div>
      {ips.length > 1 && ips.map((ip, k) => (
        <button key={ip} onClick={() => setI(k)} style={{ margin: 3, padding: '4px 8px', opacity: k === i ? 1 : 0.6 }}>{ip.replace('http://', '')}</button>
      ))}
    </div>
  );
}
