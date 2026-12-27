import VideoBg from '@/components/VideoBg';
import CanvasLink from '@/components/CanvasLink';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import PwaRegister from '@/components/PwaRegister';
import InstallButton from '@/components/InstallButton';

export const metadata: Metadata = {
  title: 'Editor',
  manifest: '/api/control-manifest',
  icons: { apple: '/api/pwa-icon?s=180' },
  appleWebApp: { capable: true, title: 'Editor', statusBarStyle: 'black' },
};

export const viewport: Viewport = { themeColor: '#0b1020' };

export default function ControlLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <InstallButton />
      {children}
      <CanvasLink />
      <VideoBg />
      <PwaRegister />
    </>
  );
}
