import { FormManager } from './form.js';

export function initializeSortable() {
   document.querySelectorAll('.tabbed > label:not(:last-of-type)')
      .forEach((label, idx) => {
         label.addEventListener('dragenter', handleTabHover.bind(null, idx));
      });

   // function handleTabHover({ target }) {
   // const activeTab = document.getElementById(target.getAttribute('for'));
   function handleTabHover(idx) {
      const activeTab = document.getElementById(`tab-${idx}`);
      if (activeTab && !activeTab.checked) {
         activeTab.checked = true;
         activeTab.dispatchEvent(new Event('change', { bubbles: true }));
      }
   }

   document.body.querySelectorAll('.tabs-content > ul')
      .forEach((list) => {
         Sortable.create(list, {
            handle: '.header',
            filter: 'input, button',
            preventOnFilter: false,
            group: 'shared',
            animation: 150,
            dragoverBubble: false,
            onEnd(evt) {
               if (evt.from !== evt.to || evt.oldIndex !== evt.newIndex) {
                  FormManager.unSaveAlert();
               }
            },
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
