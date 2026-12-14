import { NextResponse } from 'next/server';
import { pushReady } from '@/lib/push';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { pub } = await pushReady();
  return NextResponse.json({ key: pub });
}
