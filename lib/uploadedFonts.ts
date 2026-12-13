'use client';
import { useEffect, useState } from 'react';

// Names of fonts found in public/fonts (see scripts/fonts.mjs)
export function useUploadedFonts(): string[] {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    fetch('/fonts/fonts.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => Array.isArray(j) && setList(j))
      .catch(() => {});
  }, []);
  return list;
}

export const upFamily = (c: any): string | undefined => {
  const f = String(c?.font || '');
  return f.startsWith('up:') ? `"${f.slice(3)}", sans-serif` : undefined;
};
