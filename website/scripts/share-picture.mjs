// The picture that stands beside a link in a chat, 1200 x 630, one for each language: the finished ones of the studio (studio/assets/share/), as JPEG.
//   node scripts/share-picture.mjs
// What they show stands in src/content/site.ts.
import path from 'node:path';
import sharp from 'sharp';

const SITE = path.resolve(import.meta.dirname, '..');
for (const [from, to] of Object.entries({ 'share-en.png': 'share.jpg', 'share-de.png': 'share-de.jpg' })) {
  const picture = sharp(path.join(SITE, '../studio/assets/share', from));
  const { width, height } = await picture.metadata();
  if (width !== 1200 || height !== 630) throw new Error(`${from} is ${width} x ${height}, not 1200 x 630.`);
  const { size } = await picture.flatten({ background: '#000' }).jpeg({ quality: 90, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(path.join(SITE, 'public', to));
  console.log(`public/${to}, ${Math.round(size / 1024)} KB`);
}
