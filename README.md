# Builder Context Search Menu

Builder Context Search Menu is a browser extension that adds powerful search capabilities to your context menu. Quickly access web pages and search engines directly from your browser, enhancing productivity and streamlining your browsing experience.

**Key Features:**

- **Contextual Searches**: Add custom search commands to your context menu for fast access.
- **Open All Tabs**: Open multiple tabs with a single click.
- **Customizable Settings**: Tailor the extension to fit your browsing habits.
- **User-Friendly**: Easy to use with a seamless integration into your browser.

**Why Install Builder Context Search Menu?**

- **Efficiency**: Access favorite sites and search engines without leaving your current page.
- **Personalization**: Customize your context menu for a more intuitive browsing experience.

![sample black theme](https://raw.githubusercontent.com/raingart/Builder-Context-Search-Menu-extension/refs/heads/main/sample_black.png "Builder Context Search Menu")
![sample white theme](https://raw.githubusercontent.com/raingart/Builder-Context-Search-Menu-extension/refs/heads/main/sample_white.png "Builder Context Search Menu")

## Installation
[![Chrome Web Store](https://img.shields.io/chrome-web-store/users/bjmefjolaelfnncmnnffjlodaofhjlae?style=flat-square&label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/bjmefjolaelfnncmnnffjlodaofhjlae)

OR manual

### Chromium-like
You can now load the extension into your browser through the browser's extension tools page:
1. Download the [extensions](https://github.com/raingart/Builder-Context-Search-Menu-extension/archive/refs/heads/master.zip).
    * extract it.
2. Type `chrome://extensions` in your address bar to bring up the extensions page.
3. Enable __Developer Mode__ (checkbox)
4. Drag the script onto the extensions page OR click the "Load unpacked extension" button, navigate to extracted script folder, and click "OK"..

### Firefox
Need one of the builds __Firefox Extended Support Release (ESR)__, __Firefox Developer Edition__ and __Nightly__.
Only this versions allow you to override the setting to enforce the extension signing requirement!
1. [Download](https://github.com/raingart/Builder-Context-Search-Menu-extension/archive/refs/heads/master.zip) the script. And move the files in the directory inside the archive to the root of the archive. The file `manifest.json` etc. must be in the root of the archive (not inside folders)
2. Type `about:config` page in your address bar to bring up the "Firefox Configuration Editor" page. Agree with warning
3. Type in new input `xpinstall.signatures.required` and change the setting to `false`.
4. Type `about:addons` in your address bar to bring up the "Add-ons Manager" page.
5. Drag the script onto the "Add-ons Manager" page OR Click to __Gear icon__ and (`⚙`) choose "Install Add-ons From File...".
