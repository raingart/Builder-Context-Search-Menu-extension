const createElements = {
   tabs: {

      renderHeader(focusTabIdx = 0) {
         const tabsContainer = document.body.querySelector('.tabbed');

         const tabs = FormManager.settingsCache.map((tab, tabIdx) => {
            return this.createTab({
               tabId: tabIdx,
               name: tab.tab,
               active: tab.activeTab,
               focused: focusTabIdx === tabIdx,
            })
         });

         let newTab = '';

         // see tab limit (/css/libs/tabs.css:49)
         if (FormManager.settingsCache.length < 9) {
            newTab = this.createTab({
               tabId: FormManager.settingsCache.length,
               name: '+',
               onclickCallback: this.addNewTab,
               tooltip: i18n('opt_row_newtab_tooltip'),
            });
         }

         tabsContainer.prepend(...tabs, newTab);
      },

      createTab({ tabId = 0, name = '{tab name}', active, focused, onclickCallback, tooltip }) {
         const fragment = document.createDocumentFragment();

         const radio = document.createElement('input');
         radio.type = 'radio';
         radio.name = 'tabs';
         radio.id = `tab-${tabId}`;
         radio.checked = focused;

         if (onclickCallback && typeof onclickCallback === 'function') {
            radio.addEventListener('click', onclickCallback);
         }

         const label = document.createElement('label');
         label.htmlFor = `tab-${tabId}`;
         // label.textContent = name;
         if (active) label.classList.add('active');
         if (tooltip) {
            label.setAttribute('tooltip', tooltip);
            label.setAttribute('flow', 'right');
         }

         const tabNameEl = document.createElement('span');
         tabNameEl.textContent = name;
         if (!onclickCallback) {
            tabNameEl.id = 'tab-name';
            tabNameEl.setAttribute('contenteditable', true);
            tabNameEl.title = i18n('opt_tab_rename_tooltip');
         }
         label.append(tabNameEl);
         // const tabNameEl = document.createElement('input');
         // tabNameEl.type = 'text';
         // tabNameEl.name = 'tabs';
         // tabNameEl.value = name;
         // label.append(tabNameEl);

         if (!onclickCallback) {
            const close = document.createElement('button');
            close.className = 'tab-close-btn';
            close.textContent = '✕';
            close.setAttribute('tooltip', i18n('opt_tab_remove_tooltip'));
            close.setAttribute('flow', 'right');
            // close.title = i18n('opt_tab_remove_tooltip');
            close.addEventListener('click', async evt => {
               evt.preventDefault();
               if (confirm(i18n('opt_tab_remove_confirm'))) {
                  FormManager.settingsCache.splice(tabId, 1);
                  // await Storage.set(newSettings);
                  main.updateHtmlElements({ unsave: true });
               }
            });

            label.append(close);
         }

         fragment.append(radio, label);

         return fragment;
      },

      addNewTab() {
         FormManager.settingsCache.push({
            tab: `Tab #${FormManager.settingsCache.length}`,
            searchList: [],
            // activeTab: false,
         });

         main.updateHtmlElements({ unsave: true, focusTabIdx: FormManager.settingsCache.length - 1 });
      },

   },

   tabContents: {
      init() {
         const container = document.body.querySelector('.tabs-content');

         FormManager.settingsCache.forEach((tab, tabIdx) => {
            const tabContainer = this.tabContainer({ tabId: tabIdx, tab: tab });

            // add empty
            if (!tab.searchList.length || tab.searchList[tab.searchList.length - 1]?.name) {
               tab.searchList.push(...Array(2).fill({
                  // name: '',
                  // url: '',
                  // active: false,
               }));
            }

            const rows = tab.searchList
               .filter(i => i)
               .map((row, rowIdx) => {
                  return this.row({
                     tabId: tabIdx,
                     rowId: rowIdx,
                     name: row.name,
                     url: row.url,
                     active: row.active,
                  })
               });

            tabContainer.prepend(...rows);
            container.append(tabContainer);
         });
      },

      tabContainer({ tabId = required(), tab = required() }) {
         const container = document.createElement('ul');
         // const container = document.createElement('div');
         const className = 'tab';
         container.id = `${className}-${tabId}`;

         container.append(this.tabSettings({ tabId, tab }));

         return container;
      },

      // row({ tabId = required(), rowId = required(), name, url, active }) { // Solution 2
      row({ name, url, active }) {
         const container = document.createElement('li');
         // const container = document.createElement('div');
         container.className = 'header';
         // if (active) container.classList.add('active');

         // const patchName = [tabId, 'searchList', rowId]; // Solution 2

         const nameInput = createRowInput({
            type: 'text',
            name: 'name',// Solution 1
            // name: JSON.stringify([...patchName, 'name']); // Solution 2,
            value: name,
            placeholder: i18n('opt_row_desc'),
            className: 'desc',
            // readonly: !onclickCallback
         });

         const urlInput = createRowInput({
            type: 'url',
            name: 'url', // Solution 1
            // name: JSON.stringify([...patchName, 'url']); // Solution 2,
            value: url,
            placeholder: i18n('opt_tab_url'),
            className: 'url',
         });

         // const rowCheckbox = createRowCheckbox(patchName); // Solution 2
         const rowCheckbox = createRowCheckbox();

         const removeBtn = createRowRemoveBtn(container);

         container.append(nameInput, urlInput, rowCheckbox, removeBtn);

         return container;

         function createRowInput({ type = required(), name, value, placeholder, className, disabled }) {
            const input = document.createElement('input');
            input.type = type;
            input.name = name;
            if (value) input.value = value;
            if (placeholder) input.placeholder = placeholder;
            if (className) input.className = className;
            // if (disabled) input.setAttribute('disabled', true);
            return input;
         }

         // function createRowCheckbox(patch_array) { // Solution 2
         function createRowCheckbox() {
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = active;
            checkbox.name = 'active'; // Solution 1
            // checkbox.name = JSON.stringify([...patch_array, 'active']); // Solution 2
            // checkbox.setAttribute('tooltip', i18n('opt_row_enable_tooltip')); // not compatible with checkbox-css style
            // checkbox.addEventListener('change', () => {
            //    urlInput.disabled = nameInput.disabled = !checkbox.checked;
            // });

            return checkbox;
         }

         function createRowRemoveBtn(container = required()) {
            const btn = document.createElement('button');
            // btn.className = '';
            btn.textContent = i18n('opt_row_remove');
            btn.setAttribute('tooltip', i18n('opt_row_remove_tooltip'));
            btn.setAttribute('flow', 'left');
            btn.addEventListener('click', evt => {
               evt.preventDefault();
               container.remove();
               FormManager.unSaveAlert();
            });

            return btn;
         }
      },

      tabSettings({ tabId, tab }) {
         const container = document.createElement('fieldset');
         container.className = 'tab-settings';

         const legend = document.createElement('legend');
         legend.textContent = i18n('opt_tab_settings');
         container.appendChild(legend);

         const tabActive = createOption({ text: i18n('opt_tab_settings_state'), tabId: tabId, name: 'activeTab', checked: tab.activeTab });
         const noSubmenu = createOption({ text: i18n('opt_tab_settings_no_submenu'), tabId: tabId, name: 'noSubmenu', checked: tab.noSubmenu });
         const openAll = createOption({
            text: i18n('opt_tab_settings_open_all'), tabId: tabId, name: 'openAll', checked: tab.openAll,
            on_change_callback: function () {
               document.body.querySelector(`label[for="tab-${tabId}"]`)
                  .classList.toggle('active');
            },
         });
         const dropdown = createList({ tabId, text: i18n('opt_tab_settings_type'), name: 'contextType', contextTypeValue: tab.contextType });

         container.append(tabActive, noSubmenu, openAll, dropdown);

         return container;

         function createOption({
            text = required(), tabId = required(), name = required(),
            type = 'checkbox', checked, on_change_callback
         }) {
            const fragment = document.createDocumentFragment();
            // const fragment = document.createElement('div');
            const id = `${name}-${tabId}`;

            const label = document.createElement('label');
            label.textContent = text;
            label.htmlFor = id;

            const tabCheckbox = document.createElement('input');
            tabCheckbox.type = type;
            tabCheckbox.id = id;
            if (type == 'checkbox' || type == 'radio') tabCheckbox.checked = Boolean(checked);
            // checkbox.name = JSON.stringify([tabId, name]);
            tabCheckbox.name = name;

            if (on_change_callback && typeof on_change_callback === 'function') {
               tabCheckbox.addEventListener('change', on_change_callback);
            }

            fragment.append(label, tabCheckbox);

            return fragment;
         }

         function createList({ tabId = required(), text = required(), name = required(), contextTypeValue }) {
            const fragment = document.createDocumentFragment();
            const id = `${name}-${tabId}`;

            const label = document.createElement('label');
            label.textContent = text;
            label.htmlFor = id;

            const select = document.createElement('select');
            // select.multiple = null;
            // select.setAttribute('multiple', true);
            select.name = name;
            select.id = id;

            const options = [
               // // { value: 'selection', text: 'Selection' },
               { value: 'selection', text: 'Text' },
               { value: 'link', text: 'Link' },
               { value: 'image', text: 'Image' },
               { value: 'audio', text: 'Audio' },
               { value: 'video', text: 'Video' },
               { value: 'page', text: 'Page' },
               { value: 'all', text: 'All' },
               // { value: 'editable', text: 'Editable' },
               // { value: 'action', text: 'action' },
               // { value: 'browser_action', text: 'browser_action' },
               // { value: 'frame', text: 'frame' },
               // { value: 'launcher', text: 'launcher' },
               // { value: 'page_action', text: 'page_action' },
            ];

            options.forEach(optionData => {
               const option = document.createElement('option');
               option.value = optionData.value;
               option.textContent = optionData.text;
               select.appendChild(option);
            });

            setSelectOption(select, contextTypeValue)

            fragment.append(label, select);

            return fragment;

            function setSelectOption(select_el = required(), val) {
               for (const option of select_el.children) {
                  if (option.value === String(val)) {
                     option.selected = true;
                     break;
                  }
               }
            }
         }
      },
   }
};

