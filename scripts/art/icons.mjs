// Draws the site icon for places that can't use the SVG one: Google results,
// older Safari and phone home screens.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const icon = await readFile('public/favicon.svg', 'utf8');
const draw = (svg, size, name) =>
    sharp(Buffer.from(svg), { density: 300 })
        .resize(size)
        .png({ palette: true })
        .toFile(`public/${name}.png`);

await draw(icon, 96, 'favicon');
// Phones round the corners themselves.
await draw(icon.replace('rx="12"', ''), 180, 'apple-touch-icon');
