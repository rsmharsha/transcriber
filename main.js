const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

let mainWindow = null;
let pythonProcess = null;

function checkFfmpeg() {
  return new Promise((resolve) => {
    const proc = spawn('ffmpeg', ['-version'], { stdio: 'ignore' });
    proc.on('error', () => resolve(false));
    proc.on('close', (code) => resolve(code === 0));
  });
}

async function createWindow() {
  const ffmpegOk = await checkFfmpeg();

  mainWindow = new BrowserWindow({
    width: 720,
    height: 560,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('ffmpeg-status', ffmpegOk);
    }
  });

  mainWindow.on('close', () => {
    if (pythonProcess) {
      pythonProcess.kill();
      pythonProcess = null;
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ── IPC handlers ────────────────────────────────────────────────

ipcMain.handle('pick-video', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Select a video file',
    filters: [{ name: 'Videos', extensions: ['mp4', 'mkv', 'mov', 'avi', 'webm'] }],
    properties: ['openFile'],
  });
  return canceled ? null : filePaths[0];
});

ipcMain.handle('pick-save-location', async (_, defaultName) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Save transcript as',
    defaultPath: defaultName,
    filters: [{ name: 'Text files', extensions: ['txt'] }],
  });
  return canceled ? null : filePath;
});

ipcMain.handle('transcribe', (_, videoPath, outputPath) => {
  if (pythonProcess) return; // guard against double-spawn

  const pythonPath = process.platform === 'win32'
    ? path.join(__dirname, 'python', '.venv', 'Scripts', 'python.exe')
    : path.join(__dirname, 'python', '.venv', 'bin', 'python');

  let sentErrorEvent = false;
  let stdoutBuffer = '';

  pythonProcess = spawn(pythonPath, [
    path.join(__dirname, 'python', 'transcribe.py'),
    videoPath,
    outputPath,
  ]);

  pythonProcess.stdout.on('data', (data) => {
    stdoutBuffer += data.toString();
    const lines = stdoutBuffer.split('\n');
    stdoutBuffer = lines.pop(); // hold back incomplete line
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const event = JSON.parse(trimmed);
        if (event.stage === 'error') sentErrorEvent = true;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('progress', event);
        }
      } catch {
        // non-JSON output from Python (warnings etc.) — ignore
      }
    }
  });

  pythonProcess.stderr.on('data', (data) => {
    console.error('[python stderr]', data.toString().trimEnd());
  });

  pythonProcess.on('close', (code) => {
    pythonProcess = null;
    if (code !== 0 && code !== null && !sentErrorEvent) {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('progress', {
          stage: 'error',
          message: `Transcription process exited with code ${code}.`,
        });
      }
    }
  });
});

ipcMain.handle('cancel', () => {
  if (pythonProcess) {
    pythonProcess.kill();
    pythonProcess = null;
  }
});

ipcMain.handle('reveal', (_, filePath) => {
  shell.showItemInFolder(filePath);
});
