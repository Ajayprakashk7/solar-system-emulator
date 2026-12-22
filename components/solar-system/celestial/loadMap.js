import { Texture } from 'three';
import { renderLogger } from '@/lib/logger';

// HTML image uploads can decode a large WebP synchronously inside a draw.
// Prepare the pixels first. WebGL ignores flipY and alpha flags for bitmaps,
// so apply the same orientation and raw shader inputs during decoding.
export async function loadMap(path, signal, width, onReady) {
  let bitmap;
  try {
    const response = await fetch(path, { signal });
    if (!response.ok) throw Error('HTTP ' + response.status);
    bitmap = await createImageBitmap(await response.blob(), {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      resizeWidth: width,
    });
  } catch (error) {
    if (!signal.aborted) renderLogger.warn('Cannot load map ' + path, error);
    return;
  }
  if (signal.aborted) {
    bitmap.close();
    return;
  }
  const texture = new Texture(bitmap);
  texture.needsUpdate = true;
  // Retain the pixels for WebGL context restoration until the owner unmounts.
  signal.addEventListener(
    'abort',
    () => {
      texture.dispose();
      bitmap.close();
    },
    { once: true },
  );
  onReady(texture);
}
