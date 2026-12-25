'use client';
// floating camera button on the main screen
export default function HomeLayout({ children }: { children: React.ReactNode }) {
  function openCamera() {
    if (process.env.NEXT_PUBLIC_LOCAL_MODE === '1') { window.location.href = '/usbcam'; return; }
    const w = window.open('', 'pf-camera');
    if (!w) return;
    if (w.location.pathname !== '/camera') w.location.href = '/camera';
    w.focus();
  }
  return (
    <>
      {children}
      <button onClick={openCamera} style={{ position: 'fixed', left: 16, bottom: 16, zIndex: 50, padding: '10px 16px', borderRadius: 8, border: '1px solid #555', background: '#2c2c2c', color: '#fff', cursor: 'pointer' }}>📷 ক্যামেরা</button>
    </>
  );
}
