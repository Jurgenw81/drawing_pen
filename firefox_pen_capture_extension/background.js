async function cropAndDownload(dataUrl, rect, tab) {
  const image = new Image();
  image.src = dataUrl;

  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(rect.width));
  canvas.height = Math.max(1, Math.round(rect.height));
  const ctx = canvas.getContext('2d');

  ctx.drawImage(
    image,
    Math.round(rect.left),
    Math.round(rect.top),
    Math.round(rect.width),
    Math.round(rect.height),
    0,
    0,
    Math.round(rect.width),
    Math.round(rect.height)
  );

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  const url = URL.createObjectURL(blob);
  const filename = `page-pen-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;

  await browser.downloads.download({
    url,
    filename,
    saveAs: true,
    conflictAction: 'uniquify'
  });

  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

browser.runtime.onMessage.addListener(async (message, sender) => {
  if (message.type !== 'CAPTURE_AREA') return;

  const tab = sender.tab;
  if (!tab) return;

  const dataUrl = await browser.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  await cropAndDownload(dataUrl, message.rect, tab);
});
