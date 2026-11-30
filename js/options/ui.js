import { i18n } from '../libs/localization.js';

const required = () => { throw new Error("Missing parameter"); };

export const createElements = {
   tabs: {

      renderHeader(settingsCache, focusTabIdx = 0) {
         const tabsContainer = document.body.querySelector('.tabbed');

         const tabs = settingsCache.map((tab, tabIdx) => {
            return this.createTab({
               tabId: tabIdx,
               name: tab.tab,
               active: tab.activeTab,
               focused: focusTabIdx === tabIdx,
            })
         });

         const newTab = this.createTab({
            tabId: settingsCache.length,
            name: '+',
            isAddNew: true,
            tooltip: i18n('opt_row_newtab_tooltip'),
         });

         tabsContainer.prepend(...tabs, newTab);
      },

      createTab({ tabId = 0, name = '{tab name}', active, focused, isAddNew = false, tooltip }) {
         const fragment = document.createDocumentFragment();

         const radio = document.createElement('input');
         radio.type = 'radio';
         radio.name = 'tabs';
         radio.id = `tab-${tabId}`;
         radio.checked = focused;

         if (isAddNew) {
            radio.dataset.action = 'add-new-tab';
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
         if (!isAddNew) {
            tabNameEl.id = 'tab-name';
            tabNameEl.dataset.tabId = tabId;
            tabNameEl.setAttribute('contenteditable', true);
            tabNameEl.title = i18n('opt_tab_rename_tooltip');
         }
         label.append(tabNameEl);
         // const tabNameEl = document.createElement('input');
         // tabNameEl.type = 'text';
         // tabNameEl.name = 'tabs';
         // tabNameEl.value = name;
         // label.append(tabNameEl);

         if (!isAddNew) {
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'tab-close-btn';
            close.textContent = '✕';
            close.dataset.tabId = tabId;
            close.setAttribute('tooltip', i18n('opt_tab_remove_tooltip'));
            close.setAttribute('flow', 'right');
            // close.title = i18n('opt_tab_remove_tooltip');

            label.append(close);
         }

         fragment.append(radio, label);

         return fragment;
      },
   },

   tabContents: {
      init(settingsCache, focusTabIdx = 0) {
         const container = document.body.querySelector('.tabs-content');

         settingsCache.forEach((tab, tabIdx) => {
            const tabContainer = this.tabContainer({ tabId: tabIdx, tab: tab });
            if (tabIdx === focusTabIdx) {
               tabContainer.classList.add('active-tab');
            }

            const rowsData = Array.isArray(tab.searchList) ? [...tab.searchList] : [];
            // add empty
            if (!rowsData.length || rowsData[rowsData.length - 1]?.name || rowsData[rowsData.length - 1]?.url) {
               rowsData.push({}, {});
            }

            const rows = rowsData
               .map((row, rowIdx) => {
                  return this.row({
                     // tabId: tabIdx,
                     // rowId: rowIdx,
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
         nameInput.required = Boolean(url?.trim());

         const urlInput = createRowInput({
            type: 'url',
            name: 'url', // Solution 1
            // name: JSON.stringify([...patchName, 'url']); // Solution 2,
            value: url,
            placeholder: i18n('opt_row_url'),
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
            btn.type = 'button';
            btn.className = 'remove-btn';
            btn.textContent = i18n('opt_row_remove');
            btn.setAttribute('tooltip', i18n('opt_row_remove_tooltip'));
            btn.setAttribute('flow', 'left');

            return btn;
         }
      },

      tabSettings({ tabId, tab }) {
         const container = document.createElement('fieldset');
         container.className = 'tab-settings';

         const legend = document.createElement('legend');
         legend.textContent = i18n('opt_tab_settings');
         container.append(legend);

         const tabActive = createOption({
            text: i18n('opt_tab_settings_state'), tabId: tabId, name: 'activeTab', checked: tab.activeTab,
            on_change_callback: function () {
               document.body.querySelector(`label[for="tab-${tabId}"]`)
                  .classList.toggle('active');
            },
         });

         // const noSubmenu = createOption({ text: i18n('opt_tab_settings_no_submenu'), tabId: tabId, name: 'noSubmenu', checked: tab.noSubmenu });
         // const openAll = createOption({ text: i18n('opt_tab_settings_open_all'), tabId: tabId, name: 'openAll', checked: tab.openAll });
         const dropdownMenu = createList({
            tabId,
            text: i18n('opt_tab_settings_submenu'),
            name: 'menuType',
            activeValue: tab.menuType
               || (tab.openAll && 'openAll') || (tab.noSubmenu && 'noSubmenu'), // for legacy support
            options: [
               { value: '', text: i18n('opt_tab_settings_use_submenu') },
               { value: 'noSubmenu', text: i18n('opt_tab_settings_no_submenu') },
               { value: 'openAll', text: i18n('opt_tab_settings_open_all') },
            ],
         });

         const dropdownContext = createList({
            tabId,
            text: i18n('opt_tab_settings_type'),
            name: 'contextType',
            activeValue: tab.contextType,
            options: [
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
            ],
         });

         // container.append(tabActive, noSubmenu, openAll, dropdownContext);
         container.append(tabActive, dropdownMenu, dropdownContext);

         return container;

         function createOption({
            text = required(), tabId = required(), name = required(),
            type = 'checkbox', checked, on_change_callback,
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

         function createList({ tabId = required(), text = required(), name = required(), options, activeValue }) {
            const fragment = document.createDocumentFragment();
            const id = `${name}-${tabId}`;

            const label = document.createElement('label');
            label.textContent = text;
            label.htmlFor = id;

            const selectEl = document.createElement('select');
            // selectEl.multiple = null;
            // selectEl.setAttribute('multiple', true);
            selectEl.name = name;
            selectEl.id = id;

            options.forEach(optionData => {
               const option = document.createElement('option');
               option.value = optionData.value;
               option.textContent = optionData.text;
               selectEl.append(option);
            });

            setSelectOption(selectEl, activeValue)

            fragment.append(label, selectEl);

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
