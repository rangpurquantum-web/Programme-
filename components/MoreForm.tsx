'use client';

export default function MoreForm({ f, set, sizeSel, fontSel }: { f: any; set: (k: any, v: any) => void; sizeSel: any; fontSel: any }) {
  const isEvent = f.look === 'event';
  const isTopic = f.look === 'topic';
  const ph = {
    name: isEvent ? 'Course / event name' : isTopic ? 'Topic (বিষয়)' : 'Big text',
    sub: isEvent ? 'First info line (e.g. date)' : isTopic ? 'Speaker (আলোচক)' : 'Small text below',
  };
  return (
    <>
      <div className="row"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder={ph.name} /></div>
      <div className="row"><input value={f.sub} onChange={(e) => set('sub', e.target.value)} placeholder={ph.sub} /></div>
      {isTopic && (
        <div className="row"><textarea rows={2} value={f.post || ''} onChange={(e) => set('post', e.target.value)} placeholder="বক্তার পদবি ও প্রতিষ্ঠান" style={{ width: '100%', padding: 8, font: 'inherit', boxSizing: 'border-box' }} /></div>
      )}
      {(isEvent || isTopic) && (
        <div className="row">
          <textarea
            rows={4}
            value={f.details}
            onChange={(e) => set('details', e.target.value)}
            placeholder={
              isEvent
                ? 'More lines (each line separate)\nভেন্যু | আইডিইবি ভবন | কাকরাইল, ঢাকা'
                : 'Line 1 = top label (default: আলোচনার বিষয়)\nLine 2 = speaker label (default: আলোচক)'
            }
            style={{ width: '100%', padding: 8, font: 'inherit', boxSizing: 'border-box' }}
          />
        </div>
      )}
      <div className="row" style={{ alignItems: 'center' }}>
        {!isEvent && (
          <>
            <span className="sub">Accent</span>
            <input type="color" value={f.c1} onChange={(e) => set('c1', e.target.value)} />
          </>
        )}
        <span className="sub">Text</span>
        <input type="color" value={f.c2} onChange={(e) => set('c2', e.target.value)} />
      </div>
      {sizeSel}
      {fontSel}
    </>
  );
}
