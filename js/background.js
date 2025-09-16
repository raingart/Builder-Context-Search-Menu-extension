import browser from './libs/browser-support.js';
import { Storage } from './libs/storage.js';
import { setupOnInstallListener } from './onInstall.js';

let settingsCache = [];
const menuSeparateSign = '::';
const i18n = msg => browser.i18n.getMessage(msg);
const manifest = browser.runtime.getManifest();

browser.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
   // console.debug('message.action', message.action, sender);
   // if (!sender.tab) return;

   const { action, options = [] } = message;

   switch (action) {
      case 'new-menu':
         settingsCache = options.filter(menuItem => menuItem.activeTab && menuItem.searchList.length);
         createMenu(settingsCache);
         break;

      case 'refresh-menus':
         console.log('Received "refresh-menus" message, re-initializing data');
         await initializeStorageData();
         break;
   }
});

browser.contextMenus.onClicked.addListener(async (clickData, tab) => {
   // console.debug('message.action', message.action, sender);

   try {
      const { menuItemId, selectionText, srcUrl, linkUrl } = clickData;
      const [command, tabId] = menuItemId.split('::');

      // const dataForSearch = linkUrl || srcUrl || (selectionText ? encodeURIComponent(selectionText.trim()) : '');
      const dataForSearch = selectionText || srcUrl || linkUrl;

      if (!dataForSearch && menuItemId !== 'open-settings') return;

      switch (command) {
         case 'open-settings':
            browser.runtime.openOptionsPage();
            break;

         case 'open-all':
            const currentSettings = await Storage.get();

            const tabIdx = Number(tabId);
            if (Number.isFinite(tabIdx) && tabIdx >= 0 && tabIdx < currentSettings.length) {
               openAllTabs(tabId, currentSettings, dataForSearch);
            } else {
               console.error(`Invalid index '${tabId}' received for 'open-all'`);
            }

            break;

         default:
            openTab(command, dataForSearch);
            break;
      }
   } catch (error) {
      console.error('Error handling context menu click:', error);
   }

   async function openTab(url, textToSearch) {
      const newUrl = url.replace('%s', encodeURIComponent(textToSearch.trim()));
      try {
         await browser.tabs.create({
            url: newUrl,
            // selected: true
         });
      } catch (error) {
         console.error(`Error creating tab with url ${newUrl}:`, error);
      }
   }

   async function openAllTabs(tabId, settingsData, textToSearch) {
      const menuItemGroup = settingsData.filter(menuItem => menuItem.activeTab && menuItem.searchList.length)[tabId];
      if (!menuItemGroup) return;

      const activeItems = menuItemGroup.searchList.filter(item => item?.active);

      for (const item of activeItems) {
         await openTab(item.url, srcUrl, selectionText);
         await sleep(100); // Introduce a small delay to reduce browser peak load when opening multiple tabs
      }

      function sleep(ms) {
         return new Promise(resolve => setTimeout(resolve, ms));
      }
   }
});

export function createMenu(settingsToRender = settingsCache) {
   browser.contextMenus.removeAll(() => {
      if (browser.runtime.lastError) {
         console.error('Error removing context menus:', browser.runtime.lastError);
      }

      const allContexts = new Set(['selection', 'image']);
      settingsToRender.forEach(tab => {
         if (tab.contextType) {
            allContexts.add(tab.contextType);
         }
      });
      const contexts = Array.from(allContexts);

      createMainMenuItem(contexts);

      settingsToRender.forEach((tab, tabIdx) => createTabMenuItems(tab, tabIdx, contexts));

      // Separator
      browser.contextMenus.create({
         id: 'selection',
         type: 'separator',
         contexts,
         parentId: 'main',
      });

      // Settings menu
      browser.contextMenus.create({
         id: 'open-settings',
         title: i18n('context_menu_settings') || 'Settings',
         contexts: ['all'],
         parentId: 'main',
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
         // title,
         contexts: contexts,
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

   function createTabMenuItems(tab, tabIdx, defaultContexts) {
      const tabId = `menu-${tabIdx}`;

      // Straregy 1. read each item contextType
      // const itemContexts = tab.contextType ? [tab.contextType] : defaultContexts;
      // const activeChildren = tab.searchList
      //    .filter(item => item?.active)
      //    .map(item => {
      //       return {
      //          id: item.url,
      //          title: item.name,
      //          contexts: itemContexts,
      //          parentId: tab.noSubmenu ? 'main' : tabId,
      //       };
      //    });
      // if (!activeChildren.length) return;

      // if (tab.openAll) {
      //    createOpenAllMenuItem(tabIdx, itemContexts, tab.tab);
      //    return;
      // }

      // if (!tab.noSubmenu) {
      //    const parentContexts = new Set();
      //    activeChildren.forEach(child => {
      //       child.contexts.forEach(ctx => parentContexts.add(ctx));
      //    });
      //    createSubmenu(tabId, parentContexts, tab.tab);
      // }

      // activeChildren.forEach(childProperties => browser.contextMenus.create(childProperties));

      // Straregy 2. read only tab contextType
      const hasActiveChildren = tab.searchList.some(item => item?.active);
      if (!hasActiveChildren) return;

      const itemContexts = tab.contextType ? [tab.contextType] : defaultContexts;

      if (tab.openAll) {
         createOpenAllMenuItem(tabIdx, itemContexts, tab.tab);
         return;
      }

      if (!tab.noSubmenu) {
         createSubmenu(tabId, itemContexts, tab.tab);
      }

      tab.searchList.forEach(item => {
         if (item?.active) {
            browser.contextMenus.create({
               id: item.url,
               title: item.name,
               contexts: itemContexts,
               parentId: tab.noSubmenu ? 'main' : tabId,
            });
         }
      });

      function createOpenAllMenuItem(tabIdx, contextType, tabTitle = tab.tab) {
         browser.contextMenus.create({
            id: `open-all${menuSeparateSign}${tabIdx}`,
            title: `${tabTitle} ${String.fromCharCode(0x25BA)}`,
            contexts: contextType,
            parentId: 'main',
         });
      }

      function createSubmenu(tabId, contextType, tabTitle = tab.tab) {
         browser.contextMenus.create({
            id: tabId,
            title: tabTitle,
            contexts: contextType,
            parentId: 'main',
         });
      }
   }
}

export async function initializeStorageData() {
   const settings = await Storage.get() || [];
   settingsCache = settings.filter(menuItem => menuItem.activeTab && menuItem.searchList.length);
   createMenu(settingsCache);
}

setupOnInstallListener();
initializeStorageData();
