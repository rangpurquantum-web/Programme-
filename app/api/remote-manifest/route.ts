export const dynamic = 'force-static';

// Installing this opens /remote, which jumps straight to the current program's remote.
export function GET() {
  const manifest = {
    id: '/remote',
    name: 'ProgramFlow Remote',
    short_name: 'Remote',
    start_url: '/remote',
    scope: '/remote',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#e4eefb',
    theme_color: '#4a46e0',
    icons: [
      { src: '/api/pwa-icon?s=192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/api/pwa-icon?s=512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/api/pwa-icon?s=512&m=1', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' },
  });
}
