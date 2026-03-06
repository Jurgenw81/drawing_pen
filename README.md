Files:
Download the Firefox extension ZIP
Browse the source folder

What it does:

draw on any website

choose pen thickness

choose from a few colors

clear the drawing

drag-select an area and save it as a PNG screenshot

A couple of notes:

I built it as a Firefox WebExtension with a content script overlay plus tabs.captureVisibleTab() for the screenshot flow. Firefox supports content scripts for page interaction, and captureVisibleTab() is the standard API for grabbing the visible tab image. It requires activeTab or <all_urls> permission; Firefox also had stricter behavior in older versions, so I included <all_urls> for reliability.

The screenshot is from the visible viewport area you select, which keeps the extension simple and reliable.

How to load it in Firefox:

Open about:debugging

Click This Firefox

Click Load Temporary Add-on

Select the manifest.json inside the unzipped folder
