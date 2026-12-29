// Draws the repeating textures behind the menus, and the film grain.
import sharp from 'sharp';

import { hash, mix, random, rgb, smooth } from './lib.mjs';

const OUT = 'src/assets/textures';

// Layered noise that repeats cleanly at the edges.
function cloudy(x, y, width, height, scale, seed) {
    let sum = 0;
    let weight = 0.5;
    for (let octave = 0; octave < 4; octave++) {
        const f = 2 ** octave / scale;
        const [w, h] = [width * f, height * f];
        const at = (px, py) => {
            const [ix, iy] = [Math.floor(px), Math.floor(py)];
            const [fx, fy] = [smooth(px - ix), smooth(py - iy)];
            const cell = (cx, cy) =>
                hash((cx % w) + seed, (cy % h) + octave * 57);
            return mix(
                mix(cell(ix, iy), cell(ix + 1, iy), fx),
                mix(cell(ix, iy + 1), cell(ix + 1, iy + 1), fx),
                fy
            );
        };
        sum += at(x * f, y * f) * weight;
        weight /= 2;
    }
    return sum;
}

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

const marble = () =>
    texture('marble', 512, 512, (x, y) =>
        blend('#0f322f', '#2a6355', cloudy(x, y, 512, 512, 128, 3) * 1.9 - 0.45)
    );

const stone = () =>
    texture('stone', 384, 384, (x, y) => {
        const n = cloudy(x, y, 384, 384, 96, 11);
        const crack = 1 - Math.abs(cloudy(x, y, 384, 384, 128, 29) * 2.1 - 1);
        const color = blend(
            '#27332e',
            '#637a6c',
            n * 1.7 - 0.35 + (hash(x, y) - 0.5) * 0.12
        );
        return crack > 0.985 ? color.map((c) => c * 0.55) : color;
    });

const storm = () =>
    texture('storm', 384, 96, (x, y) => {
        const bolt = 1 - Math.abs(cloudy(x, y, 384, 96, 96, 41) * 2.1 - 1);
        const base = blend(
            '#0b3f38',
            '#1c8064',
            cloudy(x, y, 384, 96, 96, 7) * 1.8 - 0.4
        );
        return base.map((c, i) => c + bolt ** 22 * [120, 135, 95][i]);
    });

async function grain() {
    const size = 160;
    const rand = random(99);
    const data = Buffer.alloc(size * size * 4);
    for (let i = 0; i < size * size; i++) {
        data.fill(rand() > 0.5 ? 255 : 0, i * 4, i * 4 + 3);
        data[i * 4 + 3] = rand() * 17;
    }
    await sharp(data, { raw: { width: size, height: size, channels: 4 } })
        .png({ palette: true, colours: 24 })
        .toFile(`${OUT}/grain.png`);
}

await Promise.all([marble(), stone(), storm(), grain()]);
