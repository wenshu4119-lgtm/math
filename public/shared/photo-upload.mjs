// The strictest paper endpoint accepts 2 MiB. Three compressed pages also fit
// the diagnosis API's 10 MiB aggregate limit, before multipart overhead.
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_PHOTO_SIDE = 2200;

function unreadable() {
  return Object.assign(new Error('无法读取图片，请重新拍摄或选择其他图片。'), { code: 'unreadable_image' });
}

async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file); }
    catch { /* Some mobile codecs are only available on an img element. */ }
  }
  if (typeof Image !== 'function') throw unreadable();
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(unreadable());
      image.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function prepareUploadPhoto(file, { thumbnail = false } = {}) {
  if (!file?.size) throw unreadable();
  const image = await decode(file);
  const canvas = document.createElement('canvas');
  function draw(maxSide) {
    const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
    if (!width || !height) throw unreadable();
    const scale = Math.min(1, maxSide / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw unreadable();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  try {
    for (const side of [MAX_PHOTO_SIDE, 1800, 1440, 1152]) {
      draw(side);
      for (const quality of [0.88, 0.78, 0.68]) {
        const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (!jpeg?.size || jpeg.type !== 'image/jpeg') throw unreadable();
        if (jpeg.size > MAX_PHOTO_BYTES) continue;
        const upload = new File([jpeg], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
        if (!thumbnail) return { upload };
        draw(144);
        const preview = canvas.toDataURL('image/jpeg', 0.55);
        return { upload, thumbnail: preview.length <= 12 * 1024 ? preview : '' };
      }
    }
    throw Object.assign(new Error('压缩后图片仍然过大，请裁剪后再试。'), { status: 413 });
  } finally {
    image.close?.();
    canvas.width = canvas.height = 0;
  }
}

export function readImageData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(unreadable());
    reader.readAsDataURL(file);
  });
}
