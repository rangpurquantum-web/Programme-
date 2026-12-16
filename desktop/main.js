const { app, BrowserWindow, screen } = require('electron');

const BASE = 'https://programflow.vercel.app';
const CONTROL_URL = BASE;   // ল্যাপটপের কন্ট্রোল পেজ
const DISPLAY_URL = BASE;   // দর্শকের ডিসপ্লে পেজ

const webPrefs = { autoplayPolicy: 'no-user-gesture-required' };

function openDisplay(bounds) {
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
  return win;
}

app.whenReady().then(() => {
  const primary = screen.getPrimaryDisplay();
  const external = screen.getAllDisplays().find(d => d.id !== primary.id);

  if (external) {
    // প্রজেক্টর আছে: প্রজেক্টরে Display, ল্যাপটপে Control
    openDisplay(external.bounds);

    const control = new BrowserWindow({
      x: primary.bounds.x,
      y: primary.bounds.y,
      width: 1280,
      height: 800,
      autoHideMenuBar: true,
      title: 'ProgramFlow - Control',
      webPreferences: webPrefs
    });
    control.loadURL(CONTROL_URL);
    control.webContents.setAudioMuted(true);
    control.on('closed', () => app.quit());
  } else {
    // প্রজেক্টর নেই: শুধু Display ফুলস্ক্রিনে
    openDisplay(primary.bounds);
  }
});

app.on('window-all-closed', () => app.quit());
