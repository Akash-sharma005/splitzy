const PHOTO_SIZE = 320;

/** Read a picked file as an image. Nothing is sent until you press Save. */
export function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const fail = () => {
      URL.revokeObjectURL(img.src);
      reject(new Error('This photo can’t be opened. Try a JPG or PNG.'));
    };
    img.onload = () => (img.naturalWidth && img.naturalHeight ? resolve(img) : fail());
    img.onerror = fail;
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Where the photo sits in a square of `size`. It always covers the square: `x` and `y` move it
 * (as a share of the square), but never past its own edge.
 */
export function placePhoto({ naturalWidth, naturalHeight }, size, { zoom, x, y }) {
  const scale = (size / Math.min(naturalWidth, naturalHeight)) * zoom;
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  const clamp = (v, room) => Math.min(room, Math.max(-room, v));
  const dx = clamp(x * size, (width - size) / 2);
  const dy = clamp(y * size, (height - size) / 2);
  return { width, height, left: (size - width) / 2 + dx, top: (size - height) / 2 + dy, dx, dy };
}

/** The part inside the circle, as a small square picture. */
export function cropPhoto(img, view) {
  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_SIZE;
  canvas.height = PHOTO_SIZE;
  const p = placePhoto(img, PHOTO_SIZE, view);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; // behind see-through pictures
  g.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
  g.drawImage(img, p.left, p.top, p.width, p.height);
  return canvas;
}

const QUALITY = 0.86;
export const toPreview = (canvas) => canvas.toDataURL('image/jpeg', QUALITY);
/** The file that is saved, about 20 to 40 KB. */
export const toFile = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('This photo can’t be saved.'))),
      'image/jpeg',
      QUALITY,
    );
  });
