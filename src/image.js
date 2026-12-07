// Resize and re-encode an image in the browser so it fits in a small data URL.
// (The current backend stores `image` as a string and limits JSON bodies to 100 KB.)
export async function fileToDataUrl(file, { max = 1000, target = 55000 } = {}) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  const bmp = await createImageBitmap(file);
  let scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  let q = 0.82;
  for (let i = 0; i < 30; i++) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', q);
    if (url.length * 0.75 <= target) return url;
    if (q > 0.5) q -= 0.1; else { q = 0.7; scale *= 0.75; }
  }
  throw new Error('That image is too detailed to shrink. Try a different one.');
}
