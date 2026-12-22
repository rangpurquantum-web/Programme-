// A style is HTML/CSS/JS with {{name}}, {{sub}} ... where the tag's own text goes.
export const FIELDS: [string, string][] = [
  ['sub', 'দ্বিতীয় লাইন / বক্তা'],
  ['post', 'পদবি ও প্রতিষ্ঠান'],
  ['details', 'বিস্তারিত'],
];

export const uses = (code: string, k: string) => code.includes(`{{${k}}}`);

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');

export const fillStyle = (code: string, f: Record<string, any>) =>
  code.replace(/\{\{(name|sub|post|details|c1|c2)\}\}/g, (_, k) => esc(f[k]));

export const EXAMPLE = `<style>
.box{position:absolute;left:4%;bottom:8%;padding:2vw 3vw;border-left:.8vw solid {{c1}};background:rgba(10,14,30,.85);color:#fff;font-family:"Hind Siliguri",sans-serif;animation:in .9s ease both}
.box h1{margin:0;font-size:4vw}
.box p{margin:.5vw 0 0;font-size:2.2vw;color:{{c1}}}
@keyframes in{from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:none}}
</style>
<div class="box"><h1>{{name}}</h1><p>{{sub}}</p></div>`;
