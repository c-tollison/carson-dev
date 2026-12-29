// Draws the energy texture behind my name, and the road texture.
import sharp from 'sharp';

import { cloudy } from '../../src/animation/noise.ts';
import { clamp, hash, mix, rgb } from './lib.mjs';

const OUT = 'src/assets/textures';

async function texture(name, width, height, paint) {
    const data = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            paint(x, y).forEach((c, n) => {
                data[(y * width + x) * 3 + n] = Math.max(0, Math.min(255, c));
            });
        }
    }
    await sharp(data, { raw: { width, height, channels: 3 } })
        .webp({ quality: 70 })
        .toFile(`${OUT}/${name}.webp`);
}

const blend = (a, b, t) =>
    rgb(a).map((c, i) => mix(c, rgb(b)[i], Math.max(0, Math.min(1, t))));

const storm = () =>
    texture('storm', 384, 96, (x, y) => {
        const bolt = 1 - Math.abs(cloudy(x, y, 384, 96, 96, 41) * 2.1 - 1);
        const base = blend(
            '#10242c',
            '#295461',
            cloudy(x, y, 384, 96, 96, 7) * 1.8 - 0.4
        );
        return base.map((c, i) => c + bolt ** 22 * [88, 118, 122][i]);
    });

// Rough gray pixels, like the street in the city. The shades are mixed with an
// ordered dither.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const ROAD = ['#1b272c', '#213035', '#28393f'];
async function asphalt() {
    const size = 256;
    const seed = 23;
    const data = Buffer.alloc(size * size * 3);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const soft = cloudy(x, y, size, size, 64, seed) * 1.3 - 0.12;
            const grit = hash(x + seed, y) > 0.985 ? -1 : 0;
            const nudge = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
            const step = Math.floor(soft * (ROAD.length - 1) + nudge + grit);
            const shade = ROAD[clamp(step, 0, ROAD.length - 1)];
            data.set(rgb(shade), (y * size + x) * 3);
        }
    }
    await sharp(data, { raw: { width: size, height: size, channels: 3 } })
        .png({ palette: true })
        .toFile(`${OUT}/asphalt.png`);
}

await Promise.all([storm(), asphalt()]);
