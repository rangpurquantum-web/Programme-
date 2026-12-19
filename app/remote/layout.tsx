import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import PwaRegister from '@/components/PwaRegister';
import InstallButton from '@/components/InstallButton';

export const metadata: Metadata = {
  title: 'Remote',
  manifest: '/api/remote-manifest',
  icons: { apple: '/api/pwa-icon?s=180' },
  appleWebApp: { capable: true, title: 'Remote', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#4a46e0', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RemoteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 80 }}>
        <InstallButton label="Remote" />
      </div>
      {children}
      <PwaRegister scope="/remote" />
    </>
  );
}
