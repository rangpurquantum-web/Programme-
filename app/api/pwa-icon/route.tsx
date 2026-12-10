import { ImageResponse } from 'next/og';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const s = Math.min(1024, Math.max(48, Number(u.searchParams.get('s')) || 512));
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg,#f5c04a,#e8913a)',
          color: '#111',
          fontSize: Math.round(s * 0.36),
          fontWeight: 700,
        }}
      >
        PF
      </div>
    ),
    { width: s, height: s }
  );
}
