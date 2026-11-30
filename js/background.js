import browser from './libs/browser-support.js';
import { Storage } from './libs/storage.js';
import { setupOnInstallListener } from './onInstall.js';

let settingsCache = [];
let menuRebuildQueue = Promise.resolve();
const i18n = msg => browser.i18n.getMessage(msg);
const manifest = browser.runtime.getManifest();

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
   // console.debug('message.action', message.action, sender);
   // if (!sender.tab) return;

   const { action, options = [] } = message || {};

   switch (action) {
      case 'new-menu':
         settingsCache = options.filter(menuItem => menuItem.activeTab && menuItem.searchList.length);
         createMenu(settingsCache)
            .then(() => sendResponse({ ok: true }))
            .catch(err => sendResponse({ ok: false, error: err?.message }));
         return true;

      case 'refresh-menus':
         console.log('Received "refresh-menus" message, re-initializing data');
         initializeStorageData({ force: true })
            .then(() => sendResponse({ ok: true }))
            .catch(err => sendResponse({ ok: false, error: err?.message }));
         return true;
   }
});

browser.contextMenus.onClicked.addListener(async (clickData, tab) => {
   // console.debug('message.action', message.action, sender);

   try {
      const { menuItemId } = clickData;
      const payload = parseMenuId(menuItemId);
      const { command = payload, tabIdx, url, contextType } = typeof payload === 'object' ? payload : {};

      const dataForSearch = resolveSearchData(clickData, contextType);
      if (!dataForSearch && command !== 'open-settings') return;

      switch (command) {
         case 'open-settings':
            browser.runtime.openOptionsPage();
            break;

         case 'open-all':
            await openAllTabs(tabIdx, dataForSearch);
            break;

         case 'open-tab':
            await openTab(url, dataForSearch);
            break;

         default:
            await openTab(command, dataForSearch);
            break;
      }
   } catch (error) {
      console.error('Error handling context menu click:', error);
   }

   async function openTab(url, textToSearch) {
      if (!url) return;
      const newUrl = url.replace('%s', () => textToSearch);
      try {
         await browser.tabs.create({
            url: newUrl,
            // selected: true
         });
      } catch (error) {
         console.error(`Error creating tab with url ${newUrl}:`, error);
      }
   }

   async function openAllTabs(tabIdx, textToSearch) {
      if (!settingsCache.length) {
         const settings = await Storage.get() || [];
         settingsCache = settings.filter(menuItem => menuItem.activeTab && menuItem.searchList.length);
      }

      const idx = Number(tabIdx);
      if (Number.isFinite(idx) && idx >= 0 && idx < settingsCache.length) {
         const menuItemGroup = settingsCache[idx];
         const activeItems = menuItemGroup.searchList.filter(item => item?.active);

         for (const item of activeItems) {
            await openTab(item.url, textToSearch);
            await sleep(100); // Introduce a small delay to reduce browser peak load when opening multiple tabs
         }
      }

      function sleep(ms) {
         return new Promise(resolve => setTimeout(resolve, ms));
      }
   }

   function resolveSearchData({ selectionText, srcUrl, linkUrl, pageUrl, frameUrl }, contextType) {
      const rawText = selectionText?.trim();
      const encodedText = rawText ? encodeURIComponent(rawText) : '';

      switch (contextType) {
         case 'image':
         case 'audio':
         case 'video':
            return srcUrl || encodedText || frameUrl || pageUrl;
         case 'link':
            return linkUrl || encodedText || frameUrl || pageUrl;
         case 'page':
            return frameUrl || pageUrl || encodedText;
         case 'selection':
            return encodedText || srcUrl || linkUrl || frameUrl || pageUrl;
         default:
            return encodedText || srcUrl || linkUrl || frameUrl || pageUrl;
      }
   }

   function parseMenuId(id) {
      try {
         return JSON.parse(id);
      } catch {
         return id;
      }
   }
});

export function createMenu(settingsToRender = settingsCache) {
   const task = menuRebuildQueue.then(() => rebuildContextMenus(settingsToRender));
   menuRebuildQueue = task.catch(err => {
      console.error('Error rebuilding context menus:', err);
   });
   return task;
}

