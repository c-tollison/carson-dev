// Draws the header scene. Pass names (day, sunset, forest...) for the others.
import sharp from 'sharp';

const W = 450;
const H = 150;
const rgb = (hex) =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t) => t * t * (3 - 2 * t);
const hash = (x, y) => {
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
const fbm = (x, y) =>
    noise(x, y) * 0.5 +
    noise(x * 2 + 9, y * 2 + 5) * 0.27 +
    noise(x * 4 + 3, y * 4 + 7) * 0.15 +
    noise(x * 8, y * 8 + 1) * 0.08;
function random(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const cache = new Map();
const color = (c) => {
    if (typeof c !== 'string') return c;
    if (!cache.has(c)) cache.set(c, rgb(c));
    return cache.get(c);
};
const ramp = (t, colors) => {
    const at = clamp(t || 0, 0, 0.9999) * (colors.length - 1);
    const [a, b] = [
        color(colors[Math.floor(at)]),
        color(colors[Math.floor(at) + 1]),
    ];
    return a.map((v, n) => mix(v, b[n], at % 1));
};

function stage() {
    const data = new Float32Array(W * H * 3);
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const put = (px, py, c, alpha = 1) => {
        const [x, y] = [Math.round(px), Math.round(py)];
        if (!inside(x, y)) return;
        const v = color(c);
        for (let n = 0; n < 3; n++) {
            const i = (y * W + x) * 3 + n;
            data[i] = mix(data[i], v[n], alpha);
        }
    };
    // Adds light instead of covering what is there.
    const add = (px, py, c, amount = 1) => {
        const [x, y] = [Math.round(px), Math.round(py)];
        if (!inside(x, y)) return;
        const v = color(c);
        for (let n = 0; n < 3; n++) {
            const i = (y * W + x) * 3 + n;
            data[i] += (255 - Math.min(255, data[i])) * (v[n] / 255) * amount;
        }
    };
    const get = (px, py) => {
        const [x, y] = [
            clamp(Math.round(px), 0, W - 1),
            clamp(Math.round(py), 0, H - 1),
        ];
        const i = (y * W + x) * 3;
        return [data[i], data[i + 1], data[i + 2]];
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
    const line = (x0, y0, x1, y1, c, alpha = 1, thick = 1) => {
        const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
        for (let i = 0; i <= n; i++)
            for (let k = 0; k < thick; k++)
                put(
                    mix(x0, x1, i / n) +
                        (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? k : 0),
                    mix(y0, y1, i / n) +
                        (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : k),
                    c,
                    alpha
                );
    };
    const each = (fn) => {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) fn(x, y);
    };
    const save = async (name, step = 14) => {
        const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
        const out = Buffer.alloc(W * H * 3);
        for (let i = 0; i < out.length; i++) {
            const p = Math.floor(i / 3);
            const nudge =
                ((bayer[(Math.floor(p / W) & 3) * 4 + ((p % W) & 3)] + 0.5) /
                    16 -
                    0.5) *
                step;
            out[i] = clamp(Math.round((data[i] + nudge) / step) * step, 0, 255);
        }
        await sharp(out, { raw: { width: W, height: H, channels: 3 } })
            .resize(W * 2, H * 2, { kernel: 'nearest' })
            .png({ palette: true })
            .toFile(`src/assets/art/scene-${name}.png`);
    };
    return { put, add, get, rect, glow, line, each, save };
}

// Small real katakana, so the signs say something: ramen, karaoke, game.
const KANA = {
    ラ: [
        '.#####.',
        '.......',
        '#######',
        '......#',
        '.....#.',
        '...##..',
        '.##....',
    ],
    '|': [
        '...#...',
        '...#...',
        '...#...',
        '...#...',
        '...#...',
        '...#...',
        '...#...',
    ],
    メ: [
        '.....#.',
        '.....#.',
        '.#..#..',
        '..###..',
        '...##..',
        '..#..#.',
        '##.....',
    ],
    ン: [
        '##.....',
        '..#...#',
        '......#',
        '.....#.',
        '....#..',
        '..##...',
        '##.....',
    ],
    カ: [
        '..#....',
        '..#....',
        '#######',
        '..#...#',
        '..#...#',
        '.#....#',
        '#...##.',
    ],
    オ: [
        '....#..',
        '....#..',
        '#######',
        '...##..',
        '..#.#..',
        '.#..#..',
        '#..##..',
    ],
    ケ: [
        '.#.....',
        '.#.....',
        '.######',
        '#...#..',
        '....#..',
        '...#...',
        '.##....',
    ],
    ゲ: [
        '.#..#.#',
        '.#.....',
        '.######',
        '#...#..',
        '....#..',
        '...#...',
        '.##....',
    ],
    ム: [
        '...#...',
        '...#...',
        '..#....',
        '..#....',
        '.#...#.',
        '.#....#',
        '######.',
    ],
};

function neon(s, x, y, word, c, back, power = 0.42) {
    const h = word.length * 9 + 3;
    s.rect(x - 1, y - 1, 13, h + 2, '#07060f');
    s.rect(x, y, 11, h, back);
    for (let i = 0; i < h; i++) {
        s.put(x, y + i, c);
        s.put(x + 10, y + i, c);
    }
    for (let i = 0; i < 11; i++) {
        s.put(x + i, y, c);
        s.put(x + i, y + h - 1, c);
    }
    [...word].forEach((k, n) => {
        KANA[k].forEach((row, j) => {
            [...row].forEach((p, i) => {
                if (p === '#')
                    s.put(
                        x + 2 + i,
                        y + 2 + n * 9 + j,
                        ramp(0.7, [c, '#ffffff'])
                    );
            });
        });
    });
    s.glow(x + 5, y + h / 2, 26, c, power, h * 0.85);
}

function block(
    s,
    rand,
    { x, w, top, base, wall, lit, chance, gap = [3, 3], size = [1, 1], edge }
) {
    for (let y = top; y < base; y++)
        for (let i = 0; i < w; i++) {
            const c = ramp((y - top) / (base - top), wall);
            s.put(
                x + i,
                y,
                i === 0 || i === w - 1 ? ramp(0.5, [c, edge ?? c]) : c
            );
        }
    if (edge) for (let i = 0; i < w; i++) s.put(x + i, top, edge);
    for (let y = top + 3; y < base - 2; y += gap[1]) {
        const busy = rand() < 0.12 ? 0.1 : chance;
        for (let i = 2; i < w - 1 - size[0]; i += gap[0])
            if (rand() < busy) {
                const c = lit[Math.floor(rand() * lit.length)];
                s.rect(x + i, y, size[0], size[1], c, 0.55 + rand() * 0.45);
            }
    }
}

async function tokyo() {
    const s = stage();
    const rand = random(41);
    s.each((x, y) => {
        s.put(
            x,
            y,
            ramp(y / 122, [
                '#070a22',
                '#121642',
                '#2a2468',
                '#5b3a8e',
                '#a8579f',
                '#f08fa8',
            ])
        );
        const n = fbm(x / 70 + 3, y / 20 + 1);
        s.put(
            x,
            y,
            ramp(y / 120, ['#1d2458', '#5a4596', '#e59ac0']),
            clamp((n - 0.48) * 3.4) * 0.7
        );
    });
    for (let i = 0; i < 90; i++)
        s.add(rand() * W, rand() * 48, '#cfe0ff', rand() * 0.8);
    s.glow(268, 100, 210, '#ff8fc0', 0.4, 70);

    // Far skyline
    for (let x = -6; x < W; ) {
        const w = 8 + Math.floor(rand() * 13);
        block(s, rand, {
            x,
            w,
            top: Math.round(74 - rand() * 26),
            base: 124,
            wall: ['#4a3f86', '#8a5a9e', '#cf7fae'],
            lit: ['#ffd9b8', '#ffc2dc', '#bfe4ff'],
            chance: 0.28,
            gap: [3, 4],
        });
        x += w - 1;
    }
    // Citadel: four slim towers and a beam of light, like Insomnia's
    for (let y = 0; y < 60; y++)
        for (let i = -5; i <= 5; i++)
            s.add(
                236 + i,
                y,
                '#a8e6ff',
                (1 - Math.abs(i) / 6) * (0.25 + (y / 60) * 0.6)
            );
    for (const [x, w, top] of [
        [216, 11, 42],
        [246, 11, 42],
        [225, 9, 26],
        [238, 9, 26],
    ]) {
        block(s, rand, {
            x,
            w,
            top,
            base: 122,
            wall: ['#20204e', '#33306e', '#6a4a90'],
            lit: ['#d6f1ff', '#9fd8ff'],
            chance: 0.5,
            gap: [2, 3],
            edge: '#9adfff',
        });
        for (let i = 0; i < 9; i++)
            s.put(
                x + Math.floor(w / 2),
                top - i,
                i > 6 ? '#ffffff' : '#5e6ab0'
            );
    }
    s.glow(236, 40, 44, '#9fe4ff', 0.6);
    // Red lattice tower
    for (let y = 22; y < 122; y++) {
        const t = (y - 22) / 100;
        const half = 0.5 + t ** 2.1 * 17;
        const c = y % 24 < 12 ? '#ff6a4a' : '#ffd2b0';
        s.put(118 - half, y, c);
        s.put(118 + half, y, c);
        if (t > 0.18) {
            s.put(118 - half + 1, y, c);
            s.put(118 + half - 1, y, c);
        }
        const k = (y % 9) / 9;
        s.put(118 - half + k * half * 2, y, c, 0.8);
        s.put(118 + half - k * half * 2, y, c, 0.8);
    }
    s.rect(111, 78, 15, 4, '#fff0d8');
    s.rect(114, 54, 9, 3, '#fff0d8');
    s.glow(118, 74, 48, '#ff7a50', 0.42, 60);

    // Middle blocks
    for (const [x, w, top] of [
        [56, 26, 62],
        [80, 20, 80],
        [136, 22, 74],
        [156, 28, 58],
        [182, 22, 82],
        [262, 24, 70],
        [284, 30, 52],
        [313, 20, 78],
        [331, 27, 64],
        [357, 22, 84],
    ]) {
        block(s, rand, {
            x,
            w,
            top,
            base: 124,
            wall: ['#15163c', '#2a2456', '#513a72'],
            lit: ['#ffd58a', '#ffedc2', '#8fe0ff', '#ff9ec8'],
            chance: 0.5,
            gap: [4, 4],
            size: [2, 2],
            edge: '#6a58a8',
        });
        s.line(x + w / 2, top - 7, x + w / 2, top, '#322c60');
        s.put(x + w / 2, top - 8, '#ff4a5e');
        s.glow(x + w / 2, top - 8, 5, '#ff4a5e', 0.6);
    }
    neon(s, 292, 64, 'ゲ|ム', '#5af0ff', '#0d2440');
    neon(s, 164, 53, 'カラオケ', '#ff5fb0', '#3a1036');

    // Elevated line with a train
    s.rect(0, 107, W, 4, '#1a1638');
    s.rect(0, 107, W, 1, '#8a6cc0');
    for (let x = 8; x < W; x += 44) s.rect(x, 111, 6, 14, '#171332');
    for (let x = 92; x < 268; x++) {
        const car = (x - 92) % 44;
        if (car > 41) continue;
        for (let y = 97; y < 107; y++) {
            let c = y < 98 ? '#e8eefc' : '#a9b4d4';
            if (y > 99 && y < 103) c = car % 8 < 6 ? '#fff2c0' : '#5a628c';
            if (y === 104) c = '#4be08a';
            s.put(x, y, c);
        }
    }
    s.glow(272, 102, 22, '#fff2c0', 0.8, 8);

    // Tall buildings framing both sides
    block(s, rand, {
        x: -4,
        w: 40,
        top: 8,
        base: 126,
        wall: ['#0b0b26', '#191640', '#2c2250'],
        lit: ['#ffcf7a', '#ffe9b8', '#7fd6ff'],
        chance: 0.42,
        gap: [6, 6],
        size: [4, 3],
        edge: '#4b4288',
    });
    block(s, rand, {
        x: 35,
        w: 22,
        top: 44,
        base: 126,
        wall: ['#100f2e', '#221c4a'],
        lit: ['#ff9ac4', '#ffe0a0'],
        chance: 0.45,
        gap: [5, 5],
        size: [3, 2],
        edge: '#544a94',
    });
    block(s, rand, {
        x: 416,
        w: 38,
        top: 16,
        base: 126,
        wall: ['#0b0b26', '#191640', '#2c2250'],
        lit: ['#ffcf7a', '#8fe0ff', '#ffe9b8'],
        chance: 0.42,
        gap: [6, 6],
        size: [4, 3],
        edge: '#4b4288',
    });
    neon(s, 26, 50, 'ラ|メン', '#ffb03c', '#46160e');
    neon(s, 421, 40, 'カラオケ', '#b07bff', '#221050');

    // Wet street that mirrors the lights
    for (let y = 124; y < H; y++)
        for (let x = 0; x < W; x++) {
            const d = y - 124;
            const wave = Math.round(
                (noise(x / 9, y * 1.7) - 0.5) * (2 + d * 0.35)
            );
            const up = s.get(x + wave, 123 - d * 3.2);
            const base = ramp(d / 26, ['#4a3a6c', '#2c2850', '#1d1d40']);
            const shine = 0.4 + noise(x / 26, y / 3) * 0.35;
            s.put(
                x,
                y,
                base.map((v, n) => mix(v, up[n], shine))
            );
        }
    s.rect(0, 123, W, 1, '#c79ad8');
    s.rect(0, 124, W, 1, '#55457e');
    for (let k = 0; k < 9; k++)
        for (let y = 131; y < 147; y++) {
            const lean = (y - 131) * 0.55;
            for (let i = 0; i < 9 + (y - 131) * 0.25; i++) {
                const x = 152 + k * 17 + (k - 4) * lean * 0.55 + i;
                if (hash(Math.round(x), y) > 0.14) s.put(x, y, '#d9d4f2', 0.5);
            }
        }
    for (let i = 0; i < 190; i++) {
        const [x, y, l] = [rand() * W, rand() * 140, 3 + rand() * 5];
        for (let k = 0; k < l; k++) s.add(x - k * 0.3, y + k, '#bcd4ff', 0.2);
    }
    await s.save('tokyo');
}

// Reactors: a wide drum with a flared top, venting green light
function reactor(s, cx, base, size, haze) {
    const top = base - size * 1.35;
    for (let y = Math.round(top - 34); y < top; y++)
        for (let i = -size * 0.5; i <= size * 0.5; i++) {
            const t = (top - y) / 34;
            const wob = (fbm(cx + i / 6, y / 7) - 0.35) * 1.6;
            s.add(
                cx + i * (1 + t * 0.7),
                y,
                '#8dffb4',
                clamp((1 - t) * (1 - Math.abs(i / size) * 1.7) * wob) * 0.95
            );
        }
    for (let y = Math.round(top); y < base; y++) {
        const t = (y - top) / (base - top);
        const half =
            size *
            (t < 0.1
                ? 0.62
                : t < 0.5
                  ? 0.5 + (t - 0.1) * 0.3
                  : 0.62 + (t - 0.5) * 0.8);
        for (let i = -Math.round(half); i <= half; i++) {
            let l = 0.7 - (i / half) * 0.5 + (hash(i, y) - 0.5) * 0.1;
            if (Math.abs(i) % 6 === 3) l -= 0.2;
            if (y % 9 === 0) l += 0.2;
            let c = ramp(l, ['#0a1513', '#1f3831', '#4a6b5c', '#a7c4a0']);
            const slot = t > 0.2 && t < 0.42 && Math.abs(i) % 5 < 2;
            if (slot) c = color('#b9ffc4');
            s.put(
                cx + i,
                y,
                c.map((v, n) => mix(v, color('#6fb887')[n], slot ? 0 : haze))
            );
        }
    }
    s.glow(cx, top, size * 1.5, '#7dffa8', 0.8);
    s.glow(cx, top + size * 0.42, size, '#7dffa8', 0.4);
}

async function mako() {
    const s = stage();
    const rand = random(7);
    s.each((x, y) => {
        s.put(
            x,
            y,
            ramp(y / 124, [
                '#04100f',
                '#0a2220',
                '#15463c',
                '#2f7d5c',
                '#7fce8a',
                '#d6f5b0',
            ])
        );
        const n = fbm(x / 60 + 8, y / 17 + 4);
        s.put(
            x,
            y,
            ramp(y / 120, ['#10302c', '#3a705a', '#b4e2a0']),
            clamp((n - 0.46) * 3.6) * 0.75
        );
    });
    s.glow(214, 104, 230, '#7dffb0', 0.42, 74);
    const steel = (x, w, top, base, haze, seed) => {
        for (let y = top; y < base; y++)
            for (let i = 0; i < w; i++) {
                const side = i / w;
                let l = 0.75 - side * 0.65 + (hash(i + seed, y) - 0.5) * 0.1;
                if ((y + seed) % 8 === 0) l -= 0.25;
                if (i % 7 === 5) l -= 0.18;
                const c = ramp(l, ['#081512', '#16302b', '#2f5148', '#6a8f78']);
                s.put(
                    x + i,
                    y,
                    c.map((v, n) => mix(v, color('#6fb887')[n], haze))
                );
            }
    };
    const lights = (x, w, top, base, p, colors) => {
        for (let y = top + 3; y < base - 2; y += 4)
            for (let i = 2; i < w - 2; i += 3)
                if (rand() < p)
                    s.put(x + i, y, colors[Math.floor(rand() * colors.length)]);
    };
    for (let x = -4; x < W; ) {
        const w = 7 + Math.floor(rand() * 14);
        const top = Math.round(88 - rand() * 24);
        steel(x, w, top, 124, 0.5, x + 5);
        lights(x, w, top, 124, 0.25, ['#f4ffc0', '#c0ffd0']);
        x += w;
    }
    reactor(s, 60, 124, 34, 0.12);
    reactor(s, 312, 124, 26, 0.32);
    reactor(s, 430, 124, 36, 0.12);

    // Headquarters tower
    for (const [x, w, top] of [
        [176, 74, 88],
        [186, 54, 62],
        [195, 36, 34],
        [203, 20, 16],
    ]) {
        steel(x, w, top, 124, 0.06, x);
        lights(x, w, top, 124, 0.5, ['#ffe08a', '#fff4c0', '#b0ffd0']);
        s.rect(x, top, w, 1, '#b8d8b0');
    }
    for (let i = 0; i < 14; i++)
        s.put(213, 15 - i, i > 11 ? '#ff5a48' : '#4a6b5c');
    s.rect(206, 24, 14, 9, '#ff5140');
    s.rect(207, 25, 12, 7, '#5a100e');
    s.rect(209, 27, 8, 1, '#ffd0a0');
    s.rect(209, 29, 5, 1, '#ffd0a0');
    s.glow(213, 28, 26, '#ff5140', 0.45);
    for (const [x, lean] of [
        [190, -0.7],
        [237, 0.8],
    ])
        for (let y = 0; y < 84; y++)
            for (let k = -2 - (84 - y) / 14; k <= 2 + (84 - y) / 14; k++)
                s.add(x + lean * (84 - y) + k, y, '#d8ffc8', 0.05 + y / 500);

    // Pipes across the middle
    const pipe = (y, r, from, to) => {
        for (let x = from; x < to; x++)
            for (let k = -r; k <= r; k++) {
                const band = x % 34 < 3;
                s.put(
                    x,
                    y + k,
                    ramp(0.8 - (k + r) / (2 * r + 1) + (band ? 0.15 : 0), [
                        '#0c1512',
                        '#3a3a2c',
                        '#8a7448',
                        '#d8c07a',
                    ])
                );
            }
    };
    pipe(110, 3, 0, 178);
    pipe(116, 2, 0, W);
    pipe(108, 3, 250, W);
    for (const x of [30, 120, 268, 344, 402]) {
        s.rect(x, 104, 5, 20, '#1a2a24');
        s.rect(x, 104, 1, 20, '#7d9a78');
        s.put(x + 2, 102, '#ffb45a');
        s.glow(x + 2, 102, 11, '#ff9a3c', 0.7);
    }

    // Steel walkway
    for (let y = 122; y < H; y++)
        for (let x = 0; x < W; x++) {
            const d = y - 122;
            let l;
            if (d < 2) l = 0.95;
            else if (d < 7) l = (x + d) % 12 < 6 ? 0.85 : 0.12;
            else {
                const plate =
                    Math.abs((x - 225) / (0.6 + d / 30)) % 38 < 1.2 ||
                    d === 8 ||
                    d === 17;
                l =
                    0.5 +
                    d * 0.006 +
                    (fbm(x / 22, y / 5) - 0.5) * 0.6 -
                    (plate ? 0.35 : 0);
                if ((x + y * 2) % 8 === 0 && y % 3 === 0) l += 0.16;
            }
            const c =
                d > 1 && d < 7
                    ? ramp(l, ['#1b1a12', '#8a6420', '#eab840'])
                    : ramp(l, ['#0c1614', '#29403a', '#4f7265', '#9cc0a0']);
            s.put(x, y, c);
        }
    s.glow(214, 128, 170, '#8dffb4', 0.22, 26);
    for (let i = 0; i < 80; i++)
        s.add(rand() * W, 30 + rand() * 100, '#c8ffd0', 0.4 + rand() * 0.6);
    await s.save('mako');
}

async function forest() {
    const s = stage();
    const rand = random(23);
    s.each((x, y) => {
        const d = Math.hypot((x - 262) / 230, (y - 74) / 88);
        s.put(
            x,
            y,
            ramp(1 - d, [
                '#071536',
                '#0e2f62',
                '#1c62a0',
                '#4fb4d4',
                '#b0f0ee',
                '#f2fff6',
            ])
        );
        s.put(
            x,
            y,
            '#8fe0f0',
            clamp((fbm(x / 34, y / 12 + 5) - 0.5) * 2.4) * 0.3
        );
    });
    // Trees: a curved trunk that splits, drawn back to front
    const tree = (x, y, len, angle, width, tones, depth) => {
        let [cx, cy, a] = [x, y, angle];
        const bend = (rand() - 0.5) * 0.035;
        for (let i = 0; i < len; i++) {
            const w = width * (1 - (i / len) * 0.45);
            for (let k = -w; k <= w; k += 0.5) {
                const px = cx - Math.sin(a) * k;
                const py = cy + Math.cos(a) * k;
                const vein = noise(px / 2.2 + 40, py / 9);
                s.put(
                    px,
                    py,
                    ramp(
                        0.62 - (k / (w || 1)) * 0.42 + (vein - 0.5) * 0.5,
                        tones
                    )
                );
            }
            cx += Math.cos(a);
            cy += Math.sin(a);
            a += bend + (rand() - 0.5) * 0.05;
        }
        if (depth > 0) {
            const n = 2 + (rand() > 0.55 ? 1 : 0);
            for (let i = 0; i < n; i++)
                tree(
                    cx,
                    cy,
                    len * (0.55 + rand() * 0.2),
                    a + (i - (n - 1) / 2) * 0.85 + (rand() - 0.5) * 0.3,
                    width * 0.55,
                    tones,
                    depth - 1
                );
        } else leaves.push([cx, cy]);
    };
    let leaves = [];
    const canopy = (tones, size, count, light) => {
        for (const [cx, cy] of leaves)
            for (let i = 0; i < count; i++) {
                const a = rand() * Math.PI * 2;
                const r = Math.sqrt(rand()) * size;
                const [x, y] = [
                    cx + Math.cos(a) * r * 1.5,
                    cy + Math.sin(a) * r * 0.75,
                ];
                const l = 0.55 - (y - cy) / size / 1.7 + (rand() - 0.5) * 0.45;
                s.put(x, y, ramp(l, tones));
                s.put(x + 1, y, ramp(l - 0.1, tones));
                if (rand() < light) s.glow(x, y, 4, '#d8fff8', 0.8);
            }
        leaves = [];
    };
    for (const x of [30, 78, 128, 176, 222, 300, 346, 398, 440])
        tree(
            x + rand() * 14,
            122,
            36 + rand() * 12,
            -1.57 + (rand() - 0.5) * 0.2,
            2,
            ['#3f93bb', '#6cc3d8', '#a5e6ea'],
            2
        );
    canopy(['#3f93bb', '#74cddc', '#c2f6f0'], 11, 90, 0);
    s.glow(262, 96, 200, '#a8fff6', 0.4, 46);
    for (const [x, w] of [
        [96, 5],
        [186, 4],
        [330, 5],
        [420, 6],
    ])
        tree(
            x,
            126,
            40,
            -1.57 + (rand() - 0.5) * 0.3,
            w,
            ['#133a70', '#2a78ac', '#7ad4e4', '#e4fffb'],
            3
        );
    canopy(['#143f7c', '#2f86b8', '#79dbe2', '#e8fff6'], 11, 80, 0.012);

    // Light falling through the leaves
    for (let k = 0; k < 6; k++) {
        const from = 200 + k * 32 + rand() * 12;
        const wide = 5 + rand() * 9;
        for (let y = 0; y < 126; y++)
            for (let i = 0; i < wide; i++)
                s.add(
                    from - y * 0.42 + i,
                    y,
                    '#d8fff4',
                    0.12 *
                        (1 - y / 170) *
                        Math.sin(((i + 0.5) / wide) * Math.PI)
                );
    }

    // Still water
    for (let y = 119; y < 133; y++)
        for (let x = 0; x < W; x++) {
            const d = y - 119;
            const up = s.get(
                x + Math.round((noise(x / 10, y * 1.5) - 0.5) * 5),
                118 - d * 4
            );
            s.put(
                x,
                y,
                up.map((v, n) => mix(v, color('#4cc4dc')[n], 0.32))
            );
            if (noise(x / 11, y * 2.1) > 0.8) s.add(x, y, '#eafffb', 0.6);
        }
    // Bank with moss, roots and small crystals
    for (let x = 0; x < W; x++) {
        const top = Math.round(130 + noise(x / 26, 3) * 5 - (x > 300 ? 2 : 0));
        for (let y = top; y < H; y++) {
            const d = y - top;
            const l =
                (d < 2 ? 0.92 : 0.62 - d * 0.012) +
                (fbm(x / 9, y / 4) - 0.5) * 0.7;
            s.put(
                x,
                y,
                ramp(l, ['#0e2f5a', '#1f6690', '#46a7b4', '#9ce8cc', '#e8ffe0'])
            );
        }
        if (rand() < 0.5)
            for (let k = 0; k < 1 + rand() * 4; k++)
                s.put(
                    x + k * 0.3,
                    top - k,
                    ramp(0.4 + k / 6, ['#2f86a0', '#a8f4d8'])
                );
    }
    crystals(
        s,
        rand,
        [
            [58, 137, 15],
            [74, 139, 10],
            [142, 138, 9],
            [236, 139, 8],
            [436, 137, 14],
            [318, 138, 7],
        ],
        ['#2a62b0', '#5cc0e8', '#c4f8ff', '#ffffff'],
        '#8fe8ff'
    );

    // Dark trunks up close, arching over the scene
    tree(
        4,
        150,
        70,
        -1.35,
        11,
        ['#030a20', '#0a2148', '#1b4f86', '#5fb8dc'],
        2
    );
    canopy(['#061634', '#0f3a6e', '#2f86b8'], 16, 170, 0.01);
    tree(452, 60, 34, -2.6, 6, ['#030a20', '#0a2148', '#1b4f86', '#5fb8dc'], 2);
    canopy(['#061634', '#0f3a6e', '#2f86b8'], 13, 130, 0.01);
    for (let i = 0; i < 46; i++) {
        const [x, y] = [rand() * W, 26 + rand() * 104];
        s.glow(x, y, 2 + rand() * 4, rand() < 0.3 ? '#ffd8f4' : '#d8fff4', 0.8);
        s.put(x, y, '#ffffff');
    }
    await s.save('forest');
}

// Faceted crystals growing in a fan from one spot.
function crystals(s, rand, spots, tones, shine) {
    for (const [cx, base, size] of spots) {
        s.glow(cx, base - size * 0.5, size * 2.1, shine, 0.6);
        for (const k of [-2, 2, -1, 1, 0]) {
            const lean = k * 0.3 + (rand() - 0.5) * 0.16;
            const tall = size * (1.25 - Math.abs(k) * 0.24 + rand() * 0.25);
            const w = Math.max(1.2, size * 0.17);
            for (let i = 0; i < tall; i += 0.5) {
                const t = i / tall;
                const half =
                    t < 0.72
                        ? w * (0.8 + t * 0.4)
                        : w * 1.09 * (1 - (t - 0.72) / 0.28);
                for (let j = -half; j <= half; j += 0.5) {
                    const u = j / (half || 1);
                    const l =
                        (u < -0.55 ? 0.95 : u < 0.15 ? 0.66 : 0.24) +
                        t * 0.12 -
                        (1 - t) * 0.12;
                    s.put(
                        cx + k * w * 0.9 + lean * i + j,
                        base - i,
                        ramp(l, tones)
                    );
                }
            }
        }
    }
}

async function cave() {
    const s = stage();
    const rand = random(61);
    // Light at the far end, seen through the rock
    s.each((x, y) => {
        const d = Math.hypot((x - 236) / 200, (y - 66) / 84);
        s.put(
            x,
            y,
            ramp(1 - d, [
                '#0c0a24',
                '#1f1f52',
                '#33508e',
                '#4f9cc0',
                '#a6e8e0',
                '#fbffe8',
            ])
        );
    });
    const wall = (edgeTop, edgeBottom, tones, scale, haze) => {
        for (let x = 0; x < W; x++) {
            const [a, b] = [edgeTop(x), edgeBottom(x)];
            for (let y = 0; y < H; y++) {
                if (y > a && y < b) continue;
                const rim = Math.min(Math.abs(y - a), Math.abs(y - b));
                const ridge =
                    Math.abs(fbm(x / scale, y / (scale * 1.7) + scale) - 0.5) *
                    2;
                const facet = noise(
                    x / (scale * 0.35) + y / (scale * 0.9),
                    y / (scale * 0.7)
                );
                const l =
                    0.18 +
                    facet * 0.42 -
                    ridge * 0.35 +
                    Math.exp(-rim / 3.5) * 0.5;
                s.put(
                    x,
                    y,
                    ramp(l, tones).map((v, n) =>
                        mix(v, color('#5f9ec4')[n], haze)
                    )
                );
            }
        }
    };
    const spikes = (x, scale, seed) => {
        const cell = Math.floor(x / scale);
        const t = Math.abs((x / scale - cell) * 2 - 1);
        return (1 - t) ** 1.9 * hash(cell, seed);
    };
    wall(
        (x) =>
            26 -
            Math.cos((x - 236) / 62) * 16 +
            spikes(x, 13, 3) * 30 +
            noise(x / 7, 1) * 5,
        (x) =>
            108 +
            Math.cos((x - 236) / 70) * 9 -
            spikes(x, 17, 8) * 15 -
            noise(x / 9, 5) * 6,
        ['#25285e', '#3d5490', '#68a0c0', '#bfeee8'],
        26,
        0.32
    );
    // Waterfall into a glowing pool
    for (let y = 18; y < 116; y++)
        for (let x = 148; x < 172; x++) {
            const u = Math.abs(x - 160) / (9 + y / 40);
            if (u > 1) continue;
            const n = noise(x * 0.9, y / 13 + hash(x, 2) * 6);
            s.put(
                x,
                y,
                ramp(0.35 + n * 0.8 - u * 0.25, [
                    '#3f7cb8',
                    '#8ad4ec',
                    '#f4ffff',
                ]),
                0.92 - u * 0.3
            );
        }
    s.glow(160, 114, 44, '#d8fcff', 0.8, 15);
    // Ancient gate standing in the light
    const stoneTones = ['#1c2350', '#45598c', '#8fb4c4', '#eefce8'];
    const col = (x, w, top, base) => {
        for (let y = top; y < base; y++)
            for (let i = 0; i < w; i++) {
                let l = 0.85 - (i / w) * 0.7 + (hash(x + i, y) - 0.5) * 0.14;
                if (i % 3 === 2) l -= 0.14;
                if (y < top + 3 || y > base - 4) l += 0.2;
                s.put(x + i, y, ramp(l, stoneTones));
            }
    };
    for (const [x, top] of [
        [210, 52],
        [256, 52],
        [196, 74],
        [272, 66],
    ])
        col(x, 9, top, 114);
    for (let i = 0; i < 65; i++)
        for (let k = 0; k < 7; k++)
            s.put(
                205 + i,
                45 + k,
                ramp(
                    (k < 2 ? 0.95 : 0.55 - k * 0.05) +
                        (hash(i, k) - 0.5) * 0.2 -
                        (i % 11 === 0 ? 0.25 : 0),
                    stoneTones
                )
            );
    for (let a = 0; a < 200; a++) {
        const t = (a / 200) * Math.PI * 2;
        for (const [r, c] of [
            [13, '#e8ffff'],
            [12, '#6fd8f0'],
            [9, '#bff6ff'],
        ])
            s.put(237.5 + Math.cos(t) * r, 80 + Math.sin(t) * r, c);
    }
    s.glow(237, 80, 13, '#8ff4ff', 0.75);
    s.glow(237, 80, 54, '#a8fff4', 0.5);
    for (let k = 0; k < 5; k++)
        for (let y = 0; y < 116; y++)
            for (let i = 0; i < 9; i++)
                s.add(
                    196 + k * 27 + (y - 60) * 0.32 + i,
                    y,
                    '#f4ffd8',
                    0.1 * Math.sin(((i + 0.5) / 9) * Math.PI)
                );

    // Underground lake
    for (let y = 112; y < 134; y++)
        for (let x = 0; x < W; x++) {
            const d = y - 112;
            const up = s.get(
                x + Math.round((noise(x / 9, y * 1.6) - 0.5) * 6),
                111 - d * 3.4
            );
            s.put(
                x,
                y,
                up.map((v, n) => mix(v, color('#2a86b4')[n], 0.38))
            );
            if (noise(x / 10, y * 2.3 + 4) > 0.82) s.add(x, y, '#d8fff8', 0.6);
        }
    crystals(
        s,
        rand,
        [
            [104, 120, 20],
            [122, 122, 12],
            [306, 120, 17],
            [326, 122, 10],
        ],
        ['#4a2a9c', '#8a62e4', '#d6b8ff', '#ffffff'],
        '#b48cff'
    );

    // Dark rock framing the view
    wall(
        (x) =>
            5 +
            (Math.abs(x - 236) / 236) ** 3.2 * 74 +
            spikes(x, 19, 13) * 26 +
            noise(x / 6, 9) * 4,
        () => 400,
        ['#070716', '#151538', '#2f3568', '#6d8cc0'],
        20,
        0
    );
    for (let x = 0; x < W; x++) {
        const top = Math.round(
            131 + noise(x / 21, 7) * 4 - (Math.abs(x - 236) / 236) ** 6 * 26
        );
        for (let y = top; y < H; y++) {
            const d = y - top;
            const l =
                (d < 2 ? 0.95 : 0.58 - d * 0.01) +
                (fbm(x / 10, y / 4 + 3) - 0.5) * 0.9;
            s.put(
                x,
                y,
                ramp(l, ['#141636', '#343f74', '#6480a8', '#a8cccc', '#e8fbe4'])
            );
        }
    }
    crystals(
        s,
        rand,
        [
            [34, 130, 26],
            [58, 137, 15],
            [424, 132, 22],
            [442, 128, 15],
            [186, 140, 7],
        ],
        ['#1c4aa4', '#38a4dc', '#a8f4ff', '#ffffff'],
        '#6fe4ff'
    );
    for (let i = 0; i < 40; i++) {
        const [x, y] = [40 + rand() * 370, 24 + rand() * 104];
        s.glow(x, y, 2 + rand() * 3, '#c8fff4', 0.7);
    }
    await s.save('cave');
}

// The same city by daylight. Each look sets the light and the colors.
const LOOKS = {
    day: {
        sky: ['#1f6fc4', '#3f94dc', '#7cc0ee', '#bfe4f6', '#eef8f4'],
        cloud: ['#8fb4d4', '#c4dcec', '#f4faff', '#ffffff'],
        cover: 0.5,
        sun: [330, 22, '#fffbe0', 0.5],
        haze: '#cfe8f2',
        far: ['#8fb4cc', '#a9cadb', '#c6dfe6'],
        walls: [
            ['#f4f0e4', '#d8d6cc', '#a9b0b4'],
            ['#7fb0cc', '#5a8fb4', '#3f6c94'],
            ['#d9a183', '#bb7c62', '#8a5648'],
            ['#c3cdd4', '#98a8b4', '#6c7f90'],
        ],
        glass: ['#2f5c86', '#4a86b0', '#a8dcf4', '#e8fbff'],
        near: ['#5a7690', '#48627e', '#364c68'],
        tower: ['#e8472e', '#fff4ea'],
        citadel: ['#dfeaf2', '#9fbcd4', '#5f86ac'],
        neon: 0.1,
        rail: ['#e4e4dc', '#8c98a0', '#5f6c78'],
        road: ['#8d959c', '#767f88', '#666f7a'],
        walk: '#d9d2c0',
        stripe: '#ffffff',
        tree: ['#1f5a3a', '#3f8c48', '#86c45c', '#d4ec90'],
    },
    sunset: {
        sky: ['#3a4f9a', '#7a6cb4', '#d88aa0', '#f8ae78', '#ffd98c', '#fff2c0'],
        cloud: ['#8a5a94', '#d87a88', '#ffb47c', '#fff0c0'],
        cover: 0.47,
        sun: [196, 88, '#fff0b0', 1],
        haze: '#ffcf94',
        far: ['#b07a9c', '#d8938e', '#f4b88c'],
        walls: [
            ['#f0b088', '#c07c78', '#7c5478'],
            ['#8a78ac', '#6a5a94', '#4a4478'],
            ['#d8805c', '#a85a58', '#6c4060'],
            ['#c8949c', '#94708c', '#5f5078'],
        ],
        glass: ['#4c4478', '#ffd890', '#ffe9b4', '#ffb070'],
        near: ['#6a5588', '#554674', '#3f365f'],
        tower: ['#f0502c', '#ffe8c4'],
        citadel: ['#ffd8b0', '#c8909c', '#6c5a8c'],
        neon: 0.3,
        rail: ['#ffdca4', '#94708c', '#5a4a70'],
        road: ['#a8808c', '#8a6a80', '#705874'],
        walk: '#f4c490',
        stripe: '#ffeccc',
        tree: ['#4a3a5c', '#7c5a58', '#c08850', '#ffd080'],
    },
    neo: {
        sky: ['#0a2c30', '#13483f', '#23705a', '#54ae7c', '#a8e89c', '#e6ffc4'],
        cloud: ['#10383a', '#1d5a4e', '#3f8f70', '#8fd49a'],
        cover: 0.5,
        sun: [262, 104, '#a4ffb8', 0.8],
        haze: '#74cc94',
        far: ['#3f8a70', '#58a884', '#8ad49c'],
        walls: [
            ['#3c7064', '#275048', '#163630'],
            ['#2c646c', '#1c444c', '#102c34'],
            ['#7c5a42', '#543e32', '#2e2822'],
            ['#4e7a68', '#345a4e', '#1c3c36'],
        ],
        glass: ['#14342f', '#1f4c42', '#ffe6a0', '#fff6cc'],
        lit: ['#ffe08a', '#fff2bc', '#a4ffd4', '#ffa8c8'],
        near: ['#1c3e3a', '#142e2c', '#0c2020'],
        tower: ['#ff5c3c', '#ffdcb0'],
        citadel: ['#3e7c74', '#275852', '#163834'],
        beam: ['#7dffa8', '#f0ffe0'],
        neon: 0.5,
        rail: ['#cdeeb4', '#40645a', '#20403a'],
        road: ['#6c9484', '#527a6c', '#406458'],
        walk: '#9cc4a4',
        stripe: '#e0f8d4',
    },
    blossom: {
        sky: ['#6fb0e4', '#98cbee', '#c4e0f2', '#f4dce4', '#fff0e8'],
        cloud: ['#b4bcdc', '#e4d4e8', '#fff4f4', '#ffffff'],
        cover: 0.48,
        sun: [120, 40, '#fff4e4', 0.55],
        haze: '#f8dfe6',
        far: ['#a4b4d4', '#bcc4dc', '#dcd4e2'],
        walls: [
            ['#fbf2ec', '#e2d4d8', '#aea8bc'],
            ['#94bcd8', '#6c98c0', '#5078a4'],
            ['#ecb4a4', '#cc8c8c', '#98687c'],
            ['#d0d4e2', '#a8b0c8', '#7c88a8'],
        ],
        glass: ['#486c9c', '#6c9cc4', '#c0e4f8', '#fff8f4'],
        near: ['#7488ac', '#5f7298', '#4c5c82'],
        tower: ['#ec5440', '#fff6f0'],
        citadel: ['#f4f0f8', '#b4c4e0', '#7c94c0'],
        neon: 0.12,
        rail: ['#f8ecec', '#a0a4bc', '#6f7894'],
        road: ['#a4a4b4', '#8c8ea2', '#7a7e94'],
        walk: '#efdcd4',
        stripe: '#ffffff',
        tree: ['#b4547c', '#e484a4', '#ffb8cc', '#fff0f4'],
        petals: true,
    },
};

async function city(name) {
    const look = LOOKS[name];
    const s = stage();
    const rand = random(41);
    const pick = (list) => list[Math.floor(rand() * list.length)];
    const [sunX, sunY, sunColor, sunPower] = look.sun;
    s.each((x, y) => s.put(x, y, ramp(y / 118, look.sky)));
    s.glow(sunX, sunY, 150, sunColor, sunPower * 0.8, 90);
    if (name === 'sunset')
        for (let y = -15; y <= 15; y++)
            for (let x = -15; x <= 15; x++)
                if (Math.hypot(x, y) < 14.5)
                    s.put(sunX + x, sunY + y, '#fffbe4');
    s.each((x, y) => {
        const at = (dx, dy) => fbm((x + dx) / 62 + 2, (y + dy) / 27 + 6);
        const n = at(0, 0);
        const cover = clamp((n - look.cover) * 13) * clamp(1.35 - y / 110);
        const toSun = Math.sign(sunX - x) * 3;
        s.put(
            x,
            y,
            ramp(0.55 + (n - at(toSun, sunY > 60 ? 4 : -5)) * 6, look.cloud),
            cover * 0.95
        );
    });

    // A building with a lit side, a shaded side and rows of windows.
    const building = (
        x,
        w,
        top,
        wall,
        {
            haze = 0,
            gap = [4, 4],
            size = [2, 2],
            bands = false,
            base = 124,
        } = {}
    ) => {
        const fog = (c) =>
            color(c).map((v, n) => mix(v, color(look.haze)[n], haze));
        const side = Math.max(2, Math.round(w * 0.26));
        const litLeft = sunX < x + w / 2;
        for (let y = top; y < base; y++)
            for (let i = 0; i < w; i++) {
                const shade = litLeft ? i >= w - side : i < side;
                const t = (y - top) / (base - top);
                s.put(
                    x + i,
                    y,
                    fog(ramp((shade ? 0.62 : 0.05) + t * 0.32, wall))
                );
            }
        for (let i = 0; i < w; i++)
            s.put(
                x + i,
                top,
                fog(ramp(look.lit ? 0.6 : 0.25, ['#ffffff', wall[0]]))
            );
        for (let y = top + 3; y < base - 2; y += gap[1])
            for (let i = 2; i <= w - 2 - size[0]; i += gap[0]) {
                const sheen = clamp(
                    1.05 - Math.abs(((i + (y - top) * 0.7) % 40) - 14) / 9
                );
                if (look.lit) {
                    const on = rand() < 0.48;
                    const tone = on ? pick(look.lit) : fog(look.glass[0]);
                    const strength = on ? 0.6 + rand() * 0.4 : 0.7;
                    const wide = bands ? gap[0] : size[0];
                    s.rect(x + i, y, wide, size[1], tone, strength);
                    continue;
                }
                const c =
                    rand() < 0.1
                        ? look.glass[2]
                        : ramp(0.12 + sheen * 0.6 + rand() * 0.22, look.glass);
                s.rect(
                    x + i,
                    y,
                    bands ? gap[0] : size[0],
                    size[1],
                    fog(c),
                    0.9
                );
            }
    };

    for (let x = -6; x < W; ) {
        const w = 8 + Math.floor(rand() * 13);
        building(x, w, Math.round(76 - rand() * 28), look.far, {
            haze: 0.45,
            gap: [3, 4],
            size: [1, 2],
        });
        x += w - 1;
    }
    if (look.lit) reactor(s, 196, 124, 20, 0.34);
    // Citadel
    for (const [x, w, top] of [
        [216, 11, 40],
        [246, 11, 40],
        [225, 10, 22],
        [238, 10, 22],
    ]) {
        building(x, w, top, look.citadel, {
            haze: 0.08,
            gap: [3, 3],
            size: [2, 2],
        });
        for (let i = 1; i < 10; i++)
            s.put(x + Math.floor(w / 2), top - i, look.citadel[i > 6 ? 0 : 2]);
    }
    for (let y = 30; y < 122; y++)
        for (let i = 0; i < 3; i++)
            s.put(
                235 + i,
                y,
                look.beam ? look.beam[i % 2] : i === 1 ? '#e8fdff' : '#8fdcf4'
            );
    for (let i = 0; i <= 5; i++)
        for (let k = -i; k <= i; k++) {
            s.put(
                236 + k,
                18 + i,
                ramp(0.5 - k / 10, ['#ffffff', '#8fe4ff', '#4a9cdc'])
            );
            s.put(
                236 + k,
                29 - i,
                ramp(0.6 - k / 10, ['#ffffff', '#8fe4ff', '#4a9cdc'])
            );
        }
    s.glow(236, 24, 18, '#c8f6ff', 0.7);

    // Red lattice tower
    for (let y = 18; y < 122; y++) {
        const t = (y - 18) / 104;
        const half = 0.6 + t ** 2.1 * 18;
        const c = look.tower[y % 26 < 15 ? 0 : 1];
        const dark = ramp(0.35, [c, '#5a2434']);
        for (const e of [0, 1]) {
            if (e && t < 0.18) continue;
            s.put(118 - half + e, y, c);
            s.put(118 + half - e, y, dark);
        }
        const k = (y % 9) / 9;
        s.put(118 - half + k * half * 2, y, c);
        s.put(118 + half - k * half * 2, y, dark);
    }
    s.rect(110, 77, 17, 5, look.tower[1]);
    s.rect(110, 79, 17, 1, look.glass[0]);
    s.rect(110, 82, 17, 1, '#7a3a44');
    s.rect(114, 52, 9, 3, look.tower[1]);

    const mid = [
        [56, 26, 62, 3],
        [80, 20, 80, 2],
        [136, 22, 74, 1],
        [156, 28, 46, 0],
        [182, 22, 82, 2],
        [262, 24, 70, 3],
        [284, 30, 50, 1],
        [313, 20, 78, 2],
        [331, 27, 62, 0],
        [357, 22, 80, 3],
        [376, 24, 70, 1],
        [398, 20, 84, 2],
    ];
    if (look.lit) {
        reactor(s, 341, 124, 35, 0);
        s.glow(341, 70, 40, '#a8ffb8', 0.75, 50);
        s.glow(341, 92, 26, '#7dffa8', 0.55);
        for (let y = 0; y < 30; y++)
            for (let k = -9; k <= 9; k++) {
                const edge = (1 - Math.abs(k) / 10) ** 2;
                s.add(236 + k, y, look.beam[0], edge * (0.15 + y / 55));
            }
    }
    for (const [x, w, top, k] of mid) {
        if (look.lit && [182, 313, 331, 357].includes(x)) continue;
        building(x, w, top, look.walls[k], { haze: 0.06, bands: k === 1 });
        // Rooftop tanks, railings and aerials
        const at = x + 3 + Math.floor(rand() * (w - 12));
        s.rect(at, top - 4, 7, 4, look.walls[k][1]);
        s.rect(at, top - 4, 7, 1, look.walls[k][0]);
        s.rect(at + 5, top - 3, 2, 3, look.walls[k][2]);
        s.line(x + w - 4, top - 8, x + w - 4, top - 1, look.near[2]);
        s.put(x + w - 4, top - 8, '#ff5a4e');
    }
    const sign = (x, y, word, c, back) => {
        neon(s, x, y, word, c, back, look.neon);
    };
    sign(164, 50, 'カラオケ', '#ff6fae', '#8c1f58');
    sign(293, 58, 'ゲ|ム', '#6cf0ff', '#125a80');

    // Trees along the street, behind the railway
    const bush = (cx, cy, r) => {
        for (let i = 0; i < r * r * 14; i++) {
            const a = rand() * Math.PI * 2;
            const d = Math.sqrt(rand()) * r;
            const [dx, dy] = [Math.cos(a) * d * 1.25, Math.sin(a) * d * 0.85];
            s.put(
                cx + dx,
                cy + dy,
                ramp(
                    0.5 -
                        (dy / r) * 0.45 +
                        ((sunX > cx ? dx : -dx) / r) * 0.15 +
                        (rand() - 0.5) * 0.4,
                    look.tree
                )
            );
        }
    };

    // Elevated line with a train
    s.rect(0, 107, W, 1, look.rail[0]);
    s.rect(0, 108, W, 4, look.rail[1]);
    s.rect(0, 112, W, 1, look.rail[2]);
    for (let x = 8; x < W; x += 44) {
        s.rect(x, 113, 6, 11, look.rail[1]);
        s.rect(x + 4, 113, 2, 11, look.rail[2]);
    }
    // Overhead wires
    for (let x = 30; x < W; x += 44) {
        s.rect(x, 85, 1, 22, look.rail[2]);
        s.rect(x - 4, 87, 9, 1, look.rail[2]);
    }
    for (let x = 0; x < W; x++) s.put(x, 89, look.rail[2], 0.7);
    // Bullet train: smooth cars and a long nose sloping down to the rail
    const nose = 218;
    for (let x = 50; x <= nose + 46; x++) {
        const u = Math.max(0, (x - nose) / 46);
        const top = Math.round(93 + 11 * u ** 1.55);
        for (let y = top; y < 107; y++) {
            let c = ramp((y - 93) / 13, ['#ffffff', '#f2f7fb', '#b4c4d2']);
            if (y === 101 || y === 102) c = '#1f5fd8';
            if (y === 104 && x < nose + 30) c = '#1f5fd8';
            if (y === 106) c = '#34424e';
            s.put(x, y, c);
        }
        const car = (x - 50) % 56;
        if (x < nose - 4 && car > 3 && car < 52 && x % 4 < 2)
            s.rect(x, 96, 1, 3, look.lit ? '#ffdf8c' : '#2c4a68');
        if (x < nose - 4 && car === 55) s.rect(x, 93, 1, 14, '#7f92a2');
    }
    for (let i = 0; i < 11; i++)
        s.rect(
            nose + 9 + i,
            95 + Math.round(i * 0.22),
            1,
            3,
            i < 2 ? '#5f7f98' : '#16283a'
        );
    s.rect(nose + 36, 103, 4, 1, '#fff6c0');
    s.glow(nose + 46, 104, 24, '#fff2b8', look.lit ? 0.8 : 0.3, 7);
    if (look.lit) {
        // Pipes and lamps under the railway instead of trees
        const rust = ['#1a1c16', '#54452c', '#a4804a', '#ecd088'];
        for (const [y, r] of [
            [114, 2],
            [120, 1],
        ])
            for (let x = 0; x < W; x++)
                for (let k = -r; k <= r; k++) {
                    const band = x % 34 < 3 ? 0.2 : 0;
                    s.put(
                        x,
                        y + k,
                        ramp(0.8 - (k + r) / (2 * r + 1) + band, rust)
                    );
                }
        for (let x = 62; x < 416; x += 44) {
            s.rect(x, 112, 2, 13, '#142a28');
            s.rect(x - 1, 110, 4, 3, '#fff0b0');
            s.glow(x + 0.5, 111, 13, '#ffb050', 0.75);
        }
    }
    for (let x = 14; x < 420 && look.tree; x += 24 + rand() * 16) {
        if (x > 150 && x < 330 && !look.petals) continue;
        s.rect(Math.round(x), 116, 2, 9, look.petals ? '#6c4a50' : '#5a4438');
        bush(x + 1, 114, 6 + rand() * 3);
    }

    // Tall buildings framing both sides
    building(-4, 40, 6, look.near, { gap: [6, 6], size: [4, 4] });
    building(35, 22, 42, look.walls[2], { gap: [5, 5], size: [3, 3] });
    building(416, 38, 14, look.near, { gap: [6, 6], size: [4, 4] });
    sign(26, 46, 'ラ|メン', '#ffc45c', '#b03820');
    sign(421, 36, 'カラオケ', '#d4a8ff', '#5a2f98');
    // Striped shop awnings
    for (const [x, w, c] of [
        [0, 34, '#d84a3c'],
        [37, 19, '#3c8c6c'],
        [418, 32, '#3c6cb4'],
    ]) {
        s.rect(x, 116, w, 8, look.glass[0]);
        s.rect(x + 2, 117, w - 4, 6, look.glass[2], 0.7);
        for (let i = 0; i < w; i++)
            for (let k = 0; k < 4; k++)
                s.put(x + i, 112 + k, i % 6 < 3 ? c : '#fff6e8');
    }
    // Side trees up close
    if (look.petals)
        for (const [x, y, r] of [
            [2, 92, 17],
            [22, 100, 11],
            [446, 88, 17],
            [428, 98, 10],
        ])
            bush(x, y, r);

    // Pavement, curb, then the road with a crossing
    for (let y = 124; y < H; y++)
        for (let x = 0; x < W; x++) {
            const d = y - 124;
            const grit =
                (hash(x, y) - 0.5) * 0.12 + (fbm(x / 30, y / 7) - 0.5) * 0.3;
            if (d < 5) {
                const tile = (x + d * 2) % 12 === 0 || d === 2;
                s.put(
                    x,
                    y,
                    ramp(0.3 + grit + (tile ? 0.35 : 0), [
                        look.walk,
                        look.road[2],
                    ])
                );
            } else if (d < 7) s.put(x, y, d === 5 ? '#f4f0e8' : look.road[2]);
            else
                s.put(
                    x,
                    y,
                    ramp(0.3 + grit * 2 + (d === 7 ? 0.6 : 0), look.road)
                );
        }
    for (let k = 0; k < 9; k++)
        for (let y = 133; y < 148; y++) {
            const lean = (y - 133) * 0.55;
            for (let i = 0; i < 9 + (y - 133) * 0.25; i++) {
                const x = Math.round(152 + k * 17 + (k - 4) * lean * 0.55 + i);
                if (hash(x, y) > 0.07) s.put(x, y, look.stripe, 0.88);
            }
        }
    if (look.lit) {
        // Signs and mako light spilling onto the road, then drifting sparks
        for (const [x, c] of [
            [31, '#ffb03c'],
            [169, '#ff6fae'],
            [298, '#6cf0ff'],
            [341, '#8dffb4'],
            [426, '#c08cff'],
        ])
            s.glow(x, 136, 46, c, 0.42, 15);
        for (let i = 0; i < 70; i++) {
            const [x, y] = [rand() * W, 40 + rand() * 96];
            s.add(x, y, '#d0ffd0', 0.9);
            if (rand() < 0.3) s.glow(x, y, 3, '#8dffb4', 0.7);
        }
    }
    if (name === 'sunset') s.glow(sunX, 112, 210, '#ffd890', 0.4, 44);
    if (look.petals)
        for (let i = 0; i < 110; i++) {
            const [x, y] = [rand() * W, rand() * H];
            const c = pick(['#ffc4d8', '#ff9cbc', '#fff0f6']);
            s.put(x, y, c);
            if (rand() < 0.6) s.put(x + 1, y + (rand() < 0.5 ? 0 : 1), c);
        }
    await s.save(name, 12);
}

const day = () => city('day');
const sunset = () => city('sunset');
const blossom = () => city('blossom');

const neo = () => city('neo');

const all = { neo, day, sunset, blossom, tokyo, mako, forest, cave };
const wanted = process.argv.slice(2);
await Promise.all(
    (wanted.length ? wanted : ['neo']).map((name) => all[name]())
);
