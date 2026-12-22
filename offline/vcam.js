const { app, BrowserWindow, dialog } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');

const W = 1280, H = 720, FPS = 25;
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
  const p = spawn(file('send.exe'), [], { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true });
  proc = p;
  p.stdin.on('error', () => {});
  p.on('error', (e) => { stop(); say('চালু হয়নি: ' + e.message); });
  p.on('exit', () => { if (proc === p) { stop(); say('Webcam বন্ধ হয়ে গেছে। আগে "Webcam ইনস্টল" করুন।'); } });

  win = new BrowserWindow({ show: false, width: W, height: H, useContentSize: true, webPreferences: { ...webPrefs, offscreen: true, backgroundThrottling: false } });
  win.webContents.setFrameRate(FPS);
  win.webContents.on('paint', (e, dirty, img) => {
    const s = img.getSize();
    const src = (s.width === W && s.height === H ? img : img.resize({ width: W, height: H })).toBitmap();
    const out = Buffer.allocUnsafe(W * H * 3);
    for (let i = 0, j = 0; j < out.length; i += 4, j += 3) {
      out[j] = src[i]; out[j + 1] = src[i + 1]; out[j + 2] = src[i + 2];
    }
    last = out;
  });
  win.loadURL(base + '/');
  timer = setInterval(() => { if (last && !p.stdin.writableNeedDrain) p.stdin.write(last); }, 1000 / FPS);
}

function install() {
  const cmd = "$p = Start-Process regsvr32 -Verb RunAs -Wait -PassThru -ArgumentList '/s','\"" + file('softcam.dll').replace(/'/g, "''") + "\"'; exit $p.ExitCode";
  execFile('powershell', ['-NoProfile', '-Command', cmd], (err) => say(err ? 'ইনস্টল হয়নি' : 'ইনস্টল হয়েছে। Zoom/Meet বন্ধ করে আবার খুলুন।'));
}

app.on('will-quit', stop);
exports.menu = (base, webPrefs) => [
  { label: 'Webcam চালু', accelerator: 'CmdOrCtrl+Shift+W', click: () => start(base, webPrefs) },
  { label: 'Webcam বন্ধ', click: stop },
  { label: 'Webcam ইনস্টল (একবার)', click: install },
  { type: 'separator' },
];
