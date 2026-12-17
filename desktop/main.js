const { app, BrowserWindow, screen } = require('electron');

const BASE = 'https://programflow.vercel.app';
const CONTROL_URL = 'https://programflow.vercel.app/control/36e38321-243b-4406-80e8-38f26816e3d2';
const DISPLAY_URL = BASE;

const webPrefs = { autoplayPolicy: 'no-user-gesture-required' };
let control = null;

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

// ল্যাপটপে কন্ট্রোল উইন্ডো (ফুলস্ক্রিন, মিউট, F11 দিয়ে টগল)
function openControl(bounds) {
  if (control && !control.isDestroyed()) {
    control.show();
    control.focus();
    return;
  }
  control = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: 1280,
    height: 800,
    autoHideMenuBar: true,
    title: 'ProgramFlow - Control',
    webPreferences: webPrefs
  });
  control.loadURL(CONTROL_URL);
  hideControlUI(control);
  control.setFullScreen(true);
  control.webContents.setAudioMuted(true);
  control.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      control.setFullScreen(!control.isFullScreen());
    }
  });
  control.once('ready-to-show', () => control.focus());
}

// দর্শকের লাইভ স্ক্রিন (ফুলস্ক্রিন + কিয়স্ক)
function openDisplay(bounds, primaryBounds) {
  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    fullscreen: true,
    kiosk: true,
    autoHideMenuBar: true,
    title: 'ProgramFlow - Display',
    webPreferences: webPrefs
  });
  win.loadURL(DISPLAY_URL);
  hideFullscreenUI(win);
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.control && input.shift && input.key.toLowerCase() === 'c') {
      openControl(primaryBounds);
    }
  });
  return win;
}

app.whenReady().then(() => {
  const primary = screen.getPrimaryDisplay();
  const external = screen.getAllDisplays().find(d => d.id !== primary.id);

  if (external) {
    // প্রজেক্টর আছে: প্রজেক্টরে লাইভ স্ক্রিন, ল্যাপটপে কন্ট্রোলার
    openDisplay(external.bounds, primary.bounds);
    openControl(primary.bounds);
    control.on('closed', () => app.quit());
  } else {
    // প্রজেক্টর নেই: শুধু লাইভ স্ক্রিন ফুলস্ক্রিনে (Ctrl+Shift+C চাপলে কন্ট্রোলার)
    openDisplay(primary.bounds, primary.bounds);
  }
});

app.on('window-all-closed', () => app.quit());