const FormManager = {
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

   // Solution 1.1. with Sortable use querySelector
   // Inside FormManager
   saveOptions() {
      const newSettings = [];
      const tabsContentContainer = document.body.querySelector('.tabs-content');

      // 1. Find all tab content containers (e.g., <ul> elements with id starting "tab-")
      const tabContainers = tabsContentContainer.querySelectorAll('ul[id^="tab-"]');

      tabContainers.forEach(tabContainer => {
         const tabId = tabContainer.id; // e.g., "tab-0", "tab-1"
         const tabIndex = parseInt(tabId.split('-')[1], 10); // Extract index

         // 2. Find the tab name from the associated <label>'s #tab-name element
         // Adapt if label[for='...'] doesn't point correctly or #tab-name is different.
         const tabName = document.querySelector(`label[for="${tabId}"] #tab-name`).textContent.trim();

         const currentTabData = {
            tab: tabName,
            searchList: [],
         };

         // 3. Find all search rows (e.g., <li class='header'>) within the current tab container
         const rows = tabContainer.querySelectorAll('li.header');

         rows.forEach(row => {
            // 4. For each row, find the inputs by specific class/name
            const nameInput = row.querySelector('input[name="name"]');
            const urlInput = row.querySelector('input[name="url"]');
            const activeCheckbox = row.querySelector('input[type="checkbox"][name="active"]');

            const nameValue = nameInput ? nameInput.value.trim() : '';
            const urlValue = urlInput ? urlInput.value.trim() : '';
            const isActive = activeCheckbox ? activeCheckbox.checked : false;

            // Add the row only if name or URL has value (skips completely empty template rows)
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

      // return console.debug('newSettings', newSettings); // for test

      // Save the data and notify the background script
      FormManager.settingsCache = newSettings;
      Storage.set(newSettings);
      browser.runtime.sendMessage({
         action: 'new-menu',
         options: newSettings
      }).catch(err => console.error('Error sending new-menu message:', err)); // Added catch for sendMessage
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

   onSave(form = required()) {
      this.saveOptions(form);

      const activeTab = [...document.getElementsByName('tabs')].findIndex(e => e.checked);
      // console.debug('activeTab', activeTab);
      main.updateHtmlElements({ focusTabIdx: activeTab });
   },

   settingsCache: [],

   async init() {
      this.registerEventListeners();
      this.settingsCache = await Storage.get() || [];
      main.updateHtmlElements();

      // document.body.querySelectorAll('[contenteditable]')
      document.body.querySelectorAll('#tab-name')
         .forEach(el => {
            // el.addEventListener('keydown', evt => (evt.code === 'Enter') && evt.preventDefault());
            el.addEventListener('keydown', evt => {
               if (evt.code == 'Enter' || evt.code == 'Escape') {
                  evt.preventDefault();
                  el.toggleAttribute('contenteditable');
               }
               FormManager.unSaveAlert();
            });
            el.addEventListener('dblclick', () => el.toggleAttribute('contenteditable', true));
         });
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
            this.submitBtns.forEach(e => {
               e.textContent = i18n('opt_btn_save_settings');
               e.removeAttribute('disabled');
               document.body.style.cursor = '';
            });
         }, 300); // 300ms
      },
   },

   unSaveAlert() {
      this.submitBtnAnimation.submitBtns.forEach(e => e.classList.add('unSaved'));
   },

   registerEventListeners() {
      this.transfer();

      this.submitBtnAnimation.submitBtns = document.body.querySelectorAll('form [type=submit]');

      let isSubmitting = false;
      // form submit
      document.addEventListener('submit', evt => {
         evt.preventDefault();
         // btnSubmit update
         this.submitBtnAnimation._process();
         // this.saveOptions(evt.target);
         this.onSave(evt.target); // for run updateHtmlElements
         this.submitBtnAnimation._defaut();
      }, { capture: true });

      // hotkey ctrl+s
      document.addEventListener('keydown', evt => {
         if (isSubmitting) return; // Prevent new submissions when use keydown

         if (evt.ctrlKey && evt.code == 'KeyS') {
            isSubmitting = true;
            // Prevent the Save dialog to open
            evt.preventDefault();
            // send form
            document.querySelector('form')
               .dispatchEvent(new Event('submit'));
            // .submit(); // reload page
         }
      });
      document.addEventListener('keyup', evt => {
         if (evt.ctrlKey && evt.code == 'KeyS') isSubmitting = false;
      });

      // form unsave
      document.addEventListener('change', ({ target }) => {
         // console.debug('change', target, 'name:', target.name);
         if (!target.name || target.name == 'tabs') return; // fix/ignore switch tabs
         this.unSaveAlert();
         if (target.tagName.toLowerCase() != 'select') target.value = target.value.trim(); // trim all input
      });
   },

   transfer() {
      // export setting
      document.getElementById('settings_export')
         ?.addEventListener('click', async () => {
            const { short_name, name } = browser.runtime.getManifest();
            const currentSettings = await Storage.get();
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
            browser.runtime.openOptionsPage();
            const f = document.createElement('input');
            f.type = 'file';
            f.accept = 'application/JSON';
            f.style.display = 'none';
            f.addEventListener('change', ({ target }) => {
               if (f.files.length !== 1) return alert('file empty');
               const rdr = new FileReader();
               rdr.addEventListener('load', async () => {
                  try {
                     const parsedData = JSON.parse(rdr.result);
                     await Storage.set(parsedData);
                     alert(i18n('opt_alert_import_successfully'));
                     location.reload();
                  } catch (err) {
                     alert('Error parsing settings\n' + err.name + ": " + err.message);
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
            location.reload();
         }
      });
   },

};

const main = {
   init() {
      window.addEventListener('load', () => {
         FormManager.init();
      });
   },

   updateHtmlElements({ unsave, focusTabIdx } = {}) {
      clearHtmlData();

      createElements.tabs.renderHeader(focusTabIdx);
      createElements.tabContents.init();

      if (unsave) FormManager.unSaveAlert();

      main.Sortable();

      function clearHtmlData() {
         // tabs
         document.body.querySelectorAll('.tabbed > [id^="tab-"], .tabbed > [for^="tab-"]')
            .forEach(tab => tab.remove());

         // tabsContent
         document.body.querySelector('.tabs-content').textContent = '';
      }
   },

   Sortable() {
      document.querySelectorAll('.tabbed > label:not(:last-of-type)')
         .forEach((label, idx) => {
            label.addEventListener('dragenter', handleTabHover.bind(null, idx));
            label.removeEventListener('dragleave', handleTabHover.bind(null, idx));
         });

      // function handleTabHover({ target }) {
      // const activeTab = document.getElementById(target.getAttribute('for'));
      function handleTabHover(idx) {
         const activeTab = document.getElementById(`tab-${idx}`);
         if (activeTab) activeTab.checked = true;
      }

      document.body.querySelectorAll('.tabs-content > ul')
         .forEach((list, idx) => {
            Sortable.create(list, {
               handle: '.header',
               // handle: '.header::before', // doesn't work
               filter: 'input, button',
               preventOnFilter: false,
               group: 'shared',
               animation: 150,
               direction: 'horizontal',
               dragoverBubble: false,
               // ghostClass: "sortable-ghost",
               // dragClass: "sortable-dragging"

               // onEnd(evt) {
               //    // var itemEl = evt.item;  // dragged HTMLElement
               //    // evt.to;    // target list
               //    // evt.from;  // previous list
               //    // evt.oldIndex;  // element's old index within old parent
               //    // evt.newIndex;  // element's new index within new parent
               //    // evt.oldDraggableIndex; // element's old index within old parent, only counting draggable elements
               //    // evt.newDraggableIndex; // element's new index within new parent, only counting draggable elements
               //    // evt.clone // the clone element
               //    // evt.pullMode;  // when item is in another sortable: `"clone"` if cloning, `true` if moving
               // },
            });
         });
   }
};

main.init();
