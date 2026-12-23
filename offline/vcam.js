const { app, BrowserWindow, dialog, screen } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');

const W = 1280, H = 720, FPS = 25;
const turn = { h: false, v: false };
let win = null, proc = null, timer = null, last = null;
const file = (n) => path.join(app.isPackaged ? process.resourcesPath : __dirname, app.isPackaged ? 'vcam' : 'vcam/bin', n);
const say = (t) => dialog.showMessageBox({ title: 'Webcam', message: t });

function stop() {
  clearInterval(timer);
  if (proc) proc.kill();
  if (win && !win.isDestroyed()) win.destroy();
  proc = win = last = null;
}

function start(base, webPrefs) {
  if (proc) return say('Webcam আগে থেকেই চালু আছে');
  const p = spawn(file('send.exe'), Object.keys(turn).filter((k) => turn[k]), { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true });
  proc = p;
  p.stdin.on('error', () => {});
  p.on('error', (e) => { stop(); say('চালু হয়নি: ' + e.message); });
  p.on('exit', () => { if (proc === p) { stop(); say('Webcam বন্ধ হয়ে গেছে। আগে "Webcam ইনস্টল" করুন।'); } });

  const sf = screen.getPrimaryDisplay().scaleFactor;
  win = new BrowserWindow({ show: false, width: Math.round(W / sf), height: Math.round(H / sf), useContentSize: true, webPreferences: { ...webPrefs, offscreen: true, backgroundThrottling: false } });
  win.webContents.setFrameRate(FPS);
  win.webContents.on('did-finish-load', () => win.webContents.setZoomFactor(1 / sf));
  win.webContents.on('paint', (e, dirty, img) => { last = img; });
  win.webContents.on('dom-ready', () => win.webContents.insertCSS('html,body{overflow:hidden!important} ::-webkit-scrollbar{display:none!important}'));
  win.loadURL(base + '/');
  timer = setInterval(() => {
    if (!last || p.stdin.writableNeedDrain) return;
    const s = last.getSize();
    p.stdin.write((s.width === W && s.height === H ? last : last.resize({ width: W, height: H, quality: 'good' })).toBitmap());
  }, 1000 / FPS);
}

function install() {
  const cmd = "$p = Start-Process regsvr32 -Verb RunAs -Wait -PassThru -ArgumentList '/s','\"" + file('softcam.dll').replace(/'/g, "''") + "\"'; exit $p.ExitCode";
  execFile('powershell', ['-NoProfile', '-Command', cmd], (err) => say(err ? 'ইনস্টল হয়নি' : 'ইনস্টল হয়েছে। Zoom/Meet বন্ধ করে আবার খুলুন।'));
}

app.on('will-quit', stop);
exports.menu = (base, webPrefs) => [
  { label: 'Webcam চালু', accelerator: 'CmdOrCtrl+Shift+W', click: () => start(base, webPrefs) },
  { label: 'Webcam বন্ধ', click: stop },
  { label: 'ডান-বাম উল্টাও', type: 'checkbox', click: (i) => { turn.h = i.checked; if (proc) { stop(); setTimeout(() => start(base, webPrefs), 800); } } },
  { label: 'উপর-নিচ উল্টাও', type: 'checkbox', click: (i) => { turn.v = i.checked; if (proc) { stop(); setTimeout(() => start(base, webPrefs), 800); } } },
  { label: 'সাউন্ড চালু', click: () => { soundOn = true; applySound(); } },
  { label: 'সাউন্ড বন্ধ', click: () => { soundOn = false; applySound(); } },
  { label: 'সাউন্ড সেটিংস খুলুন (CABLE Input বাছুন)', click: () => require('electron').shell.openExternal('ms-settings:apps-volume') },
  { label: 'Webcam ইনস্টল (একবার)', click: install },
  { type: 'separator' },
];

// লাইভ পেজে নিজে থেকে শব্দ
let soundOn = true;
const SOUND_ON = "if ((location.pathname === '/' || location.pathname.startsWith('/live/')) && !location.search.includes('mon=1')) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))";
function applySound() {
  for (const w of BrowserWindow.getAllWindows()) {
    if (w.isDestroyed()) continue;
    if (soundOn) w.webContents.executeJavaScript(SOUND_ON, true).catch(() => {});
    w.webContents.setAudioMuted(!soundOn || (!!win && w !== win));
  }
}
app.whenReady().then(() => setInterval(applySound, 3000));
