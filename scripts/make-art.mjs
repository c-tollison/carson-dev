// Draws the header scene, the menu textures and the grain.
// Run with `node scripts/make-art.mjs` after changing anything here.
import sharp from 'sharp';

const OUT = 'src/assets/art';

function random(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
};
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const rgb = (hex) =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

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

async function skyCity() {
    const [width, height] = [450, 150];
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const image = new Float32Array(width * height * 3);
    const rand = random(17);
    const put = (px, py, color, alpha = 1) => {
        const [x, y] = [Math.round(px), Math.round(py)];
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const at = (y * width + x) * 3;
        const c = typeof color === 'string' ? rgb(color) : color;
        for (let n = 0; n < 3; n++)
            image[at + n] = mix(image[at + n], c[n], alpha);
    };
    const ramp = (t, colors) => {
        const at = Math.min(Math.max(t || 0, 0), 0.9999) * (colors.length - 1);
        return blend(
            colors[Math.floor(at)],
            colors[Math.floor(at) + 1],
            at % 1
        );
    };

    // Storm-teal sky with painted clouds, glowing near the skyline.
    const sky = [
        '#0c2a3c',
        '#174a5e',
        '#2f7384',
        '#6fa3a3',
        '#cfcfa8',
        '#f0dba4',
    ];
    const puff = ['#28505e', '#5d8588', '#a9b8a6', '#e6dfc0', '#fff8e2'];
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            put(x, y, ramp(y / 118, sky));
            const n = cloudy(x + y * 0.5, y * 1.9, 512, 512, 128, 5);
            const above = cloudy(
                x + y * 0.5 + 5,
                y * 1.9 + 9,
                512,
                512,
                128,
                5
            );
            const cover = Math.min(1, Math.max(0, (n - 0.46) * 7));
            put(
                x,
                y,
                ramp(0.45 + (n - above) * 5 + y / 330, puff),
                cover * 0.92
            );
        }
    }

    // A building from a list of [height from 0 to 1, half width] points.
    const tower = (cx, base, top, shape, colors, haze, seed) => {
        for (let y = top; y <= base; y++) {
            const t = (base - y) / (base - top);
            let i = 0;
            while (i < shape.length - 2 && shape[i + 1][0] < t) i++;
            const [a, b] = [shape[i], shape[i + 1]];
            const half = mix(
                a[1],
                b[1],
                Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1)))
            );
            for (let x = -Math.round(half); x <= Math.round(half); x++) {
                const side = half ? x / half : 0;
                let light =
                    0.72 - side * 0.42 + (hash(x + seed, y) - 0.5) * 0.14;
                if (half > 3 && Math.abs(x) % 4 === 2 && (y + seed) % 9 > 2)
                    light -= 0.3;
                if ((y + seed * 3) % 13 === 0) light += 0.3;
                if ((y + seed * 3) % 13 === 1) light -= 0.25;
                const color = ramp(light, colors);
                const fog = Math.min(0.94, haze + (y / base) ** 6 * 0.35);
                put(
                    cx + x,
                    y,
                    color.map((c, n) => mix(c, rgb('#d9d2ac')[n], fog))
                );
            }
        }
    };
    const ivory = ['#4b4438', '#8d7b58', '#cdb784', '#f3e6bd', '#fffbe8'];
    const slate = ['#2b3a42', '#4d626a', '#84958f', '#c3c5ab', '#ece6c8'];
    const brass = ['#43281a', '#7f4e25', '#c08638', '#eac56c', '#fff0b4'];

    for (let x = -4; x < width; x += 5 + rand() * 9) {
        const top = 84 - rand() * 26 - Math.sin((x / width) * Math.PI) * 16;
        const w = 2 + rand() * 4;
        tower(
            x,
            122,
            Math.round(top),
            [
                [0, w],
                [0.6, w],
                [0.62, w * 0.7],
                [0.85, w * 0.6],
                [1, 0],
            ],
            slate,
            0.62,
            Math.floor(rand() * 40)
        );
    }
    for (const [x, top, w, seed] of [
        [92, 58, 7, 3],
        [118, 44, 5, 9],
        [146, 66, 8, 14],
        [262, 40, 6, 21],
        [284, 60, 9, 27],
        [306, 50, 5, 33],
        [352, 62, 7, 8],
        [392, 46, 6, 12],
        [430, 64, 9, 19],
    ]) {
        tower(
            x,
            122,
            top,
            [
                [0, w],
                [0.45, w],
                [0.47, w * 0.75],
                [0.7, w * 0.7],
                [0.73, w * 0.45],
                [0.88, w * 0.3],
                [1, 0],
            ],
            seed % 2 ? ivory : slate,
            0.3,
            seed
        );
    }
    // The forked brass tower.
    tower(
        170,
        122,
        62,
        [
            [0, 6],
            [0.4, 5],
            [0.55, 9],
            [0.8, 10],
            [1, 10],
        ],
        brass,
        0.08,
        4
    );
    for (let y = 58; y < 78; y++)
        for (let x = -5 + (y - 58) / 4; x <= 5 - (y - 58) / 4; x++)
            put(170 + x, y, ramp(0.5, ['#b9c3ae', '#d9d2ac']));
    // The great palace spire.
    tower(
        214,
        122,
        2,
        [
            [0, 19],
            [0.16, 16],
            [0.2, 11],
            [0.34, 13],
            [0.55, 15],
            [0.62, 9],
            [0.7, 6],
            [0.8, 3.4],
            [0.9, 1.6],
            [1, 0],
        ],
        ivory,
        0.02,
        6
    );
    tower(
        228,
        86,
        24,
        [
            [0, 5],
            [0.5, 6],
            [0.7, 3],
            [1, 0],
        ],
        brass,
        0.05,
        11
    );
    tower(
        200,
        90,
        38,
        [
            [0, 4],
            [0.6, 4],
            [1, 0],
        ],
        ivory,
        0.05,
        2
    );
    for (let a = 0; a < 90; a++) {
        const angle = (a / 90) * Math.PI * 2;
        for (const [r, c] of [
            [8, '#7a5a2a'],
            [7, '#ffe9a6'],
            [4, '#8a6428'],
        ])
            put(214 + Math.cos(angle) * r, 64 + Math.sin(angle) * r, c);
    }
    for (let y = -2; y <= 2; y++)
        for (let x = -2; x <= 2; x++)
            if (Math.hypot(x, y) < 2.4) put(214 + x, 64 + y, '#5fc7d4');

    // Curved viaduct with arches.
    for (let x = 40; x < 400; x++) {
        const y = 103 + ((x - 220) / 180) ** 2 * 7;
        for (let i = 0; i < 4; i++)
            put(x, y + i, ['#f4e3b0', '#b08a58', '#7a5a3c', '#4d3b30'][i]);
        if (x % 18 < 4)
            for (let i = 4; i < 22; i++)
                put(x, y + i, x % 18 === 0 ? '#c9ab78' : '#6d5540');
    }

    // Airships: a long hull with ribs, deck towers, swept fins and engines.
    const airship = (cx, cy, size, dir, haze) => {
        const fog = (c) => c.map((v, n) => mix(v, rgb('#8fb0ae')[n], haze));
        const hull = ['#1f3044', '#3c5c74', '#7d98a0', '#d5cfae', '#fff6d8'];
        for (let k = 0; k < 4; k++) {
            for (let i = 0; i < size * 0.8; i++) {
                const x = cx - dir * (size * (0.35 + k * 0.13) + i);
                const y = cy + (k % 2 ? 1 : -1) * i * (0.16 + k * 0.09);
                put(x, y, fog(rgb(i % 5 ? '#c9a35a' : '#5a4126')));
                if (i < size * 0.55) put(x, y + 1, fog(rgb('#3a5268')));
            }
        }
        for (let x = -size; x <= size; x++) {
            const u = x / size;
            const thick =
                size * 0.17 * (1 - Math.abs(u) ** 2.4) * (u > 0 ? 1 : 0.85) +
                0.6;
            for (let y = -thick * 0.8; y <= thick * 1.25; y++) {
                const light =
                    0.62 -
                    (y / thick) * 0.42 +
                    (Math.abs(x) % 6 === 0 ? -0.22 : 0) +
                    (hash(x, Math.round(y)) - 0.5) * 0.12;
                put(cx + x * dir, cy + y, fog(ramp(light, hull)));
            }
            if (Math.abs(u) < 0.8)
                put(cx + x * dir, cy, fog(rgb(x % 4 ? '#c08a3c' : '#ffe29a')));
        }
        for (let k = -3; k <= 3; k++) {
            const h = size * (0.24 - Math.abs(k) * 0.035);
            const at = cx + dir * (k * size * 0.13 - size * 0.1);
            for (let y = 0; y < h; y++)
                for (let i = 0; i <= (h - y) / 4; i++)
                    put(
                        at + i,
                        cy - size * 0.12 - y,
                        fog(
                            ramp(0.85 - i * 0.2, [
                                '#43322a',
                                '#96774a',
                                '#efdda8',
                            ])
                        )
                    );
        }
        for (let i = 0; i < size * 0.5; i++)
            put(
                cx - dir * (size + i),
                cy + 1,
                '#a9f2ff',
                (1 - i / (size * 0.5)) * 0.8
            );
    };
    airship(84, 34, 50, 1, 0.06);
    airship(300, 24, 21, -1, 0.25);
    airship(268, 14, 10, -1, 0.45);
    airship(420, 40, 14, -1, 0.35);
    airship(152, 20, 7, 1, 0.5);

    // Stone terrace: parapet, then sandy paving.
    for (let x = 0; x < width; x++) {
        for (let y = 119; y < height; y++) {
            const grit = (hash(x, y) - 0.5) * 0.2;
            if (y < 129) {
                const row = y - 119;
                const post = x % 46 < 7;
                let light = post ? 0.75 - (x % 46) / 14 : 0.45;
                if (row < 2) light = 0.95;
                if (row === 2) light = 0.12;
                if (!post && row > 2 && row < 8 && x % 6 < 3) light = 0.05;
                put(
                    x,
                    y,
                    ramp(light + grit, [
                        '#3b2219',
                        '#7a4a2c',
                        '#b57c44',
                        '#e6bd78',
                        '#fbe5ae',
                    ])
                );
            } else {
                const depth = (y - 128) / 22;
                const seam =
                    Math.abs(((x - 225) / (0.45 + depth)) % 34) < 1.1 ||
                    [130, 134, 140, 148].includes(y);
                const shade =
                    0.62 +
                    depth * 0.14 +
                    (cloudy(x, y * 3, 512, 512, 64, 21) - 0.5) * 0.7 +
                    grit;
                put(
                    x,
                    y,
                    ramp(seam ? shade - 0.3 : shade, [
                        '#5a3a24',
                        '#9a6c3e',
                        '#d1a263',
                        '#efcf92',
                        '#fdeac0',
                    ])
                );
            }
        }
    }
    // A domed lookout and hanging greenery on the left.
    tower(
        30,
        128,
        92,
        [
            [0, 13],
            [0.55, 12],
            [0.6, 15],
            [0.66, 15],
            [1, 9],
        ],
        brass,
        0,
        5
    );
    for (let y = 0; y < 12; y++) {
        const half = Math.sqrt(1 - (y / 12) ** 2) * 14;
        for (let x = -half; x <= half; x++)
            put(
                30 + x,
                94 - y,
                ramp(
                    0.75 -
                        x / half / 2.4 -
                        (Math.round(x) % 5 === 0 ? 0.25 : 0),
                    ['#6a3a14', '#b8761c', '#f0b52e', '#ffe98a']
                )
            );
    }
    for (let y = 0; y < 10; y++) put(30, 82 - y, y > 7 ? '#fff3b0' : '#8a5a22');
    for (let i = 0; i < 900; i++) {
        const [u, v] = [rand() ** 1.7, rand()];
        const [x, y] = [u * 46 - 3, v * (74 - u * 62)];
        const light = 0.3 + rand() * 0.5 - v * 0.2;
        const leaf = ramp(light, [
            '#0d211c',
            '#1e4030',
            '#40663a',
            '#7d9350',
            '#8a7ba6',
        ]);
        for (const [dx, dy] of [
            [0, 0],
            [1, 0],
            [0, 1],
        ])
            put(x + dx, y + dy, leaf);
    }

    // Cut the colors down with an ordered dither, for a pixel-art finish.
    const data = Buffer.alloc(width * height * 3);
    for (let i = 0; i < data.length; i++) {
        const pixel = Math.floor(i / 3);
        const [x, y] = [pixel % width, Math.floor(pixel / width)];
        const step = 22;
        const nudge = ((bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * step;
        data[i] = Math.max(
            0,
            Math.min(255, Math.round((image[i] + nudge) / step) * step)
        );
    }
    await sharp(data, { raw: { width, height, channels: 3 } })
        .resize(width * 2, height * 2, { kernel: 'nearest' })
        .png({ palette: true })
        .toFile(`${OUT}/city.png`);
}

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

await Promise.all([skyCity(), marble(), stone(), storm(), grain()]);
