'use client';
import { useState } from 'react';
// @ts-ignore
import QRCode from 'qrcode';

export default function RemoteQR({ id }: { id: string }) {
  const [img, setImg] = useState('');
  async function open() {
    setImg(await QRCode.toDataURL(`${window.location.origin}/remote/${id}`, { width: 320, margin: 2 }));
  }
  return (
    <>
      <button className="qrbtn" onClick={open}>Remote QR</button>
      {img && (
        <div className="qrback" onClick={() => setImg('')}>
          <div className="qrbox" onClick={(e) => e.stopPropagation()}>
            <p>ফোন দিয়ে স্ক্যান করলে Remote খুলবে</p>
            <img src={img} alt="Remote QR code" width={280} height={280} />
            <a href={`/remote/${id}`} target="_blank">Open remote</a>
            <button className="qrbtn" onClick={() => setImg('')}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
