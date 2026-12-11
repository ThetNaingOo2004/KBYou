const { app, BrowserWindow, session, shell } = require('electron');
const path = require('node:path');

const DEV_URL = process.env.ELECTRON_START_URL;
const ICON_PATH = path.join(
  __dirname,
  process.platform === 'win32' ? '../build/icon.ico' : '../build/icon.png'
);

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 620,
    title: 'Quiet Space',
    icon: ICON_PATH,
    backgroundColor: '#F6FAF8',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Open external links (e.g., Google Maps Directions) in the user's default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    const isLocalFile = url.startsWith('file://');
    const isDevServer = DEV_URL && url.startsWith(DEV_URL);
    if (!isLocalFile && !isDevServer && (url.startsWith('http://') || url.startsWith('https://'))) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  if (DEV_URL) {
    win.loadURL(DEV_URL);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  if (process.env.ELECTRON_SMOKE_TEST === '1') {
    const consoleErrors = [];
    win.webContents.on('console-message', (details) => {
      if (details && (details.level === 'error' || details.level >= 3)) {
        consoleErrors.push(details.message || String(details));
      }
    });
    win.webContents.on('did-finish-load', async () => {
      try {
        await new Promise((r) => setTimeout(r, 800));
        const info = await win.webContents.executeJavaScript(`({
          title: document.title,
          rootTextLen: (document.getElementById('root')?.innerText || '').trim().length,
          isDesktop: Boolean(window.quietSpaceDesktop?.isDesktop),
          platform: window.quietSpaceDesktop?.platform || null
        })`);
        console.log('ELECTRON_SMOKE_RESULT', JSON.stringify({ ...info, consoleErrors }));
        app.exit(info.rootTextLen > 20 && info.isDesktop && consoleErrors.length === 0 ? 0 : 1);
      } catch (err) {
        console.error('ELECTRON_SMOKE_ERROR', err);
        app.exit(1);
      }
    });
  }
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.quietspace.app');

  // Permit geolocation access inside the desktop application
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'geolocation') {
      callback(true);
      return;
    }
    callback(false);
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
