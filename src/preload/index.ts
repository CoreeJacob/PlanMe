import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron'
import type { MenuCommand, PlanMeApi } from '@shared/types'

const subscribe = <T>(channel: string, callback: (value: T) => void): (() => void) => {
  const listener = (_event: IpcRendererEvent, value: T): void => callback(value)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: PlanMeApi = {
  getStartup: () => ipcRenderer.invoke('app:startup'),
  listBoards: () => ipcRenderer.invoke('boards:list'),
  createBoard: (name) => ipcRenderer.invoke('boards:create', name),
  openBoard: (path) => ipcRenderer.invoke('boards:open', path),
  renameBoard: (path, name) => ipcRenderer.invoke('boards:rename', path, name),
  trashBoard: (path) => ipcRenderer.invoke('boards:trash', path),
  revealBoard: (path) => ipcRenderer.invoke('boards:reveal', path),
  chooseRoot: () => ipcRenderer.invoke('boards:chooseRoot'),
  saveBoard: (path, request) => ipcRenderer.invoke('boards:save', path, request),
  setLastBoard: (path) => ipcRenderer.invoke('boards:setLast', path),
  boardShown: () => ipcRenderer.invoke('board:shown'),
  boardTrouble: (path) => ipcRenderer.invoke('board:trouble', path),
  listSprites: () => ipcRenderer.invoke('sprites:list'),
  chooseSpriteRoot: () => ipcRenderer.invoke('sprites:chooseRoot'),
  watchSprites: (on) => ipcRenderer.invoke('sprites:watch', on),
  onSpritesChanged: (callback) => subscribe<void>('sprites:changed', callback),
  spriteProject: (path, board, src) => ipcRenderer.invoke('sprites:project', path, board, src),
  copySprites: (board, paths, fromBoard) => ipcRenderer.invoke('sprites:copy', board, paths, fromBoard),
  revealSprite: (path) => ipcRenderer.invoke('sprites:reveal', path),
  watchBoard: (board) => ipcRenderer.invoke('board:watch', board),
  onBoardChangedOutside: (callback) => subscribe<void>('board:changedOutside', callback),
  readBoard: (board) => ipcRenderer.invoke('boards:read', board),
  onBoardListChanged: (callback) => subscribe<void>('boards:listChanged', callback),
  listBackups: () => ipcRenderer.invoke('backups:list'),
  restoreBackup: (board, id) => ipcRenderer.invoke('backups:restore', board, id),
  revealBackups: (board) => ipcRenderer.invoke('backups:reveal', board),
  setTheme: (theme) => ipcRenderer.invoke('app:setTheme', theme),
  openWebLink: (url) => ipcRenderer.invoke('app:openWebLink', url),
  ask: (question) => ipcRenderer.invoke('app:ask', question),
  importImages: (board, paths) => ipcRenderer.invoke('images:import', board, paths),
  importImageData: (board, name, data) => ipcRenderer.invoke('images:importData', board, name, data),
  copyImage: (from, src, to) => ipcRenderer.invoke('images:copy', from, src, to),
  chooseImages: () => ipcRenderer.invoke('images:choose'),
  pathForFile: (file) => webUtils.getPathForFile(file),
  listImages: (board) => ipcRenderer.invoke('images:list', board),
  watchImages: (board) => ipcRenderer.invoke('images:watch', board),
  onImagesChanged: (callback) => subscribe<void>('images:changed', callback),
  createImageFolder: (board, parent, name) => ipcRenderer.invoke('images:createFolder', board, parent, name),
  moveImages: (board, entries, folder) => ipcRenderer.invoke('images:move', board, entries, folder),
  renameImageEntry: (board, entry, name) => ipcRenderer.invoke('images:rename', board, entry, name),
  trashImageEntries: (board, entries) => ipcRenderer.invoke('images:trash', board, entries),
  revealImage: (board, entry) => ipcRenderer.invoke('images:reveal', board, entry),
  onMenuCommand: (callback) => subscribe<MenuCommand>('menu:command', callback),
  onFlush: (callback) =>
    subscribe<void>('app:flush', () => {
      void callback()
        .catch((err) => console.error(err))
        .finally(() => ipcRenderer.send('app:flushed'))
    })
}

contextBridge.exposeInMainWorld('api', api)
