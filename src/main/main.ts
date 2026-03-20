/* eslint global-require: off, no-console: off, promise/always-return: off */

/**
 * This module executes inside of electron's main process. You can start
 * electron renderer process from here and communicate with the other processes
 * through IPC.
 *
 * When running `npm run build` or `npm run build:main`, this file is compiled to
 * `./src/main.js` using webpack. This gives us some performance wins.
 */
import path from 'path';
import { app, BrowserWindow, shell, ipcMain, screen, dialog, Display } from 'electron';
import { autoUpdater } from 'electron-updater';
import log from 'electron-log';
import { resolveHtmlPath, updateMonitorData, validateExecutablePath, predictDrawnChar, launchApp, executeSystemFunction } from './util';
import { loadStore } from './store';

class AppUpdater { 
  constructor() {
    log.transports.file.level = 'info';
    autoUpdater.logger = log;
    autoUpdater.checkForUpdatesAndNotify();
  }
} 

let trayWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let overlayWindows: BrowserWindow[] = [];

ipcMain.on('ipc-example', async (event, arg) => {
  const msgTemplate = (pingPong: string) => `IPC test: ${pingPong}`;
  console.log(msgTemplate(arg));
  event.reply('ipc-example', msgTemplate('pong'));
}); 

if (process.env.NODE_ENV === 'production') {
  const sourceMapSupport = require('source-map-support');
  sourceMapSupport.install();
} 

const isDebug = process.env.NODE_ENV === 'development' || process.env.DEBUG_PROD === 'true';

if (isDebug) {
  require('electron-debug').default({
    showDevTools: false,
  });
}

const RESOURCES_PATH = app.isPackaged ? path.join(process.resourcesPath, 'assets') : path.join(__dirname, '../../assets');

const getAssetPath = (...paths: string[]): string => {
  return path.join(RESOURCES_PATH, ...paths);
};

const installExtensions = async () => {
  const installer = require('electron-devtools-installer');
  const forceDownload = !!process.env.UPGRADE_EXTENSIONS;
  const extensions = ['REACT_DEVELOPER_TOOLS'];

  return installer
    .default(
      extensions.map((name) => installer[name]),
      forceDownload,
    )
    .catch(console.log);
};

const createWindow = () => {
  const cursor = screen.getCursorScreenPoint();
  const popupWidth = 100;
  const popupHeight = 105;

  trayWindow = new BrowserWindow({
    show: false,
    width: popupWidth,
    height: popupHeight,
    x: cursor.x,
    y: cursor.y - popupHeight,
    transparent: true, 
    resizable: false,
    frame: false,
    alwaysOnTop: true,
    icon: getAssetPath('icon.png'),
    webPreferences: {
      preload: app.isPackaged
        ? path.join(__dirname, 'preload.js')
        : path.join(__dirname, '../../.erb/dll/preload.js'),
    }, 
  });

  trayWindow.setMenu(null);

  trayWindow.loadURL(resolveHtmlPath('index.html'));

  trayWindow.on('ready-to-show', () => {
    if (!trayWindow) {
      throw new Error('"trayWindow" is not defined');
    }
    if (process.env.START_MINIMIZED) {
      trayWindow.minimize();
    } else {
      trayWindow.show();
    }
  }); 

  trayWindow.on('blur', () => {
    trayWindow?.close();
  })

  trayWindow.on('closed', () => {
    trayWindow = null;
  });

  // Open urls in the user's browser
  trayWindow.webContents.setWindowOpenHandler((edata) => {
    shell.openExternal(edata.url);
    return { action: 'deny' };
  });

  // Remove this if your app does not use auto updates
  // eslint-disable-next-line
  new AppUpdater();
};
//IPC Handlers for electron-store
const initializeElectronStoreHandlers = (store: any) => {
  ipcMain.handle('store-get', (_event, key: string) => {
    return store.get(key);
  });

  ipcMain.handle('store-set', (_event, key: string, value: any) => {
    store.set(key, value);
    return true;
  });

  ipcMain.handle('store-delete', (_event, key: string) => {
    store.delete(key);
    return true;
  });

  ipcMain.handle('store-get-all', (_event) => {
    return store.store;
  });
}
/** Add event listeners...*/
app.on('window-all-closed', () => {
  // Respect the OSX convention of having the application in memory even
  // after all windows have been closed
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.whenReady().then(async () => {
  const store = await loadStore();
  initializeElectronStoreHandlers(store);

  if (isDebug) {
    await installExtensions();
  }
 
  updateMonitorData(store);
  screen.on('display-added', () => updateMonitorData(store));
  screen.on('display-removed', () => updateMonitorData(store));
  screen.on('display-metrics-changed', () => updateMonitorData(store));

  createWindow();
  app.on('activate', () => {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (trayWindow === null) createWindow();
  });
}).catch(console.log);

// Create Settings and Overlay Windows
const createSettingsWindow = () => {
  if(settingsWindow) {
    settingsWindow.focus();
    return;
  }

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  settingsWindow = new BrowserWindow({
    show: false,
    width: Math.round(width * 0.4),
    height: Math.round(height * 0.6),
    transparent: false, 
    resizable: false,
    maximizable: false,
    frame: false, 
    alwaysOnTop: true, //dev only 
    movable: true,
    icon: getAssetPath('icon.png'),
    webPreferences: {
      preload: app.isPackaged
        ? path.join(__dirname, 'preload.js')
        : path.join(__dirname, '../../.erb/dll/preload.js'),
    },
  }); 

  settingsWindow.loadURL(resolveHtmlPath('index.html') + '?window=settings');

  settingsWindow.once('ready-to-show', () => {
    settingsWindow?.show();
  });
  
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });

  // settingsWindow.webContents.openDevTools()
}