function rebuildContextMenus(settingsToRender = settingsCache) {
   return new Promise(resolve => {
      browser.contextMenus.removeAll(() => {
         if (browser.runtime.lastError) {
            console.error('Error removing context menus:', browser.runtime.lastError);
         }

         const allContexts = new Set(['selection']);
         settingsToRender.forEach(tab => {
            if (tab.searchList.some(item => item?.active)) {
               allContexts.add(tab.contextType || 'selection');
            }
         });
         const defaultContexts = Array.from(allContexts);

         createMainMenuItem(defaultContexts);

         settingsToRender.forEach((tab, tabIdx) => createTabMenuItems({ tab, tabIdx }));

         // Separator
         browser.contextMenus.create({
            id: 'separator',
            type: 'separator',
            contexts: defaultContexts,
            parentId: 'main',
         });

         // Settings menu
         browser.contextMenus.create({
            id: 'open-settings',
            title: i18n('context_menu_settings') || 'Settings',
            contexts: ['all'],
            parentId: 'main',
         });

         resolve();
      });
   });

   function createMainMenuItem(contexts) {
      // let title;

      // if (contexts.includes('image')) {
      //    title = i18n('context_menu_search_image') || 'Search image';
      // } else {
      //    title = i18n('context_menu_search') || 'Search "%s"';
      // }

      browser.contextMenus.create({
         id: 'main',
         title: i18n('context_menu_search') || `${manifest.name} "%s"`,
         contexts,
      });
      // contexts.forEach(context => {
      //    const title = i18n('context_menu_search') || `${manifest.name} ${context === 'selection' ? '' : '%s'}`;
      //    browser.contextMenus.create({
      //       id: 'main',
      //       title,
      //       contexts: [context],
      //    });
      // })
   }

   function createTabMenuItems({ tab, tabIdx }) {
      const tabId = `menu-${tabIdx}`;

      // Straregy 1. Read each a item contextType
      // const itemContexts = tab.contextType ? [tab.contextType] : defaultContexts;
      // const activeChildren = tab.searchList
      //    .filter(item => item?.active)
      //    .map(item => {
      //       return {
      //          id: item.url,
      //          title: item.name,
      //          contexts: itemContexts,
      //          parentId: (tab.menuType == 'noSubmenu') ? 'main' : tabId,
      //       };
      //    });
      // if (!activeChildren.length) return;

      // if (tab.menuType == 'openAll' || tab.openAll) {
      //    createOpenAllMenuItem(tabIdx, itemContexts, tab.tab);
      //    return;
      // }

      // if (tab.menuType != 'noSubmenu' && !tab.noSubmenu) {
      //    const parentContexts = new Set();
      //    activeChildren.forEach(child => {
      //       child.contexts.forEach(ctx => parentContexts.add(ctx));
      //    });
      //    createSubmenu(tabId, parentContexts, tab.tab);
      // }

      // activeChildren.forEach(childProperties => browser.contextMenus.create(childProperties));

      // Straregy 2. Read only the tab contextType
      const hasActiveChildren = tab.searchList.some(item => item?.active);
      if (!hasActiveChildren) return;

      const contextType = tab.contextType || 'selection';
      const itemContexts = [contextType];

      if (!tab.menuType) tab.menuType = (tab.openAll && 'openAll') || (tab.noSubmenu && 'noSubmenu'); // legacy support

      if (tab.menuType == 'openAll') {
         createOpenAllMenuItem({ tabIdx, contexts: itemContexts, title: tab.tab, contextType });
         return;
      }

      if (tab.menuType != 'noSubmenu') {
         createSubmenu({ tabId, contexts: itemContexts, title: tab.tab });
      }

      tab.searchList.forEach((item, itemIdx) => {
         if (item?.active) {
            browser.contextMenus.create({
               id: JSON.stringify({ command: 'open-tab', url: item.url, tabIdx, itemIdx, contextType }),
               title: item.name || `menu-item ${itemIdx}`,
               contexts: itemContexts,
               parentId: (tab.menuType == 'noSubmenu') ? 'main' : tabId,
            });
         }
      });

      function createOpenAllMenuItem({ tabIdx, contexts, title = tab.tab, contextType }) {
         browser.contextMenus.create({
            id: JSON.stringify({ command: 'open-all', tabIdx, contextType }),
            title: `${title} ${String.fromCharCode(0x25BA)}`,
            contexts,
            parentId: 'main',
         });
      }

      function createSubmenu({ tabId, contexts, title = tab.tab }) {
         browser.contextMenus.create({
            id: tabId,
            title,
            contexts,
            parentId: 'main',
         });
      }
   }
}

export async function initializeStorageData({ force = false } = {}) {
   const settings = await Storage.get() || [];
   const nextCache = settings.filter(menuItem => menuItem.activeTab && menuItem.searchList.length);
   if (!force && JSON.stringify(nextCache) === JSON.stringify(settingsCache)) {
      return;
   }
   settingsCache = nextCache;
   await createMenu(settingsCache);
}

setupOnInstallListener(() => initializeStorageData({ force: true }));

browser.runtime.onStartup.addListener(() => {
   initializeStorageData({ force: true });
});

browser.storage.onChanged.addListener((_, namespace) => {
   if (namespace === 'sync' || namespace === 'local') {
      initializeStorageData({ force: false });
   }
});
