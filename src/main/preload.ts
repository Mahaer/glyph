// Disable no-unused-vars, broken for spread args
/* eslint no-unused-vars: off */
import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import { storeDefaults } from './store';
import type { OS } from '../types/types';

export type Channels = 'ipc-example' | 'trigger-close';

const electronHandler = {
  ipcRenderer: {
    sendMessage(channel: Channels, ...args: unknown[]) {
      ipcRenderer.send(channel, ...args);
    },
    on(channel: Channels, func: (...args: unknown[]) => void) {
      const subscription = (_event: IpcRendererEvent, ...args: unknown[]) =>
        func(...args);
      ipcRenderer.on(channel, subscription);

      return () => {
        ipcRenderer.removeListener(channel, subscription);
      };
    },
    once(channel: Channels, func: (...args: unknown[]) => void) {
      ipcRenderer.once(channel, (_event, ...args) => func(...args));
    },
  },
  closeWindow: () => ipcRenderer.invoke('close-window'),
  closeAllOverlays: () => ipcRenderer.invoke('close-all-overlays'),
  openSettings: () => ipcRenderer.invoke('open-settings'),
  openOverlay: () => ipcRenderer.invoke('open-overlay'),
  store: {
    get: (key: string) => ipcRenderer.invoke('store-get', key),
    set: (key: string, value: unknown) =>
      ipcRenderer.invoke('store-set', key, value),
    delete: (key: string) => ipcRenderer.invoke('store-delete', key),
    getAll: () => ipcRenderer.invoke('store-get-all'),
    defaults: storeDefaults,
  },
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
  validateFilePath: (filePath: string) => ipcRenderer.invoke('validate-file-path', filePath),
  predictChar: (input: number[]) => ipcRenderer.invoke('predict-char', input),
  launchApp: (targetPath: string, x: number, y: number, w: number, h: number, reuseBrowser: boolean = false) =>
    ipcRenderer.invoke('launch-app', targetPath, x, y, w, h, reuseBrowser),
  executeSystemFunction: (functionName: string) => ipcRenderer.invoke('execute-system-function', functionName),
  platform: ((process.platform === 'win32') ? 'Windows' 
    : (process.platform === 'darwin') ? 'Mac' 
    : 'Linux') as OS,
};

contextBridge.exposeInMainWorld('electron', electronHandler);

export type ElectronHandler = typeof electronHandler;
