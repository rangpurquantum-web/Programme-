'use client';
import { useState } from 'react';
import { stripFontLinks } from '@/lib/codeFonts';

export default function CodeTag({ c, leaving }: { c: { code?: string; n: number }; leaving: boolean }) {
  // The frame stays invisible until everything inside (images too) has loaded, then fades in.
  const [ready, setReady] = useState(false);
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
        srcDoc={`<style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}</style>${stripFontLinks(c.code || '')}<link rel="stylesheet" href="/fonts/fonts.css">`}
        sandbox="allow-scripts"
        title="Code tag"
        onLoad={() => setReady(true)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'transparent', opacity: ready ? 1 : 0, transition: 'opacity .5s ease' }}
      />
    </div>
  );
}
