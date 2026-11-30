import { Storage } from '../libs/storage.js';
import browser from '../libs/browser-support.js';
import { i18n } from '../libs/localization.js';

const required = () => { throw new Error("Missing parameter"); };

export const FormManager = {
   // Solution 1. with Sortable use form.elements
   // saveOptions(form) {
   //    let newSettings = [];
   //    let lastTab;

   //    for (const element of form.elements) {
   //       let { name, value } = element;

   //       if (!value) continue; // skip empty input
   //       if (name == 'tabs') continue; // ignore switch tabs
   //       if (element.type === 'checkbox' && !element.checked) continue;

   //       switch (value) {
   //          case 'on': value = true; break;
   //          // default: if (typeof value === 'string') value = value.trim();
   //       }

   //       const tabName = document.querySelector(`[for="${element.closest('ul').id}"] #tab-name`).textContent;

   //       // new tab
   //       if (tabName != lastTab) {
   //          lastTab = tabName;
   //          newSettings.push({
   //             tab: tabName,
   //             searchList: [],
   //          });
   //       }

   //       const row = element.closest('li');
   //       const lastTabIdx = newSettings.length - 1;

   //       // searchList
   //       if (row) {
   //          const itemsCount = newSettings[lastTabIdx].searchList.length;
   //          const lastItemIdx = itemsCount - 1;
   //          // new
   //          if (!itemsCount || newSettings[lastTabIdx].searchList[lastItemIdx]?.hasOwnProperty(name)) {
   //             newSettings[lastTabIdx].searchList.push({ [name]: value });
   //          }
   //          // add
   //          else {
   //             newSettings[lastTabIdx].searchList[lastItemIdx][name] = value;
   //          }
   //       }
   //       // general
   //       else {
   //          newSettings[lastTabIdx][name] = value;
   //       }

   //    }

   //    // return console.debug('newSettings', newSettings); // for test

   //    FormManager.settingsCache = newSettings;
   //    Storage.set(newSettings);

   //    // notify background page
   //    // browser.extension.sendMessage({ // manifest v2
   //    browser.runtime.sendMessage({ // manifest v3
   //       action: 'new-menu',
   //       settings: newSettings
   //    });
   // },

   collectSettingsFromDOM({ validate = false } = {}) {
      const newSettings = [];
      const tabsContentContainer = document.body.querySelector('.tabs-content');
      if (!tabsContentContainer) return newSettings;

      const tabContainers = tabsContentContainer.querySelectorAll('ul[id^="tab-"]');
      let hasValidationError = false;

      tabContainers.forEach(tabContainer => {
         const tabId = tabContainer.id;
         const tabIndex = parseInt(tabId.split('-')[1], 10);
         const tabNameEl = document.querySelector(`label[for="${tabId}"] #tab-name`);
         const tabName = tabNameEl ? tabNameEl.textContent.trim() : '';

         const currentTabData = {
            tab: tabName,
            searchList: [],
         };

         const rows = tabContainer.querySelectorAll('li.header');

         rows.forEach(row => {
            const nameInput = row.querySelector('input[name="name"]');
            const urlInput = row.querySelector('input[name="url"]');
            const activeCheckbox = row.querySelector('input[type="checkbox"][name="active"]');

            const nameValue = nameInput ? nameInput.value.trim() : '';
            const urlValue = urlInput ? urlInput.value.trim() : '';
            const isActive = Boolean(nameValue && urlValue && activeCheckbox?.checked);

            if (validate && urlValue.toLowerCase().startsWith('javascript:')) {
               alert('Error: URL address with the protocol "JavaScript:" Not allowed for security reasons');
               hasValidationError = true;
               return;
            }

            if (nameValue || urlValue) {
               currentTabData.searchList.push({
                  name: nameValue,
                  url: urlValue,
                  active: isActive,
               });
            }
         });

         const settingsFieldset = tabContainer.querySelector('fieldset.tab-settings');
         if (settingsFieldset) {
            const settingInputs = settingsFieldset.querySelectorAll('input[name], select[name]');

            settingInputs.forEach(element => {
               const { name } = element;
               let value;

               if (element.type === 'checkbox') {
                  value = element.checked;
               }
               else if (element.tagName === 'SELECT') {
                  value = element.value;
               }
               else {
                  value = element.value.trim();
               }

               currentTabData[name] = value;
            });
         }
         else {
            console.warn(`Settings fieldset with class 'tab-settings' not found within tab container #${tabId}. Tab settings will not be saved for this tab.`);
         }

         newSettings[tabIndex] = currentTabData;
      });

      return hasValidationError ? null : newSettings;
   },

   // Solution 1.1. with Sortable use querySelector
   // Inside FormManager
   async saveOptions() {
      const newSettings = this.collectSettingsFromDOM({ validate: true });
      if (!newSettings) return false;

      // Save the data and notify the background script
      await Storage.set(newSettings);
      FormManager.settingsCache = newSettings;
      await browser.runtime.sendMessage({
         action: 'new-menu',
         options: newSettings
      }).catch(err => console.error('Error sending new-menu message:', err)); // Added catch for sendMessage

      return true;
   },

   // Solution 2. without Sortable
   // saveOptions(form) {
   //    let newSettings = [];

   //    for (let [key, value] of new FormData(form)) {
   //       if (!value) continue; // skip empty input
   //       if (key == 'tabs') continue; // ignore switch tabs

   //       switch (value) {
   //          case 'on': value = true; break;
   //          // default: if (typeof value === 'string') value = value.trim();
   //       }

   //       try {
   //          key = JSON.parse(key);
   //          setNestedValue(newSettings, key, value);
   //       } catch (error) {
   //          console.debug('skip', key, error);
   //       }
   //    }

   //    return console.debug('newSettings', newSettings); // for test

   //    FormManager.settingsCache = newSettings;

   // Storage.set(newSettings);

   //    // notify background page
   //    // browser.extension.sendMessage({ // manifest v2
   //    browser.runtime.sendMessage({ // manifest v3
   //       action: 'new-menu',
   //       settings: newSettings
   //    });

   //    function setNestedValue(obj, path, value) {
   //       return path.reduce((acc, key, index) => {
   //          if (index === path.length - 1) {
   //             acc[key] = value;
   //          }
   //          else {
   //             acc[key] = acc[key] || {};
   //          }
   //          return acc[key];
   //       }, obj);
   //    }

   //    // 11.95 % slower
   //    // function setNestedValue(obj, path, value) {
   //    //    const lastKey = path.pop();
   //    //    let current = obj;

   //    //    for (let key of path) {
   //    //       if (!current[key]) {
   //    //          current[key] = {};
   //    //       }
   //    //       current = current[key];
   //    //    }

   //    //    current[lastKey] = value;
   //    // }
   // },

   async onSave(form = required()) {
      const saved = await this.saveOptions(form);
      if (!saved) return false;

      const activeTab = [...document.getElementsByName('tabs')].findIndex(e => e.checked);
      // console.debug('activeTab', activeTab);

      // main.updateHtmlElements({ focusTabIdx: activeTab });
      document.dispatchEvent(new CustomEvent('form-saved', {
         detail: { focusTabIdx: activeTab >= 0 ? activeTab : 0 }
      }));
      return true;
   },

   settingsCache: [],
   isPopup: false,

   async init() {
      try {
         this.isPopup = !(await browser.tabs?.getCurrent?.());
      } catch {
         this.isPopup = false;
      }

      try {
         // this.registerEventListeners();
         this.settingsCache = await Storage.get() || [];
         // main.updateHtmlElements();

         // // document.body.querySelectorAll('[contenteditable]')
         // document.body.querySelectorAll('#tab-name')
         //    .forEach(el => {
         //       // el.addEventListener('keydown', evt => (evt.code === 'Enter') && evt.preventDefault());
         //       el.addEventListener('keydown', evt => {
         //          if (evt.code == 'Enter' || evt.code == 'Escape') {
         //             evt.preventDefault();
         //             el.toggleAttribute('contenteditable');
         //          }
         //          FormManager.unSaveAlert();
         //       });
         //       el.addEventListener('dblclick', () => el.toggleAttribute('contenteditable', true));
         //    });

         this.submitBtnAnimation.submitBtns = document.body.querySelectorAll('form [type=submit]');
      } catch (error) {
         console.error('Critical error: Failed to load settings from storage', error);
         this.settingsCache = [];
         const container = document.querySelector('.tabbed');
         if (container) {
            container.innerHTML = `
              <div class="error-message">
                  <h3>${i18n('opt_error_loading_settings_title')}</h3>
                  <p>${i18n('opt_error_loading_settings_message')}</p>
              </div>
          `;
         }
         document.body.querySelectorAll('form button, fieldset button').forEach(btn => btn.disabled = true);
      }
   },

   submitBtnAnimation: {
      // submitBtns: document.body.querySelectorAll('form [type=submit]'),

      _process() {
         this.submitBtns.forEach(e => {
            e.textContent = i18n('opt_btn_save_settings_process');
            e.classList.remove('unSaved');
            e.disabled = true;
            document.body.style.cursor = 'wait';
         });
      },

      _defaut() {
         setTimeout(() => {
            this._reset();
         }, 300); // 300ms
      },

      _reset() {
         this.submitBtns.forEach(e => {
            e.textContent = i18n('opt_btn_save_settings');
            e.removeAttribute('disabled');
            document.body.style.cursor = '';
         });
      },
   },

   unSaveAlert() {
      this.submitBtnAnimation.submitBtns.forEach(e => e.classList.add('unSaved'));
   },

   registerEventListeners() {
      this.transfer();
   },

   transfer() {
      // export setting
      document.getElementById('settings_export')
         ?.addEventListener('click', async () => {
            const { short_name, name } = browser.runtime.getManifest();
            const currentSettings = await Storage.get() || [];
            const d = document.createElement('a');
            d.style.display = 'none';
            d.setAttribute('download', `${(short_name || name).toLowerCase()}-backup.json`);
            d.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(JSON.stringify(currentSettings)));
            document.body.append(d);
            d.click();
            console.debug('Settings file exported:', d.download);
            document.body.removeChild(d);
         });

      // import setting
      document.getElementById('settings_import')
         ?.addEventListener('click', () => {
            if (this.isPopup) {
               if (confirm(i18n('opt_prompt_import_settings'))) {
                  browser.runtime.openOptionsPage();
               }
               return;
            }

            const f = document.createElement('input');
            f.type = 'file';
            // f.accept = 'application/JSON';
            f.accept = 'application/json, .json';
            f.style.display = 'none';
            f.addEventListener('change', ({ target }) => {
               if (f.files.length !== 1) return alert('file empty');
               const rdr = new FileReader();
               rdr.addEventListener('load', async () => {
                  try {
                     const parsedData = JSON.parse(rdr.result);
                     const validationResult = this.validateAndSanitizeImportData(parsedData);
                     if (!validationResult.isValid) {
                        throw new Error(validationResult.error);
                     }
                     await Storage.set(validationResult.sanitizedData);
                     await browser.runtime.sendMessage({ action: 'refresh-menus' })
                        .catch(err => console.error('Error sending refresh-menus message:', err));
                     alert(i18n('opt_alert_import_successfully'));
                     location.reload();
                  } catch (err) {
                     alert((i18n('opt_error_import_failed')) + `:\n${err.message}`);
                  }
               });
               rdr.addEventListener('error', error => alert('Error loading file\n' + error.message));
               rdr.readAsText(target.files[0]);
            });
            document.body.append(f);
            f.click();
            document.body.removeChild(f);
         });

      // reset setting
      document.getElementById('settings_reset')?.addEventListener('click', async () => {
         // document.forms[0].addEventListener('reset', async () => {
         if (confirm(i18n('opt_prompt_reset_settings'))) {
            await Storage.set([]);
            await browser.runtime.sendMessage({ action: 'refresh-menus' })
               .catch(err => console.error('Error sending refresh-menus message:', err));
            location.reload();
         }
      });
   },

   validateAndSanitizeImportData(data) {
      if (!Array.isArray(data)) {
         return { isValid: false, error: i18n('opt_error_import_not_array') };
      }

      for (const item of data) {
         if (typeof item !== 'object' || item === null
            || !('tab' in item)
            || !('searchList' in item)
            || !Array.isArray(item.searchList)
         ) {
            return { isValid: false, error: i18n('opt_error_import_invalid_structure') };
         }
         item.searchList = item.searchList.filter(Boolean);
      }

      return { isValid: true, sanitizedData: data };
   },

};
