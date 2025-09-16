import browser from './browser-support.js';

export const i18n = msg => browser.i18n.getMessage(msg);

// function localizePage() {
//    let html = document.getElementsByTagName('html')[0];
//    html.innerHTML = internationalize(html.innerHTML);

//    function internationalize(name) {
//       return name.replace(/__MSG_(\w+)__/g, (m, key) => i18n(key) || `{i18n: ${key}}`);
//    }
// }

// // window.addEventListener('DOMContentLoaded', localizePage, { capture: true });
// localizePage();

// if (document.readyState === 'loading') {
//    document.addEventListener('DOMContentLoaded', localizePage, { once: true });
// } else {
//    localizePage();
// }

/**
 * Localizes DOM content by replacing __MSG_key__ placeholders.
 */
function translatePlaceholders(text, i18nFn) {
   if (!text?.includes('__MSG_')) return text;
   const msgRegex = /__MSG_(\w+[\w-]*)__/g;
   return text.replace(msgRegex, (match, key) => {
      try {
         const translation = i18nFn(key);
         return (typeof translation === 'string' && translation) ? translation : `__MSG_${key}__`;
      } catch (err) {
         console.error(`Translation failed for key "${key}":`, err);
         return `__MSG_${key}__`;
      }
   });
}

function localizeNode(node, i18nFn = i18n) {
   switch (node.nodeType) {
      case Node.TEXT_NODE: {
         const value = node.nodeValue?.trim();
         if (value) {
            try {
               node.nodeValue = translatePlaceholders(value, i18nFn);
            } catch (err) {
               console.error('Text node translation failed:', err);
            }
         }
         break;
      }

      case Node.ELEMENT_NODE: {
         if (node.attributes) {
            for (const attr of node.attributes) {
               if (typeof attr.value === 'string' && attr.value.trim()) {
                  try {
                     attr.value = translatePlaceholders(attr.value, i18nFn);
                  } catch (err) {
                     console.error(`Attribute "${attr.name}" translation failed:`, err);
                  }
               }
            }
         }
         for (const child of node.childNodes) {
            if (child.nodeType === Node.ELEMENT_NODE && ['SCRIPT', 'STYLE'].includes(child.tagName)) {
               continue;
            }
            localizeNode(child, i18nFn);
         }
         break;
      }

      case Node.DOCUMENT_FRAGMENT_NODE: {
         node.childNodes.forEach(child => localizeNode(child, i18nFn));
         break;
      }
   }
}

function initializeLocalization() {
   const attrName = 'data-localized';
   if (document.documentElement.hasAttribute(attrName)) return;

   try {
      localizeNode(document.body);
      const titleElement = document.querySelector('head > title');
      if (titleElement) localizeNode(titleElement);
      document.documentElement.setAttribute(attrName, 'true');

   } catch (err) {
      console.error('Page localization failed:', err);
   }
}

// Initialize when DOM is ready
(document.readyState === 'interactive' || document.readyState === 'complete')
   ? initializeLocalization()
   : window.addEventListener('DOMContentLoaded', initializeLocalization, { capture: true, once: true });
