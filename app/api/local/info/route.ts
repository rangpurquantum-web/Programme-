import { NextResponse } from 'next/server';
import os from 'os';

export const dynamic = 'force-dynamic';

// Offline PC version: tells the launcher which addresses a phone can use on the same Wi-Fi / hotspot.
export async function GET() {
  if (process.env.LOCAL_MODE !== '1') return NextResponse.json({ error: 'Not available' }, { status: 404 });
  const ips: string[] = [];
  const nets = os.networkInterfaces();
  for (const k of Object.keys(nets)) {
    for (const n of nets[k] || []) {
      if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
    }
  }
  return NextResponse.json({ ips, port: Number(process.env.PORT) || 3210, data: process.env.PF_DATA || '' });
}
