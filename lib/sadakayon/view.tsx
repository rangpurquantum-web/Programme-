'use client';
// @ts-nocheck
import { PRESETS } from '@/lib/sadakayon/presets';

export const wrapHtml = (h: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;position:relative;overflow:hidden;background:#fffaf5}</style></head><body>${h}</body></html>`;

export const viewCss = `
@import url('https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@600;700;800&display=swap');
.sd-slide{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;padding:4vh 5vw;text-align:center;font-family:"Hind Siliguri",sans-serif;color:#222;overflow:hidden}
.sd-t{font-family:"Noto Serif Bengali",serif;font-size:clamp(28px,6vmin,72px);font-weight:800;color:#d91f2b;margin:0;animation:sdUp .8s ease both}
.sd-text{font-size:clamp(20px,4vmin,52px);font-weight:600;animation:sdUp .8s ease .4s both}
.sd-line{font-size:clamp(20px,4.2vmin,54px);font-weight:700;opacity:0;animation:sdUp .7s ease forwards}
.sd-card{width:min(1000px,92%);border-left:5px solid #d91f2b;padding:1vh 2vw;text-align:left;opacity:0;animation:sdRight .7s ease forwards;background:rgba(217,31,43,.05);border-radius:0 10px 10px 0}
.sd-card .b{font-size:clamp(18px,3vmin,38px);font-weight:700}
.sd-card .m{font-size:clamp(14px,2.2vmin,28px);color:#555;font-weight:500}
@keyframes sdUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes sdRight{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
`;

export function PresetView({ s }: { s: any }) {
  const P = PRESETS[s.preset];
  if (!P) return null;
  const d = s.data || {};
  return (
    <div className="sd-slide">
      <h1 className="sd-t">{s.title}</h1>
      {P.fields.map((f: any) => {
        const v = d[f.k];
        if (!v || (Array.isArray(v) && !v.length)) return null;
        if (f.t === 'list')
          return (
            <div key={f.k} style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.2vh' }}>
              {v.map((it: any, i: number) => (
                <div className="sd-card" key={i} style={{ animationDelay: `${0.4 + i * 0.25}s` }}>
                  {f.sub.map((sf: any) =>
                    it[sf.k] ? (
                      <div key={sf.k} className={sf.k === 'title' || sf.k === 'label' ? 'b' : 'm'}>
                        {it[sf.k]}
                      </div>
                    ) : null
                  )}
                </div>
              ))}
            </div>
          );
        if (f.t === 'textarea')
          return (
            <div key={f.k}>
              {String(v)
                .split('\n')
                .filter(Boolean)
                .map((ln: string, i: number) => (
                  <div className="sd-line" key={i} style={{ animationDelay: `${0.4 + i * 0.3}s` }}>
                    {ln}
                  </div>
                ))}
            </div>
          );
        return (
          <div className="sd-text" key={f.k}>
            {v}
          </div>
        );
      })}
    </div>
  );
}
