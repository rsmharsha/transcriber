const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  pickVideo: () =>
    ipcRenderer.invoke('pick-video'),

  pickSaveLocation: (defaultName) =>
    ipcRenderer.invoke('pick-save-location', defaultName),

  transcribe: (videoPath, outputPath) =>
    ipcRenderer.invoke('transcribe', videoPath, outputPath),

  cancel: () =>
    ipcRenderer.invoke('cancel'),

  onProgress: (callback) =>
    ipcRenderer.on('progress', (_, event) => callback(event)),

  onFfmpegStatus: (callback) =>
    ipcRenderer.on('ffmpeg-status', (_, ok) => callback(ok)),

  reveal: (filePath) =>
    ipcRenderer.invoke('reveal', filePath),
});
