importScripts(
   '/js/libs/browser-support.js',
   '/js/libs/storage.js',
   '/js/onInstall.js'
);

let settingsCache = [];

const menuSeparateSign = '::';
const i18n = msg => browser.i18n.getMessage(msg);
const manifest = browser.runtime.getManifest();

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
   // console.debug('message.action', message.action, sender);
   // if (!sender.tab) return;

   const { action, options } = message;

   switch (action) {
      case 'new-menu':
         settingsCache = options.filter(menuItem => menuItem.activeTab && menuItem.searchList.length) || [];
         createMenu(options);
         break;
   }
});

browser.contextMenus.onClicked.addListener(async (clickData, tab) => {
   // console.debug('clickData', clickData, tab);
   const { menuItemId, selectionText, srcUrl } = clickData;
   const [command, tabId] = menuItemId.split(menuSeparateSign);

   switch (command) {
      case 'open-settings':
         browser.runtime.openOptionsPage();
         break;

      case 'open-all':
         const currentSettings = await Storage.get(); // fix of the call race
         if (!currentSettings || !Object.keys(currentSettings).length) return;
         openAllTabs(tabId, currentSettings, srcUrl, selectionText);
         break;

      default:
         openTab(command, srcUrl, selectionText);
         break;
   }

   async function openTab(url, srcUrl, selectionText = '') {
      const newUrl = url.replace('%s', srcUrl || encodeURIComponent(selectionText.toString().trim()));
      try {
         await browser.tabs.create({
            url: newUrl,
            // selected: true
         });
      } catch (error) {
         console.error(`Error creating tab with url ${newUrl}:`, error);
         throw error;
      }
   }

   // function openAllTabs(tabId) {
   //    settingsCache.filter(menuItem => menuItem.activeTab && menuItem.searchList.length)[tabId]
   //       .searchList.forEach(item => item?.active && openTab(item.url, srcUrl, selectionText));
   // }

   async function openAllTabs(tabId, settingsData, srcUrl, selectionText = '') {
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

initializeStorageData();

async function initializeStorageData() {
   const settings = await Storage.get();
   settingsCache = settings.filter(menuItem => menuItem.activeTab && menuItem.searchList.length);
   createMenu();
}

function createMenu() {
   browser.contextMenus.removeAll();
   const contexts = ['selection', 'image'];

   createMainMenuItem(contexts);

   settingsCache.forEach((tab, tabIdx) => createTabMenuItems(tab, tabIdx, contexts));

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

   function createTabMenuItems(tab, tabIdx, contexts) {
      const tabId = `menu-${tabIdx}`;
      const contextType = tab.contextType ? [tab.contextType] : contexts;

      if (tab.openAll) {
         createOpenAllMenuItem(tabIdx, contextType);
         return;
      }
      // createSubmenu
      if (!tab.noSubmenu) {
         createSubmenu(tabId, tab.tab, contextType);
      }

      createSearchListItems(tab, tabId, contextType);

      function createOpenAllMenuItem(tabIdx, contextType) {
         browser.contextMenus.create({
            id: `open-all${menuSeparateSign}${tabIdx}`,
            title: `${tab.tab} ${String.fromCharCode(0x25BA)}`,
            contexts: contextType,
            parentId: 'main',
         });
      }

      function createSubmenu(tabId, tabTitle, contextType) {
         browser.contextMenus.create({
            id: tabId,
            title: tabTitle,
            contexts: contextType,
            parentId: 'main',
         });
      }

      function createSearchListItems(tab, tabId, contextType) {
         tab.searchList.forEach(item => {
            if (item?.active) {
               browser.contextMenus.create({
                  id: item.url,
                  title: item.name,
                  // title: `${idx + 1}. ${item.name}`, // added numbering
                  contexts: contextType,
                  parentId: tab.noSubmenu ? 'main' : tabId,
               });
            }
         });
      }
   }
}
