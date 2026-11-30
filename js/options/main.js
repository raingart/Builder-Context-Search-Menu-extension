import { FormManager } from './form.js';
import { createElements } from './ui.js';
import { initializeSortable } from './sortable.js';
import { i18n } from '../libs/localization.js';

const mainController = {
   async init() {
      window.addEventListener('DOMContentLoaded', async () => {
         await FormManager.init();
         this.updateHtmlElements();
         this.setupDelegatedEventListeners();
      });
   },

   setupDelegatedEventListeners() {
      FormManager.registerEventListeners();

      const form = document.querySelector('form');
      const tabsContainer = document.querySelector('.tabbed');
      const tabsContent = document.querySelector('.tabs-content');

      let isSubmitting = false;
      // form submit
      form.addEventListener('invalid', ({ target }) => {
         if (tabsContent.querySelector('ul.active-tab :invalid')) return;

         const tabPanel = target.closest('.tabs-content > ul');
         if (!tabPanel) return;

         const tabIdx = parseInt(tabPanel.id.replace('tab-', ''), 10);
         const tabRadio = document.getElementById(`tab-${tabIdx}`);
         if (tabRadio && !tabRadio.checked) {
            tabRadio.checked = true;
            tabRadio.dispatchEvent(new Event('change', { bubbles: true }));
         }
      }, { capture: true });

      form.addEventListener('submit', async evt => {
         evt.preventDefault();
         // btnSubmit update
         FormManager.submitBtnAnimation._process();
         try {
            const saved = await FormManager.onSave(evt.target); // for run updateHtmlElements
            if (!saved) {
               FormManager.submitBtnAnimation._reset();
               return;
            }
            FormManager.submitBtnAnimation._defaut();
         } catch (error) {
            console.error('Failed to save settings:', error);
            alert(`${i18n('opt_error_saving_settings') || 'Failed to save settings'}:\n${error?.message || error}`);
            FormManager.submitBtnAnimation._reset();
            FormManager.unSaveAlert();
         }
      });

      // hotkey ctrl+s
      document.addEventListener('keydown', evt => {
         if (isSubmitting) return;
         if (evt.ctrlKey && evt.code === 'KeyS') {
            isSubmitting = true;
            // Prevent the Save dialog to open
            evt.preventDefault();
            // send form
            form.requestSubmit();
         }
      });
      document.addEventListener('keyup', evt => {
         if (evt.code === 'KeyS' || evt.key === 'Control') isSubmitting = false;
      });
      window.addEventListener('blur', () => {
         isSubmitting = false;
      });

      tabsContainer.addEventListener('change', evt => {
         const tabRadio = evt.target.closest('input[name="tabs"]:not([data-action="add-new-tab"])');
         if (!tabRadio) return;

         const tabIdx = parseInt(tabRadio.id.replace('tab-', ''), 10);
         tabsContent.querySelectorAll(':scope > ul').forEach((panel, idx) => {
            panel.classList.toggle('active-tab', idx === tabIdx);
         });
      });

      tabsContainer.addEventListener('click', evt => {
         // add tab
         const addNewTabRadio = evt.target.closest('input[data-action="add-new-tab"]');
         if (addNewTabRadio) {
            FormManager.settingsCache = FormManager.collectSettingsFromDOM();
            FormManager.settingsCache.push({
               tab: `Tab #${FormManager.settingsCache.length}`,
               searchList: [],
            });
            this.updateHtmlElements({ unsave: true, focusTabIdx: FormManager.settingsCache.length - 1 });
            return;
         }
         // tab close
         const closeTabBtn = evt.target.closest('.tab-close-btn');
         if (closeTabBtn) {
            evt.preventDefault();
            const tabId = parseInt(closeTabBtn.dataset.tabId, 10);
            if (confirm(i18n('opt_tab_remove_confirm'))) {
               const activeTabIdx = [...document.getElementsByName('tabs')].findIndex(e => e.checked);
               FormManager.settingsCache = FormManager.collectSettingsFromDOM();
               FormManager.settingsCache.splice(tabId, 1);
               const nextFocusIdx = Math.max(0, Math.min(
                  tabId < activeTabIdx ? activeTabIdx - 1 : activeTabIdx,
                  FormManager.settingsCache.length - 1
               ));
               this.updateHtmlElements({ unsave: true, focusTabIdx: nextFocusIdx });
            }
            return;
         }
      });
      // remove row
      tabsContent.addEventListener('click', evt => {
         const removeRowBtn = evt.target.closest('.remove-btn');
         if (removeRowBtn) {
            evt.preventDefault();
            removeRowBtn.closest('li.header').remove();
            FormManager.unSaveAlert();
         }
      });

      form.addEventListener('input', ({ target }) => {
         // console.debug('change', target, 'name:', target.name);
         if (!target.name || target.name == 'tabs') return; // fix/ignore switch tabs

         // Dynamic validation
         const row = target.closest('li.header');
         if (row) {
            const nameInput = row.querySelector('input[name="name"]');
            const urlInput = row.querySelector('input[name="url"]');
            nameInput.required = Boolean(urlInput.value.trim());
         }

         FormManager.unSaveAlert();
      });

      form.addEventListener('change', ({ target }) => {
         if (target.tagName.toLowerCase() != 'select') {
            target.value = target.value.trim(); // trim all input
         }
      });

      // tab rename
      tabsContainer.addEventListener('keydown', evt => {
         const tabNameEl = evt.target.closest('#tab-name');
         if (tabNameEl && evt.code === 'Enter') {
            evt.preventDefault();
            tabNameEl.blur();
         }
      });

      tabsContainer.addEventListener('input', evt => {
         const tabNameEl = evt.target.closest('#tab-name');
         if (tabNameEl) {
            const tabId = parseInt(tabNameEl.dataset.tabId, 10);
            if (FormManager.settingsCache[tabId]) {
               FormManager.settingsCache[tabId].tab = tabNameEl.textContent;
            }
            FormManager.unSaveAlert();
         }
      });

      document.addEventListener('form-saved', ({ detail }) => {
         this.updateHtmlElements(detail);
      });
      document.addEventListener('ui-add-new-tab-request', () => {
         FormManager.settingsCache = FormManager.collectSettingsFromDOM();
         FormManager.settingsCache.push({
            tab: `Tab #${FormManager.settingsCache.length}`,
            searchList: [],
            // activeTab: false,
         });
         this.updateHtmlElements({ unsave: true, focusTabIdx: FormManager.settingsCache.length - 1 });
      });
   },

   updateHtmlElements({ unsave, focusTabIdx = 0 } = {}) {
      this.clearHtmlData();

      createElements.tabs.renderHeader(FormManager.settingsCache, focusTabIdx);
      createElements.tabContents.init(FormManager.settingsCache, focusTabIdx);

      if (unsave) {
         FormManager.unSaveAlert();
      }

      initializeSortable();
   },

   clearHtmlData() {
      // tabs
      document.body.querySelectorAll('.tabbed > [id^="tab-"], .tabbed > [for^="tab-"]')
         .forEach(tab => tab.remove());

      // tabsContent
      document.body.querySelector('.tabs-content').textContent = '';
   }
};

mainController.init();
