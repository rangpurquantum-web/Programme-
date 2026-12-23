'use client';
import { useEffect, useState } from 'react';
// @ts-ignore
import QRCode from 'qrcode';

export default function PhoneQR({ ips }: { ips: string[] }) {
  const [i, setI] = useState(0);
  const [img, setImg] = useState('');
  const [cam, setCam] = useState(false);
  const url = !ips[i] ? '' : cam ? 'https://' + new URL(ips[i]).hostname + ':3443/camera' : ips[i] + '/remote';
  useEffect(() => {
    if (url) QRCode.toDataURL(url, { width: 320, margin: 2 }).then(setImg);
  }, [url]);
  if (!url) return <p style={{ textAlign: 'center' }}>কোনো নেটওয়ার্ক পাওয়া যায়নি।</p>;
  return (
    <div style={{ textAlign: 'center', wordBreak: 'break-all' }}>
      <button onClick={() => setCam(!cam)} style={{ padding: '6px 14px' }}>{cam ? 'Remote QR দেখুন' : 'Camera QR দেখুন'}</button>
      <p>ফোন আর পিসি একই Wi-Fi-তে রেখে স্ক্যান করুন</p>
      {img && <img src={img} alt="Remote QR code" style={{ width: 'min(280px, 50vh)', height: 'auto' }} />}
      <p><b>{url}</b></p>
      {ips.length > 1 && ips.map((ip, k) => (
        <button key={ip} onClick={() => setI(k)} style={{ margin: 3, padding: '4px 8px', opacity: k === i ? 1 : 0.6 }}>{ip.replace('http://', '')}</button>
      ))}
    </div>
  );
}
