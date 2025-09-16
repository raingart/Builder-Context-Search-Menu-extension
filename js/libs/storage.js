import browser from './browser-support.js';

// const storageMethod = 'local';
const storageMethod = 'sync';

/**
 * Storage management module for browser-based applications.
 */
const Storage = (() => {
   const STORAGE_KEY = browser.runtime.getManifest().short_name || 'defaultAppName';

   /**
    * Validates and retrieves storage area.
    * @param {string} type - Storage type ('local' or 'sync')
    * @returns {Object} Validated storage area
    */
   const getStorageArea = (storageType = 'local') => {
      const area = browser.storage[storageType];
      if (!area) {
         const errorMsg = `Invalid storageType "${storageType}". Use 'local' or 'sync'.`;
         console.error(`Storage: ${errorMsg}`);
         throw new Error(errorMsg); // Throw immediately for invalid type
      }
      return area;
   };

   /**
    * Handles storage errors with logging.
    * @param {string} operation - Operation name
    * @param {Error|string} error - Error details
    */
   const handleError = (operation, error) => {
      console.error(`Storage.${operation} Error:`, error?.message || error);
      throw error;
   };

   /**
    * Saves data to storage.
    * @param {any} data - Data to save
    * @param {string} [type=storageMethod] - Storage type
    */
   const set = async (data, storageType = storageMethod) => {
      if (data === undefined) {
         return Promise.reject(new Error('Storage.set: Data is undefined.'));
      }
      try {
         await getStorageArea(storageType).set({ [STORAGE_KEY]: data });
      } catch (error) {
         handleError('set', error);
      }
   };

   /**
    * Retrieves data from storage.
    * @param {string} [type=storageMethod] - Storage type
    * @returns {Promise<any|undefined>}
    */
   const get = async (storageType = storageMethod) => {
      try {
         const result = await getStorageArea(storageType).get(STORAGE_KEY);
         return result[STORAGE_KEY];
      } catch (error) {
         handleError('get', error);
      }
   };

   return { set, get };
})();

// Storage change event listener
browser.storage.onChanged.addListener((changes, namespace) => {
   const logChange = ([key, value]) => {
      console.debug(
         '("%s") "%s" : "%s" => "%s"',
         key,
         namespace,
         JSON.stringify(value.oldValue),
         JSON.stringify(value.newValue)
      );
   };

   Object.entries(changes).forEach(logChange);
});

export { Storage };
