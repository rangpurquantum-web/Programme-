import { NextRequest } from 'next/server';
import dns from 'dns/promises';
import net from 'net';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

const SANDBOX = 'sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox';

const CLIENT = `
function go(h){var u;try{u=new URL(h,B).href}catch(x){return}location.href=P+encodeURIComponent(u)}
document.addEventListener('click',function(e){
var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;
var h=a.getAttribute('href');
if(!h||h.charAt(0)==='#'||/^(javascript|mailto|tel|data|blob):/i.test(h))return;
e.preventDefault();go(h)},true);
document.addEventListener('submit',function(e){
var f=e.target;if(!f||f.tagName!=='FORM'||(f.method||'get').toLowerCase()!=='get')return;
e.preventDefault();var u;try{u=new URL(f.getAttribute('action')||'',B)}catch(x){return}
new FormData(f).forEach(function(v,k){if(typeof v==='string')u.searchParams.set(k,v)});
go(u.href)},true);`;

function isPrivate(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const l = ip.toLowerCase();
  return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80') || l.startsWith('::ffff:');
}

async function isSafe(u: URL): Promise<boolean> {
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) return !isPrivate(host);
  try {
    const r = await dns.lookup(host, { all: true });
    return r.length > 0 && r.every((x) => !isPrivate(x.address));
  } catch {
    return false;
  }
}

function msg(text: string, status = 400) {
  return new Response('<meta charset="utf-8"><body style="font-family:sans-serif;background:#0b1020;color:#8b95b8;padding:24px;font-size:18px">' + text + '</body>', { status, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export async function GET(req: NextRequest) {
  const dest = req.headers.get('sec-fetch-dest');
  if (dest && dest !== 'iframe') return msg('এটা শুধু অ্যাপের ভেতর থেকে খোলে।', 403);

  let u: URL;
  try {
    u = new URL(req.nextUrl.searchParams.get('url') || '');
  } catch {
    return msg('ঠিকানা ভুল।');
  }

  let res: Response | null = null;
  for (let i = 0; i < 6; i++) {
    if (!(await isSafe(u))) return msg('এই ঠিকানা খোলা যাবে না।', 403);
    let r: Response;
    try {
      r = await fetch(u.href, {
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
        headers: {
          'user-agent': req.headers.get('user-agent') || 'Mozilla/5.0',
          accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
          'accept-language': 'bn,en;q=0.8',
        },
      });
    } catch {
      return msg('পেজ আনা যায়নি।', 502);
    }
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) {
      try {
        u = new URL(loc, u);
      } catch {
        return msg('রিডাইরেক্ট ভুল।', 502);
      }
      continue;
    }
    res = r;
    break;
  }
  if (!res) return msg('অনেক বেশি রিডাইরেক্ট।', 508);

  const ct = res.headers.get('content-type') || '';
  if (!/text\/html|application\/xhtml/i.test(ct)) {
    return new Response(res.body, {
      status: res.status,
      headers: { 'content-type': ct || 'application/octet-stream', 'content-security-policy': SANDBOX, 'cache-control': 'no-store' },
    });
  }

  const cs = (/charset=([^;]+)/i.exec(ct)?.[1] || 'utf-8').trim();
  const buf = await res.arrayBuffer();
  let html: string;
  try {
    html = new TextDecoder(cs).decode(buf);
  } catch {
    html = new TextDecoder('utf-8').decode(buf);
  }

  html = html.replace(/<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/gi, '');
  let base = u.href;
  const bm = /<base\b[^>]*\bhref=["']([^"']+)["'][^>]*>/i.exec(html);
  if (bm) {
    try {
      base = new URL(bm[1], u).href;
    } catch {}
  }
  html = html.replace(/<base\b[^>]*>/gi, '');

  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const px = proto + '://' + host + '/api/proxy?url=';
  const js = '(function(){var B=' + JSON.stringify(base).replace(/</g, '\\u003c') + ',P=' + JSON.stringify(px) + ';' + CLIENT + '})();';
  const inject = '<base href="' + base.replace(/"/g, '&quot;') + '"><meta charset="utf-8"><script>' + js + '</script>';
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + inject) : inject + html;

  return new Response(html, {
    status: res.status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': SANDBOX, 'cache-control': 'no-store' },
  });
}
