const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('quietSpaceDesktop', {
  isDesktop: true,
  platform: process.platform,
});