const createOverlayWindow = (display: Display): void => {
  const existing = overlayWindows.find(w => {
    const bounds = w.getBounds()
    return bounds.x === display.bounds.x && bounds.y === display.bounds.y
  })

  if (existing) {
    existing.focus()
    return
  }

  const overlayWindow = new BrowserWindow({
    show: false,
    fullscreen: true,
    transparent: true,
    resizable: false,
    frame: false,
    alwaysOnTop: true, // dev only
    x: display.bounds.x,
    y: display.bounds.y,
    movable: false,
    icon: getAssetPath('icon.png'),
    webPreferences: {
      preload: app.isPackaged
        ? path.join(__dirname, 'preload.js')
        : path.join(__dirname, '../../.erb/dll/preload.js'),
    }, 
  })

  // overlayWindow.webContents.openDevTools()

  overlayWindow.loadURL(
    resolveHtmlPath('index.html') + '?window=overlay&monitorId=' + String(display.id)
  )

  overlayWindow.once('ready-to-show', () => {
    overlayWindow.show()
    overlayWindow.setAlwaysOnTop(true, 'screen-saver')
    overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  }) 

  overlayWindow.on('blur', () => {
    overlayWindow.setAlwaysOnTop(true, 'screen-saver')
  })

  overlayWindow.on('closed', () => {
    overlayWindows = overlayWindows.filter(w => w !== overlayWindow)
  })
 
  overlayWindows.push(overlayWindow)
}

// Handle IPC requests for tray actions
ipcMain.handle('open-settings', async (event) => {
  if (event.sender === trayWindow?.webContents) {
    createSettingsWindow();
    trayWindow?.hide();
    return { success: true };
  }
  return { success: false, error: 'Unauthorized' };
});
 
ipcMain.handle('open-overlay', async (event) => {
  if (event.sender === trayWindow?.webContents) {
    const displays: Display[] = screen.getAllDisplays();
    displays.forEach(display => createOverlayWindow(display));
    // displays.forEach((display, index) => {
    //   if(index !== 1) { // temp condition for dev, only open on secondary monitor
    //     createOverlayWindow(display)
    //   }
    // }) 
    trayWindow?.hide();  
    return { success: true };
  }
  return { success: false, error: 'Unauthorized' };
});

ipcMain.handle('close-window', async (event) => {
  if (event.sender === trayWindow?.webContents) {
    trayWindow?.close();
    return { success: true };
  } else if (event.sender === settingsWindow?.webContents) {
    settingsWindow?.close();
    return { success: true };
  } else {
    const overlay = overlayWindows.find(w => w.webContents === event.sender)
    if (overlay && !overlay.isDestroyed()) {
      overlay.close()
      return { success: true }
    }
  }
  return { success: false, error: 'Unauthorized' };
})

ipcMain.handle('close-all-overlays', async (event) => {
  overlayWindows.forEach(w => {
    if (!w.isDestroyed() && w.webContents !== event.sender) {
      w.webContents.send('trigger-close')
    }
  })
  return { success: true }
})
//Handle IPC requests for gesture configs
ipcMain.handle('open-file-dialog', async (event) => {
  // Get the window that sent the request
  const win = BrowserWindow.fromWebContents(event.sender);
  
  const result = await dialog.showOpenDialog(win!, { // Pass the parent window
    properties: ['openFile'],
    filters: [
      { 
        name: 'Executable Files', 
        extensions: process.platform === 'win32' 
          ? ['exe'] 
          : process.platform === 'darwin'
            ? ['app']
            : ['sh', 'bin', 'out']
      },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (result.canceled) {
    return null;
  }

  return result.filePaths[0];
});
ipcMain.handle('validate-file-path', async (_event, filePath: string) => validateExecutablePath(filePath, { strictMode: false }));
// Handle IPC requests for NN model prediction 
ipcMain.handle('predict-char', async (_, input: number[]) => predictDrawnChar(new Float32Array(input)));
// Handle IPC requests for completing gesture actions
ipcMain.handle('launch-app',
  async (_event, targetPath: string, x: number, y: number, w: number, h: number, reuseBrowser: boolean = false) => {
    if (
      !targetPath ||
      typeof targetPath !== 'string' ||
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      !Number.isInteger(w) ||
      !Number.isInteger(h) ||
      w <= 0 ||
      h <= 0
    ) {
      return {
        success: false,
        category: 1,
        platformReason: 'Invalid arguments.',
        windowId: 0,
        processId: 0,
      };
    }
    return launchApp(targetPath, x, y, w, h, reuseBrowser);
  }
); 

ipcMain.handle('execute-system-function', async (_event, functionName: string) => {
  const functionCommand = functionName.split(' – ')[0]
  console.log('Executing system function:', functionCommand);
  return executeSystemFunction(functionCommand);
});