const { app, BrowserWindow, Menu, screen, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');
const vcam = require('./vcam');

const PORT = Number(process.env.PF_PORT) || 3210;
const BASE = `http://localhost:${PORT}`;
const webPrefs = { autoplayPolicy: 'no-user-gesture-required', preload: path.join(__dirname, 'preload.js') };

let server = null;
let quitting = false;
let main = null;
let display = null;
let control = null;

const dataDir = () => path.join(app.getPath('userData'), 'data');
const logFile = () => path.join(app.getPath('userData'), 'server.log');

// প্রজেক্টরের ডিসপ্লেতে "fullscreen" লেখা লুকায়
function hideFullscreenUI(win) {
  const js = `(() => {
    const re = /full\\s*-?screen|ফুল\\s*স্ক্রিন/i;
    const hide = () => document.querySelectorAll('button,a,div,span').forEach(el => {
      if (el.children.length === 0 && re.test(el.textContent || '')) {
        (el.closest('button,a') || el).style.display = 'none';
      }
    });
    hide();
    new MutationObserver(hide).observe(document.documentElement, { childList: true, subtree: true });
  })();`;
  win.webContents.on('did-finish-load', () => win.webContents.executeJavaScript(js));
}

// কন্ট্রোলারে "Install app" ব্যানার আর প্রিভিউ লুকায়
function hideControlUI(win) {
  const js = `(() => {
    const inst = /install\\s*app|app\\s*install|add to home|ইনস্টল/i;
    const prev = /^\\s*(live\\s*)?(preview|প্রিভিউ)/i;
    const fixedBox = el => {
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const pos = getComputedStyle(p).position;
        if (pos === 'fixed' || pos === 'sticky') return p;
      }
      return null;
    };
    const run = () => {
      document.querySelectorAll('button,a,div,span,p,h1,h2,h3,h4').forEach(el => {
        if (el.children.length) return;
        const t = (el.textContent || '').trim();
        if (!t || t.length > 40) return;
        if (inst.test(t)) {
          (fixedBox(el) || el.closest('button,a') || el).style.display = 'none';
        } else if (prev.test(t)) {
          let box = el.closest('section,article,[class*=card],[class*=panel]') || el.parentElement;
          if (box && box.querySelectorAll('button').length > 8) box = el.parentElement;
          if (box) box.style.display = 'none';
        }
      });
      document.querySelectorAll('iframe:not([title="Web"]),[class*=preview i],[id*=preview i]').forEach(el => {
        el.style.display = 'none';
      });
    };
    run();
    new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true });
  })();`;
  win.webContents.on('did-finish-load', () => win.webContents.executeJavaScript(js));
}


// ---- the web server (runs inside the app, using the app's own Node) ----
function serverEntry() {
  const dir = app.isPackaged ? path.join(process.resourcesPath, 'server') : path.join(__dirname, 'server');
  return path.join(dir, 'server.js');
}

const CAM_PASS = 'change-me-2468';
const LK_KEY = 'pflocal';
const LK_SECRET = require('crypto').randomBytes(32).toString('hex');

function lanIp() {
  const all = Object.entries(require('os').networkInterfaces())
    .filter(([name]) => !/virtual|vmware|vethernet|loopback/i.test(name))
    .flatMap(([, list]) => list)
    .filter((n) => n.family === 'IPv4' && !n.internal);
  const best = all.find((n) => n.address.startsWith('192.168.')) || all[0];
  return best ? best.address : '127.0.0.1';
}

function startLiveKit() {
  const dir = app.isPackaged ? process.resourcesPath : __dirname;
  const exe = path.join(dir, 'livekit', 'livekit-server.exe');
  if (!fs.existsSync(exe)) return;
  const out = fs.openSync(logFile(), 'a');
  const lk = spawn(exe, ['--bind', '0.0.0.0', '--node-ip', lanIp()], {
    env: { ...process.env, LIVEKIT_KEYS: LK_KEY + ': ' + LK_SECRET },
    stdio: ['ignore', out, out],
    windowsHide: true,
  });
  lk.on('error', (e) => fs.appendFileSync(logFile(), 'livekit: ' + e.message + '\n'));
  app.once('will-quit', () => lk.kill());
}

function startServer() {
  fs.mkdirSync(dataDir(), { recursive: true });
  const out = fs.openSync(logFile(), 'a');
  fs.writeSync(out, `\n--- start ${new Date().toISOString()} ---\n`);
  startLiveKit();
  const entry = serverEntry();
  server = spawn(process.execPath, [entry], {
    cwd: path.dirname(entry),
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      PORT: String(PORT),
      HOSTNAME: '0.0.0.0',
      LOCAL_MODE: '1',
      LIVEKIT_URL: 'ws://localhost:7880',
      LIVEKIT_API_KEY: LK_KEY,
      LIVEKIT_API_SECRET: LK_SECRET,
      CAMERA_PASSCODE: CAM_PASS,
      PF_DATA: dataDir(),
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: ['ignore', out, out],
    windowsHide: true,
  });
  server.on('exit', (code) => {
    server = null;
    if (!quitting) {
      dialog.showErrorBox('ProgramFlow', `সার্ভার বন্ধ হয়ে গেছে (code ${code}).\nলগ ফাইল: ${logFile()}`);
      app.quit();
    }
  });
}

function waitServer(ms) {
  const t0 = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const req = http.get(`${BASE}/api/local/info`, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) resolve();
        else retry();
      });
      req.on('error', retry);
      req.setTimeout(2000, () => req.destroy());
    };
    const retry = () => {
      if (Date.now() - t0 > ms) reject(new Error('timeout'));
      else setTimeout(tryOnce, 500);
    };
    tryOnce();
  });
}

