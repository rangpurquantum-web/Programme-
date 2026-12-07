// @ts-nocheck
const T = (k, l, t = 'text', sub) => ({ k, l, t, sub });

export const PRESETS = {
  intro: { label: 'সূচনা বক্তব্য', fields: [T('start', 'শুরুর সময় (যেমন সকাল ৯:০০)'), T('note', 'নোট', 'textarea')] },
  talk: { label: 'আলোচনা', fields: [T('topic', 'বিষয়'), T('speaker', 'বাণীবাহকের নাম'), T('designation', 'পদবি / পরিচয়')] },
  autosuggestion: {
    label: 'অটোসাজেশন / অভিনন্দন',
    fields: [T('lines', 'অটোসাজেশনের লাইন (প্রতি লাইনে একটা)', 'textarea'), T('welcome', 'অভিনন্দন')],
  },
  sukhobor: {
    label: 'সুখবর',
    fields: [
      T('items', 'সুখবরের আইটেম', 'list', [
        { k: 'title', l: 'শিরোনাম' },
        { k: 'date', l: 'তারিখ' },
        { k: 'place', l: 'স্থান' },
      ]),
    ],
  },
  tips: {
    label: 'শুদ্ধাচার ও টিপস',
    fields: [
      T('items', 'টিপস', 'list', [
        { k: 'label', l: 'ধরন (প্যারেন্টিং টিপস / হেলথ টিপস)' },
        { k: 'text', l: 'টিপস' },
      ]),
    ],
  },
  healing: { label: 'হিলিং পাঠ', fields: [T('names', 'দোয়াপ্রার্থীর নাম (প্রতি লাইনে একটা)', 'textarea'), T('note', 'নোট')] },
  closing: { label: 'সমাপনী বক্তব্য', fields: [T('lines', 'নির্দেশনা (প্রতি লাইনে একটা)', 'textarea')] },
  meditation: { label: 'মেডিটেশন', fields: [T('name', 'মেডিটেশনের নাম')] },
};

export const uid = () => Math.random().toString(36).slice(2, 9);

export const defaultSections = () =>
  Object.keys(PRESETS).map((p) => ({
    id: uid(),
    kind: 'preset',
    preset: p,
    title: PRESETS[p].label,
    enabled: true,
    data: {},
    audioUrl: '',
  }));
