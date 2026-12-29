// Tools shared by the art scripts: color, noise and a canvas to paint on.
import sharp from 'sharp';

export const W = 450;
export const H = 150;

export const rgb = (hex) =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (t) => t * t * (3 - 2 * t);
export const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
};
function noise(x, y) {
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [smooth(x - ix), smooth(y - iy)];
    return mix(
        mix(hash(ix, iy), hash(ix + 1, iy), fx),
        mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx),
        fy
    );
}
export const fbm = (x, y) =>
    noise(x, y) * 0.5 +
    noise(x * 2 + 9, y * 2 + 5) * 0.27 +
    noise(x * 4 + 3, y * 4 + 7) * 0.15 +
    noise(x * 8, y * 8 + 1) * 0.08;
export function random(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const cache = new Map();
export const color = (c) => {
    if (typeof c !== 'string') return c;
    if (!cache.has(c)) cache.set(c, rgb(c));
    return cache.get(c);
};
export const ramp = (t, colors) => {
    const at = clamp(t || 0, 0, 0.9999) * (colors.length - 1);
    const [a, b] = [
        color(colors[Math.floor(at)]),
        color(colors[Math.floor(at) + 1]),
    ];
    return a.map((v, n) => mix(v, b[n], at % 1));
};

// Cuts the colors down with an ordered dither, for a pixel-art finish.
const DITHER_STEP = 12;
function dither(data, width) {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const out = Buffer.alloc(data.length);
    for (let i = 0; i < out.length; i++) {
        const p = Math.floor(i / 3);
        const cell = (Math.floor(p / width) & 3) * 4 + ((p % width) & 3);
        const nudge = ((bayer[cell] + 0.5) / 16 - 0.5) * DITHER_STEP;
        out[i] = clamp(
            Math.round((data[i] + nudge) / DITHER_STEP) * DITHER_STEP,
            0,
            255
        );
    }
    return out;
}

// Writes one picture. Pixels outside the mask are left clear.
export async function savePicture(name, data, width, mask) {
    const height = data.length / 3 / width;
    const colors = dither(data, width);
    const out = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        out.set(colors.subarray(i * 3, i * 3 + 3), i * 4);
        out[i * 4 + 3] = !mask || mask[i] ? 255 : 0;
    }
    await sharp(out, { raw: { width, height, channels: 4 } })
        .png({ palette: true })
        .toFile(`src/assets/city/${name}.png`);
}

export function stage() {
    const data = new Float32Array(W * H * 3);
    // For the animation: light falling on the sky, what covers the sky, and
    // which window was drawn last at each pixel.
    const light = new Float32Array(W * H * 3);
    const solid = new Uint8Array(W * H);
    const owner = new Int32Array(W * H);
    const pen = { sky: false, tag: 0 };
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const put = (px, py, c, alpha = 1) => {
        const [x, y] = [Math.round(px), Math.round(py)];
        if (!inside(x, y)) return;
        const v = color(c);
        for (let n = 0; n < 3; n++) {
            const i = (y * W + x) * 3 + n;
            data[i] = mix(data[i], v[n], alpha);
        }
        if (pen.sky) return;
        solid[y * W + x] = 1;
        owner[y * W + x] = pen.tag;
    };
    // Adds light instead of covering what is there.
    const add = (px, py, c, amount = 1) => {
        const [x, y] = [Math.round(px), Math.round(py)];
        if (!inside(x, y)) return;
        const v = color(c);
        for (let n = 0; n < 3; n++) {
            const i = (y * W + x) * 3 + n;
            const power = (v[n] / 255) * amount;
            data[i] += (255 - Math.min(255, data[i])) * power;
            light[i] += (255 - Math.min(255, light[i])) * power;
        }
    };
    const rect = (x0, y0, w, h, c, alpha) => {
        for (let y = y0; y < y0 + h; y++)
            for (let x = x0; x < x0 + w; x++) put(x, y, c, alpha);
    };
    const glow = (cx, cy, rx, c, amount, ry = rx) => {
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
            for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
                const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
                if (d < 1) add(x, y, c, (1 - d) ** 2 * amount);
            }
    };
    const each = (fn) => {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) fn(x, y);
    };
    return { put, add, rect, glow, each, data, light, solid, owner, pen };
}
