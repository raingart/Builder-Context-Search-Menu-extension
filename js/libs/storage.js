const storageMethod = 'local';
// const storageMethod = 'sync';

const Storage = (() => {
   const STORAGE_KEY = browser.runtime.getManifest().short_name || 'defaultAppName';

   /**
    * Retrieves the storage area based on the provided type.
    * @param {string} [storageType='local'] - The type of storage ('local' or 'sync').
    * @returns {Object} The storage area object.
    * @throws Will throw an error if the storage type is invalid.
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
    * Saves data to the specified storage type.
    * @param {any} data - The data to save.
    * @param {string} [storageType='local'] - The type of storage ('local' or 'sync').
    * @returns {Promise<void>}
    */
   const set = async (data, storageType = 'local') => {
      if (data === undefined) {
         return Promise.reject(new Error("Storage.set: Data is undefined."));
      }
      try {
         await getStorageArea(storageType).set({ [STORAGE_KEY]: data });
      } catch (error) {
         console.error(`Storage.set Error (${storageType}):`, error?.message || error);
         throw error;
      }
   };

   /**
    * Retrieves data from the specified storage type.
    * @param {string} [storageType='local'] - The type of storage ('local' or 'sync').
    * @returns {Promise<any|undefined>} Resolves with the stored data or undefined if not found.
    */
   const get = async (storageType = 'local') => {
      try {
         const result = await getStorageArea(storageType).get(STORAGE_KEY);
         return result[STORAGE_KEY];
      } catch (error) {
         console.error(`Storage.get Error (${storageType}):`, error?.message || error);
         throw error;
      }
   };

   return { set, get };
})();

browser.storage.onChanged.addListener((changes, namespace) => {
   Object.entries(changes)
      .forEach(([key, value]) => {
         console.debug('("%s") "%s" : "%s" => "%s"', key, namespace,
            JSON.stringify(value.oldValue),
            JSON.stringify(value.newValue));
      });
});
