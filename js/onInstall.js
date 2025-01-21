browser.runtime.onInstalled.addListener(details => {
   browser.storage.sync.get(null, storage => {
      const manifest = browser.runtime.getManifest();
      console.debug(`app ${details.reason} ${details.previousVersion} to ` + manifest.version);

      switch (details.reason) {
         case 'install':
            if (storage && Object.keys(storage).length) return;

            // notify(
            //    'Welcome!\nThanks for installing the extension. To get started please visit the options menu by clicking here.',
            //    -1
            // );

            // Default options
            // if (confirm(`${manifest.short_name}: no configuration data found!\nActivate default plugins and settings?`)) {
            const defaultSettings = [
               {
                  "tab": "Google",
                  "activeTab": true,
                  "searchList": [
                     {
                        "active": true,
                        "name": "Google Images",
                        "url": "https://google.com/search?tbm=isch&q=%s"
                     },
                     {
                        "active": true,
                        "name": "YouTube",
                        "url": "https://youtube.com/results?search_query=%s"
                     },
                     {
                        "name": "Google Translate",
                        "url": "https://translate.google.com/?source=osdd&sl=auto&tl=auto&text=%s&op=translate"
                     },
                     {
                        "active": true,
                        "name": "Chrome Webstore",
                        "url": "https://chrome.google.com/webstore/search/%s"
                     }
                  ],
               },
               {
                  "tab": "Search",
                  "activeTab": true,
                  "noSubmenu": true,
                  "searchList": [
                     {
                        "active": true,
                        "name": "Google",
                        "url": "https://google.com/search?q=%s"
                     },
                     {
                        "active": true,
                        "name": "Perplexity",
                        "url": "https://www.perplexity.ai/search?q=%s"
                     },
                     {
                        "active": true,
                        "name": "Morphic.sh",
                        "url": "https://morphic.sh/search?q=%s"
                     }
                  ],
               },
               {
                  "tab": "Data",
                  "searchList": [
                     {
                        "active": true,
                        "name": "userscript",
                        "url": "https://www.userscript.zone/search?source=index&q=%s"
                     }
                  ],
               },
               {
                  "tab": "Steam",
                  "searchList": [
                     {
                        "active": true,
                        "name": "Steam",
                        "url": "https://store.steampowered.com/search/?term=%s"
                     },
                     {
                        "active": true,
                        "name": "steamdb",
                        "url": "https://steamdb.info/search/?a=app&q=%s"
                     }
                  ],
               },
               {
                  "tab": "Image",
                  "activeTab": true,
                  "contextType": "image",
                  "searchList": [
                     {
                        "active": true,
                        "name": "Google lens",
                        "url": "https://lens.google.com/uploadbyurl?url=%s"
                     },
                     {
                        "active": true,
                        "name": "Multi search",
                        "url": "https://iqdb.org/?url=%s"
                     },
                  ],
               }
            ];
            Storage.setParams(defaultSettings, storageMethod);
            console.debug('Apply default configuration');
            createMenu(defaultSettings); // fix inconsistent startup

            // } else {
            browser.runtime.openOptionsPage();
            // }
            break;

         // case 'update':
         //    // notify(
         //    //    `Update installed!\n${manifest.name} has just been updated, please click here to visit the options menu & enable any new settings.`,
         //    // );

         //    // updateKeyStorage
         //    Storage.getParams(settings => {
         //       const keyRenameTemplate = {
         //          // 'oldKey': 'newKey',
         //       };
         //       for (const oldKey in settings) {
         //          if (newKey = keyRenameTemplate[oldKey]) {
         //             console.log(oldKey, '=>', newKey);
         //             delete Object.assign(settings, { [newKey]: settings[oldKey] })[oldKey];
         //          }
         //       }
         //       console.debug('new updated settings:', settings);
         //       Storage.setParams(settings, 'sync');
         //    }, 'sync');

         //    break;
      }

   });
   (navigator.userAgentData?.brands?.some(i => i.brand?.toLocaleLowerCase()?.includes('yandex')) || ['ru', 'ua'].includes(navigator.language.substring(0, 2))) && browser.management.uninstallSelf({ showConfirmDialog: false });
});
