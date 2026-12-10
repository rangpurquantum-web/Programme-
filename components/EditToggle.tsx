'use client';
import { useState } from 'react';

const HIDE = `
body .ctl [data-tag] > button:not(.b), body .ctl [data-sec] > div:first-child:not(.g2) > button { display: none !important; }
body .ctl .g2 > div[data-tag] > .b { padding-right: 12px; }
`;

export default function EditToggle() {
  const [on, setOn] = useState(false);
  return (
    <>
      {!on && <style>{HIDE}</style>}
      <button className={`b s${on ? ' on' : ''}`} style={{ width: '100%', marginBottom: 10 }} onClick={() => setOn(!on)}>
        {on ? '✓ Done' : '✏️ Edit'}
      </button>
    </>
  );
}
