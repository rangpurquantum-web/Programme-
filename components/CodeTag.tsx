'use client';
import { useEffect, useRef, useState } from 'react';
import { stripFontLinks } from '@/lib/codeFonts';

// runs inside the sandboxed frame: lists texts/images and resizes them
const SIZER = String.raw`<script>(function () {
  var sizes = {}, mark = '', marked = null;
  var ALL = 't:পুরো ডিজাইন · ' + document.documentElement.innerHTML.length;
  function key(el) {
    if (el.tagName === 'IMG') return 'i:' + String(el.getAttribute('src') || '').slice(-60);
    var t = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; })
      .map(function (n) { return n.textContent; }).join('').trim();
    return t && ['STYLE', 'SCRIPT', 'OPTION'].indexOf(el.tagName) < 0 ? 't:' + t.slice(0, 60) : '';
  }
  function tick() {
    if (!document.body) return;
    var items = [{ k: ALL, left: 0, top: 0, width: innerWidth, height: innerHeight, ow: innerWidth, fs: '100px' }];
    var found = null;
    if (sizes[ALL] !== undefined) document.body.style.scale = String(sizes[ALL]);
    if (mark === ALL) found = document.body;
    document.body.querySelectorAll('*').forEach(function (el) {
      var k = key(el);
      if (!k) return;
      var cs = getComputedStyle(el);
      if (sizes[k] !== undefined) {
        if (cs.display === 'inline') el.style.display = 'inline-block';
        el.style.scale = String(sizes[k]);
      }
      if (k === mark) found = el;
      var r = el.getBoundingClientRect();
      items.push({ k: k, img: el.tagName === 'IMG', ow: el.offsetWidth, fs: cs.fontSize, left: r.left, top: r.top, width: r.width, height: r.height });
    });
    if (marked && marked !== found) marked.style.outline = '';
    marked = found;
    if (found) found.style.outline = '4px dashed #4c8dff';
    parent.postMessage({ pfItems: items }, '*');
  }
  addEventListener('message', function (e) {
    if (e.source !== parent || !e.data) return;
    if (e.data.pfScale) sizes[e.data.pfScale[0]] = e.data.pfScale[1];
    if ('pfMark' in e.data) mark = e.data.pfMark;
    tick();
  });
  setInterval(tick, 500);
})();</script>`;

export default function CodeTag({ c, leaving }: { c: { code?: string; n: number }; leaving: boolean }) {
  // The frame stays invisible until everything inside (images too) has loaded, then fades in.
  const [ready, setReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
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
        srcDoc={`<style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}</style>${stripFontLinks(c.code || '')}<link rel="stylesheet" href="/fonts/fonts.css">${SIZER}`}
        sandbox="allow-scripts"
        title="Code tag"
        onLoad={() => setReady(true)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'transparent', opacity: ready ? 1 : 0, transition: 'opacity .5s ease' }}
      />
    </div>
  );
}
