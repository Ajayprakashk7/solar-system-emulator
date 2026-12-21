// Rebuild the first level of detail and navigation thumbnails from the
// original local textures. Uses sharp from the Next.js toolchain.
import { readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const folder = new URL('../public/images/bodies/', import.meta.url);
const target = new URL('../components/solar-system/lib/overview.json', import.meta.url);
const maps = {};
for (const file of (await readdir(folder)).sort()) {
  if (file === 'moon_2k.webp' || !/(_2k|earth-clouds)\.webp$/.test(file)) continue;
  const width = file.startsWith('saturn_ring_line') ? 256 : 128;
  const bytes = await sharp(fileURLToPath(new URL(file, folder)))
    .resize({ width })
    .webp({ quality: 65 })
    .toBuffer();
  maps['/images/bodies/' + file] = 'data:image/webp;base64,' + bytes.toString('base64');
}
await writeFile(target, JSON.stringify(maps, null, 2) + '\n');
console.log('Built', Object.keys(maps).length, 'overview maps');
