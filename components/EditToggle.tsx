'use client';
import { useState } from 'react';

const HIDE = `
body .ctl [data-tag] > button:not(.b), body .ctl [data-sec] > div:first-child:not(.g2) > button { display: none !important; }
body .ctl .g2 > div[data-tag] > .b { padding-right: 12px; }
`;

// Edit switch for the top bar: shows or hides the small edit icons on tags and sections.
export default function EditToggle() {
  const [on, setOn] = useState(false);
  return (
    <>
      {!on && <style>{HIDE}</style>}
      <button
        role="switch"
        aria-checked={on}
        aria-label="Edit"
        onClick={() => setOn(!on)}
        style={{ display: 'flex', alignItems: 'center', gap: 6, border: 0, background: 'none', padding: 4, color: on ? '#f5c04a' : '#8b95b8', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
      >
        Edit
        <span style={{ position: 'relative', width: 40, height: 22, borderRadius: 99, background: on ? '#f5c04a' : '#2a3560', transition: 'background .15s' }}>
          <span style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: 'left .15s' }} />
        </span>
      </button>
    </>
  );
}
