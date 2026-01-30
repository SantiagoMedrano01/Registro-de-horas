const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let mainWindow;
let nextServerProcess;

const isDev = !app.isPackaged;
const PORT_DEV = 3000;
let currentPort = PORT_DEV;

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = http.createServer();
    server.listen(0, () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, '../public/icon-512x512.png'),
    autoHideMenuBar: true,
  });

  const startUrl = `http://localhost:${currentPort}`;

  const loadApp = () => {
    mainWindow.loadURL(startUrl).catch(() => {
      console.log('Server not ready, retrying...');
      setTimeout(loadApp, 1000);
    });
  };

  loadApp();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

const startNextServer = (port) => {
  if (isDev) return;

  const serverPath = path.join(process.resourcesPath, 'app', '.next', 'standalone', 'server.js');
  console.log('Starting server from:', serverPath);

  const env = { ...process.env, PORT: port.toString(), NODE_ENV: 'production' };

  const { fork } = require('child_process');
  nextServerProcess = fork(serverPath, [], {
    env,
    cwd: path.dirname(serverPath)
  });

  nextServerProcess.on('error', (err) => {
    console.error('Failed to start server:', err);
  });
};

app.on('ready', async () => {
  if (!isDev) {
    try {
      currentPort = await getFreePort();
      startNextServer(currentPort);
    } catch (err) {
      console.error('Failed to get free port:', err);
    }
  }
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on('will-quit', () => {
  if (nextServerProcess) {
    nextServerProcess.kill();
  }
});
