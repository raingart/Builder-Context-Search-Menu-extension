import browser from './browser-support.js';

// const storageMethod = 'local';
const storageMethod = 'sync';

/**
 * Storage management module for browser-based applications.
 */
const Storage = (() => {
   const STORAGE_KEY = browser.runtime.getManifest().short_name || 'defaultAppName';
   const META_KEY = `${STORAGE_KEY}__chunks`;
   const SYNC_SINGLE_ITEM_LIMIT = 7500;
   const SYNC_CHUNK_CHAR_LIMIT = 2500;

   const splitIntoChunks = (str, maxChars) => {
      const chunks = [];
      let i = 0;
      while (i < str.length) {
         let end = Math.min(i + maxChars, str.length);
         if (end < str.length) {
            const code = str.charCodeAt(end - 1);
            if (code >= 0xD800 && code <= 0xDBFF) {
               end -= 1;
            }
         }
         chunks.push(str.slice(i, end));
         i = end;
      }
      return chunks;
   };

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
         const area = getStorageArea(storageType);
         const metaResult = await area.get(META_KEY);
         const prevChunkCount = Number.isInteger(metaResult[META_KEY]) ? metaResult[META_KEY] : 0;

         const serialized = JSON.stringify(data);
         const byteLength = new TextEncoder().encode(serialized).length + STORAGE_KEY.length;

         if (storageType !== 'sync' || byteLength <= SYNC_SINGLE_ITEM_LIMIT) {
            await area.set({ [STORAGE_KEY]: data });
            if (prevChunkCount > 0) {
               const keysToRemove = [META_KEY];
               for (let i = 0; i < prevChunkCount; i++) {
                  keysToRemove.push(`${STORAGE_KEY}__chunk_${i}`);
               }
               await area.remove(keysToRemove);
            }
            return;
         }

         const chunks = splitIntoChunks(serialized, SYNC_CHUNK_CHAR_LIMIT);
         const payload = { [META_KEY]: chunks.length };
         chunks.forEach((chunk, idx) => {
            payload[`${STORAGE_KEY}__chunk_${idx}`] = chunk;
         });

         await area.set(payload);

         const keysToRemove = [STORAGE_KEY];
         for (let i = chunks.length; i < prevChunkCount; i++) {
            keysToRemove.push(`${STORAGE_KEY}__chunk_${i}`);
         }
         await area.remove(keysToRemove);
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
         const area = getStorageArea(storageType);
         const result = await area.get([STORAGE_KEY, META_KEY]);
         const chunkCount = result[META_KEY];

         if (Number.isInteger(chunkCount) && chunkCount > 0) {
            const chunkKeys = Array.from({ length: chunkCount }, (_, i) => `${STORAGE_KEY}__chunk_${i}`);
            const chunkResult = await area.get(chunkKeys);
            const joined = chunkKeys.map(key => chunkResult[key] ?? '').join('');
            return JSON.parse(joined);
         }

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
