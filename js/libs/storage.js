// const storageMethod = 'local';
const storageMethod = 'sync';

// const Storage = function () {
//    const nameApp = browser.runtime.getManifest().short_name;
//    let saveParams = {};

//    return {
//       setParams(x = required(), sync_type) {
//          let storageArea = (sync_type == 'sync') ? browser.storage.sync : browser.storage.local;

//          storageArea.clear();
//          saveParams[nameApp] = x;
//          storageArea.set(saveParams, () => browser.runtime.lastError && console.error(browser.runtime.lastError));
//       },

//       getParams(callback, sync_type, x) {
//          let storageArea = (sync_type == 'sync') ? browser.storage.sync : browser.storage.local;

//          storageArea.get(x, prefs => {
//             let item = prefs[nameApp] && prefs[nameApp][prefs] ? prefs[nameApp][prefs] : prefs[nameApp] || prefs;
//             browser.runtime.lastError ? console.debug(browser.runtime.lastError) : callback(item);
//          })
//       },
//    }
// }();

const Storage = (() => {
   const STORAGE_KEY = browser.runtime.getManifest().short_name || 'defaultAppName';

   const getStorageArea = (storageType = 'local') => {
      const area = browser.storage[storageType];
      if (!area) {
         const errorMsg = `Invalid storageType "${storageType}". Use 'local' or 'sync'.`;
         console.error(`Storage: ${errorMsg}`);
         throw new Error(errorMsg); // Throw immediately for invalid type
      }
      return area;
   };

   return {
      /**
       * @param {any} data - Data to save.
       * @returns {Promise<void>}
       */
      async set(data, storageType = storageMethod) {
         if (data === undefined) {
            return Promise.reject(new Error("Storage.set: Data is undefined."));
         }
         try {
            await getStorageArea(storageType).set({ [STORAGE_KEY]: data });
         } catch (error) {
            console.error(`Storage.set Error (${storageType}):`, error?.message || error);
            throw error;
         }
      },

      /**
       * @returns {Promise<any|undefined>} Resolves with data or undefined.
       */
      async get(storageType = storageMethod) {
         try {
            const result = await getStorageArea(storageType).get(STORAGE_KEY);
            // If get succeeds, result[STORAGE_KEY] will exist if the key was found,
            // otherwise result will be {} and result[STORAGE_KEY] will be undefined.
            return result[STORAGE_KEY];
         } catch (error) {
            console.error(`Storage.get Error (${storageType}):`, error?.message || error);
            throw error;
         }
      }
   }
})();

browser.storage.onChanged.addListener((changes, namespace) => {
   Object.entries(changes)
      .forEach(([key, value]) => {
         console.debug('("%s") "%s" : "%s" => "%s"', key, namespace,
            JSON.stringify(value.oldValue),
            JSON.stringify(value.newValue));
      });
});
