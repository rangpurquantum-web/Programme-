const { app, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');

module.exports = () => {
  if (!app.isPackaged) return;
  autoUpdater.on('error', () => {});
  autoUpdater.once('update-downloaded', async () => {
    const r = await dialog.showMessageBox({
      title: 'আপডেট',
      message: 'নতুন ভার্সন প্রস্তুত। এখন আপডেট করবেন?',
      detail: 'অনুষ্ঠান চললে "পরে" দিন, অ্যাপ বন্ধ করলে আপডেট হবে।',
      buttons: ['এখন', 'পরে'],
      defaultId: 1,
      cancelId: 1,
    });
    if (r.response === 0) autoUpdater.quitAndInstall(true, true);
  });
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, 60 * 60 * 1000);
};
