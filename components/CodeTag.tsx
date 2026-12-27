'use client';
import { useEffect, useRef, useState } from 'react';
import { stripFontLinks } from '@/lib/codeFonts';

// runs inside the sandboxed frame: lists texts/images and resizes them
const SIZER = String.raw`<script>(function () {
  var sizes = {}, mark = '', marked = null;
  var ALL = 't:পুরো ডিজাইন · ' + __N__;
  function key(el) {
    if (el.tagName === 'IMG') return 'i:' + String(el.getAttribute('src') || '').slice(-60);
    var t = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; })
      .map(function (n) { return n.textContent; }).join('').trim();
    return t && ['STYLE', 'SCRIPT', 'OPTION'].indexOf(el.tagName) < 0 ? 't:' + t.slice(0, 60) : '';
  }
  function tick() {
    if (!document.body) return;
    // the whole design is one item: everything grows and shrinks together
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    document.body.querySelectorAll('*').forEach(function (el) {
      if (!key(el)) return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom);
    });
    if (x1 === Infinity) { x1 = 0; y1 = 0; x2 = innerWidth; y2 = innerHeight; }
    var found = mark === ALL ? document.body : null;
    if (marked && marked !== found) marked.style.outline = '';
    marked = found;
    if (found) found.style.outline = '4px dashed #4c8dff';
    var items = [{ k: ALL, left: x1, top: y1, width: x2 - x1, height: y2 - y1, ow: innerWidth, fs: '100px' }];
    parent.postMessage({ pfItems: items }, '*');
  }
  addEventListener('message', function (e) {
    if (e.source !== parent || !e.data) return;
    if (e.data.pfStep) document.querySelectorAll('img[data-gif]').forEach(function (i) { i.src = i.getAttribute('data-gif'); });
    if (e.data.pfScale) sizes[e.data.pfScale[0]] = e.data.pfScale[1];
    if ('pfMark' in e.data) mark = e.data.pfMark;
    tick();
  });
  setInterval(tick, 500);
  // load the GIF ahead so the second tap is instant
  addEventListener('load', function () { document.querySelectorAll('img[data-gif]').forEach(function (i) { new Image().src = i.getAttribute('data-gif'); }); });
})();</script>`;

export default function CodeTag({ c, leaving }: { c: { code?: string; n: number }; leaving: boolean }) {
  // The frame stays invisible until everything inside (images too) has loaded, then fades in.
  const [ready, setReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const step = !!(c as any).reveal;
  useEffect(() => {
    if (step && ready) frame.current?.contentWindow?.postMessage({ pfStep: true }, '*');
  }, [step, ready]);
  useEffect(() => {
    const got = (e: MessageEvent) => {
      const f: any = frame.current;
      if (f && e.source === f.contentWindow && e.data?.pfItems) f.pfItems = e.data.pfItems;
    };
    window.addEventListener('message', got);
    return () => window.removeEventListener('message', got);
  }, []);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        pointerEvents: 'none',
        opacity: leaving ? 0 : 1,
        transition: 'opacity .6s ease',
      }}
    >
      <iframe
        ref={frame}
        srcDoc={`<style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}</style>${stripFontLinks(c.code || '')}<link rel="stylesheet" href="/fonts/fonts.css">${SIZER.replace('__N__', String((c.code || '').length))}`}
        sandbox="allow-scripts"
        allow="autoplay"
        title="Code tag"
        onLoad={() => { setReady(true); if (!/[?&]mon=1/.test(window.location.search)) frame.current?.contentWindow?.postMessage({ pfSound: true }, '*'); }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'transparent', scale: String((globalThis as any).__pfSizes?.['t:পুরো ডিজাইন · ' + (c.code || '').length] ?? 1), translate: `${(globalThis as any).__pfSizes?.['x|t:পুরো ডিজাইন · ' + (c.code || '').length] ?? 0}vw ${(globalThis as any).__pfSizes?.['y|t:পুরো ডিজাইন · ' + (c.code || '').length] ?? 0}vh`, opacity: ready ? 1 : 0, transition: 'opacity .5s ease' }}
      />
    </div>
  );
}
