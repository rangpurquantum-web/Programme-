'use client';
import { stripFontLinks } from '@/lib/codeFonts';

export default function CodeTag({ c, leaving }: { c: { code?: string; n: number }; leaving: boolean }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        pointerEvents: 'none',
        opacity: leaving ? 0 : 1,
        transition: 'opacity .6s ease',
        animation: leaving ? undefined : 'ctagIn .6s ease both',
      }}
    >
      <style>{'@keyframes ctagIn{from{opacity:0}to{opacity:1}}'}</style>
      <iframe
        srcDoc={`<style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}</style>${stripFontLinks(c.code || '')}<link rel="stylesheet" href="/fonts/fonts.css">`}
        sandbox="allow-scripts"
        title="Code tag"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'transparent' }}
      />
    </div>
  );
}
