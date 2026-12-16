const { app, BrowserWindow, screen } = require('electron');

const BASE = 'https://programflow.vercel.app';
const CONTROL_URL = 'https://programflow.vercel.app/control/36e38321-243b-4406-80e8-38f26816e3d2';
const DISPLAY_URL = BASE;   // দর্শকের ডিসপ্লে পেজ

const webPrefs = { autoplayPolicy: 'no-user-gesture-required' };
let control = null;

function openControl(bounds) {
  if (control && !control.isDestroyed()) {
    control.show();
    control.focus();
    return;
  }
  control = new BrowserWindow({
    x: bounds.x + 40,
    y: bounds.y + 40,
    width: 1280,
    height: 800,
    autoHideMenuBar: true,
    title: 'ProgramFlow - Control',
    webPreferences: webPrefs
  });
  control.loadURL(CONTROL_URL);
  control.webContents.setAudioMuted(true);
  control.once('ready-to-show', () => { control.show(); control.focus(); });
}

function openDisplay(bounds, primaryBounds) {
  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    fullscreen: true,
    autoHideMenuBar: true,
    title: 'ProgramFlow - Display',
    webPreferences: webPrefs
  });
  win.loadURL(DISPLAY_URL);
  win.webContents.on('before-input-event', (e, input) => {
    if (input.control && input.shift && input.key.toLowerCase() === 'c') {
      openControl(primaryBounds);
    }
  });
  return win;
}

app.whenReady().then(() => {
  const primary = screen.getPrimaryDisplay();
  const external = screen.getAllDisplays().find(d => d.id !== primary.id);

  if (external) {
    openDisplay(external.bounds, primary.bounds);
    openControl(primary.bounds);
    control.on('closed', () => app.quit());
  } else {
    openDisplay(primary.bounds, primary.bounds);
  }
});

app.on('window-all-closed', () => app.quit());
