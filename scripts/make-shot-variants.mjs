// Builds the responsive widths the cards ask for: <slug>-400.webp and <slug>-600.webp
// next to the full-width shot. Cards then let the browser pick, so a phone never
// downloads the desktop-sized file. Safe to run on every build: existing files are
// skipped, and a shot that fails to read is left alone.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = path.join(process.cwd(), 'public', 'shots-w');
const WIDTHS = [400, 600];

if (!fs.existsSync(dir)) {
  console.log('no shots-w directory, nothing to do');
  process.exit(0);
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.webp') && !/-\d{3}\.webp$/.test(f));
let made = 0;
let skipped = 0;

for (const file of files) {
  const slug = file.replace(/\.webp$/, '');
  const src = path.join(dir, file);
  for (const width of WIDTHS) {
    const out = path.join(dir, `${slug}-${width}.webp`);
    if (fs.existsSync(out)) {
      skipped += 1;
      continue;
    }
    try {
      const meta = await sharp(src).metadata();
      if (!meta.width || meta.width <= width) {
        skipped += 1;
        continue;
      }
      await sharp(src).resize({ width, withoutEnlargement: true }).webp({ quality: 72 }).toFile(out);
      made += 1;
    } catch {
      // leave a broken source alone; the card keeps using the full-size file
    }
  }
}

console.log(`shot variants: ${made} written, ${skipped} already there`);