// ---- windows ----
function openDisplay() {
  if (display && !display.isDestroyed()) {
    display.show();
    display.focus();
    return;
  }
  const primary = screen.getPrimaryDisplay();
  const external = screen.getAllDisplays().find((d) => d.id !== primary.id);
  const opts = { autoHideMenuBar: true, title: 'ProgramFlow - Display', webPreferences: webPrefs };
  if (external) Object.assign(opts, { x: external.bounds.x, y: external.bounds.y, width: external.bounds.width, height: external.bounds.height, fullscreen: true, kiosk: true });
  else Object.assign(opts, { width: 1280, height: 720 });
  display = new BrowserWindow(opts);
  display.loadURL(`${BASE}/`);
  hideFullscreenUI(display);
  display.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') display.setFullScreen(!display.isFullScreen());
  });
}

function openControl() {
  if (control && !control.isDestroyed()) {
    control.show();
    control.focus();
    return;
  }
  control = new BrowserWindow({ width: 1280, height: 800, autoHideMenuBar: true, title: 'ProgramFlow - Control', webPreferences: webPrefs });
  control.loadURL(`${BASE}/control`);
  hideControlUI(control);
  control.maximize();
  // the live screen plays the sound, so the control window stays quiet
  control.webContents.setAudioMuted(true);
  control.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') control.setFullScreen(!control.isFullScreen());
  });
}

function goHome() {
  if (main && !main.isDestroyed()) main.loadURL(`${BASE}/offline`);
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'ProgramFlow',
        submenu: [
          { label: 'হোম', accelerator: 'CmdOrCtrl+H', click: goHome },
          { type: 'separator' },
          { label: 'লাইভ স্ক্রিন', click: openDisplay },
          { label: 'Editor', click: openControl },
          { type: 'separator' },
          ...vcam.menu(BASE, webPrefs),
          { label: 'ডেটার ফোল্ডার খুলুন', click: () => shell.openPath(app.getPath('userData')) },
          { label: 'বন্ধ করুন', role: 'quit' },
        ],
      },
    ])
  );
}

async function boot() {
  buildMenu();
  require('./https')(Number(new URL(BASE).port), lanIp());
  require('./update')();
  main = new BrowserWindow({ width: 1100, height: 780, title: 'ProgramFlow Offline', autoHideMenuBar: true, webPreferences: webPrefs });
  main.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<body style="margin:0;background:#0b1020;color:#8b95b8;font:22px sans-serif;display:flex;align-items:center;justify-content:center;height:100vh">ProgramFlow চালু হচ্ছে…</body>'));
  main.on('closed', () => app.quit());
  startServer();
  try {
    await waitServer(120000);
    main.loadURL(`${BASE}/offline`);
  } catch {
    dialog.showErrorBox('ProgramFlow', `সার্ভার চালু হয়নি।\nলগ ফাইল দেখুন: ${logFile()}`);
    shell.openPath(app.getPath('userData'));
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (main && !main.isDestroyed()) {
      if (main.isMinimized()) main.restore();
      main.focus();
    }
  });
  ipcMain.handle('pf-open', (e, what) => {
    if (what === 'display') openDisplay();
    else if (what === 'control') openControl();
  });
  app.whenReady().then(boot);
  app.on('before-quit', () => {
    quitting = true;
    if (server) server.kill();
  });
  app.on('window-all-closed', () => app.quit());
}
