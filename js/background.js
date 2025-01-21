importScripts('/js/libs/browser-support.js', '/js/libs/storage.js', '/js/onInstall.js');

let storageData = [];

const manifest = browser.runtime.getManifest();
// console.debug(`app ${details.reason} ${details.previousVersion} to ` + manifest.version);

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
   // console.debug('message.action', message.action, sender);
   // if (!sender.tab) return;
   switch (message.action) {
      case 'new-menu':
         storageData = message.settings
         createMenu(message.settings);
         break;
   }
});

browser.contextMenus.onClicked.addListener((clickData, tab) => {
   // console.debug('clickData', clickData, tab);
   const { menuItemId, selectionText, srcUrl } = clickData;
   const [command, tabId] = menuItemId.split(':');

   switch (command) {
      case 'open-settings':
         browser.runtime.openOptionsPage();
         break;

      case 'open-all':
         openAllTabs(tabId);
         break;

      default:
         openTab(command, srcUrl, selectionText);
         break;
   }

   function openTab(url, srcUrl, selectionText = '') {
      const newUrl = url.replace('%s', encodeURIComponent(srcUrl || selectionText.toString().trim()));
      browser.tabs.create({ url: newUrl });
   }

   function openAllTabs(tabId) {
      storageData[tabId]?.searchList.forEach(item => item?.active && openTab(item.url, srcUrl, selectionText));
   }
});

initializeStorageData();

function initializeStorageData() {
   Storage.getParams(settings => {
      storageData = settings;
      if (settings && Object.keys(settings).length) {
         createMenu(settings);
      }
   }, storageMethod);
}

function createMenu(menuData = []) {
   browser.contextMenus.removeAll();
   const contexts = ['selection', 'image'];

   createMainMenuItem(contexts);

   menuData
      .filter(menuItem => menuItem.activeTab && menuItem.searchList.length)
      .forEach((tab, tabIdx) => createTabMenuItems(tab, tabIdx, contexts));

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
      title: browser.i18n.getMessage('context_menu_settings') || 'Settings',
      contexts: ['all'],
      parentId: 'main',
   });

   function createMainMenuItem(contexts) {
      browser.contextMenus.create({
         id: 'main',
         title: browser.i18n.getMessage('context_menu_search') || `${manifest.name} "%s"`,
         contexts,
      });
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
            id: `open-all:${tabIdx}`,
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
                  contexts: contextType,
                  parentId: tab.noSubmenu ? 'main' : tabId,
               });
            }
         });
      }
   }
}
