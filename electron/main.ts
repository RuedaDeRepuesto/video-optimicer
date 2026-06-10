import { app, BrowserWindow, ipcMain, shell, dialog } from 'electron';
import * as path from 'path';
const ffmpeg = require('fluent-ffmpeg');

// Configuracion de ruta binaria estatica instalada via ffmpeg-installer
let ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
// En produccion el ejecutable debe apuntar a la carpeta desempaquetada
ffmpegPath = ffmpegPath.replace('app.asar', 'app.asar.unpacked');
ffmpeg.setFfmpegPath(ffmpegPath);

let mainWindow: BrowserWindow | null = null;

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 1200,
    minHeight: 820,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    // In development mode, load the angular dev server
    await mainWindow.loadURL('http://localhost:4200');
    //mainWindow.webContents.openDevTools();
  } else {
    // In production mode, load the angular built files
    await mainWindow.loadFile(path.join(__dirname, '../video-optimicer/browser/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', () => {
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

// Registrar evento IPC nativo usando promesas/async-await
ipcMain.handle('ffmpeg-start', async (event, payload) => {
  return new Promise((resolve, reject) => {
    try {
      const { input, output, args } = payload;

      ffmpeg(input)
        .outputOptions(args)
        .output(output)
        .on('progress', (progress: any) => {
          if (progress && progress.percent !== undefined) {
            event.sender.send('ffmpeg-progress', progress.percent);
          }
        })
        .on('end', () => {
          resolve({ success: true, output });
        })
        .on('error', (err: any) => {
          reject(err.message);
        })
        .run();
    } catch (error) {
      reject(error);
    }
  });
});

ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'Videos', extensions: ['mp4', 'mkv', 'avi', 'webm', 'mov', 'flv', 'wmv'] }]
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('select-save-file', async (event, defaultPath) => {
  const result = await dialog.showSaveDialog({
    defaultPath: defaultPath
  });
  return result.canceled ? null : result.filePath;
});
