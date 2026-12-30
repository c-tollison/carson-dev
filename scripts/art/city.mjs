// Draws the city in the page header: one still picture, plus the separate
// layers and layout that the animation is built from.
import { writeFile } from 'node:fs/promises';

import {
    clamp,
    color,
    fbm,
    H,
    hash,
    mix,
    ramp,
    random,
    savePicture,
    smooth,
    stage,
    W,
} from './lib.mjs';

// Where the buildings meet the pavement.
const STREET = 124;

const look = {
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
};

// Every sign is 11 pixels wide, with 9 pixels for each letter.
const SIGNS = {
    ramen: { x: 26, y: 46, word: 'ラ|メン', color: '#ffc45c', back: '#b03820' },
    pinkKaraoke: {
        x: 164,
        y: 50,
        word: 'カラオケ',
        color: '#ff6fae',
        back: '#8c1f58',
    },
    game: { x: 293, y: 58, word: 'ゲ|ム', color: '#6cf0ff', back: '#125a80' },
    purpleKaraoke: {
        x: 421,
        y: 36,
        word: 'カラオケ',
        color: '#d4a8ff',
        back: '#5a2f98',
    },
};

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

function sign(s, { x, y, word, color: c, back }) {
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
    s.glow(x + 5, y + h / 2, 26, c, look.neon, h * 0.85);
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

// The train, from its tail to the tip of its nose.
function bulletTrain(put, from, to, tail) {
    for (let x = from; x <= to; x++) {
        const end = Math.min(to - x, tail ? x - from : Infinity);
        const u = Math.max(0, (46 - end) / 46);
        const top = Math.round(93 + 11 * u ** 1.55);
        for (let y = top; y < 107; y++) {
            let c = ramp((y - 93) / 13, ['#ffffff', '#f2f7fb', '#b4c4d2']);
            if (y === 101 || y === 102) c = '#1f5fd8';
            if (y === 104 && end > 16) c = '#1f5fd8';
            if (y === 106) c = '#34424e';
            put(x, y, c);
        }
        const car = (x - from) % 56;
        if (end > 50 && car > 3 && car < 52 && x % 4 < 2)
            for (let y = 96; y < 99; y++) put(x, y, '#ffdf8c');
        if (end > 50 && car === 55)
            for (let y = 93; y < 107; y++) put(x, y, '#7f92a2');
    }
    const cockpit = (at, step) => {
        for (let i = 0; i < 11; i++)
            for (let k = 0; k < 3; k++)
                put(
                    at + i * step,
                    95 + k + Math.round(i * 0.22),
                    i < 2 ? '#5f7f98' : '#16283a'
                );
    };
    cockpit(to - 37, 1);
    if (tail) cockpit(from + 37, -1);
    for (let i = 0; i < 4; i++) {
        put(to - 10 + i, 103, '#fff6c0');
        if (tail) put(from + 7 + i, 103, '#ff5a4e');
    }
}

// Sky for the animation. It wraps around, so the clouds can drift forever.
async function driftingSky() {
    const [width, height] = [600, 124];
    const data = new Float32Array(width * height * 3);
    const cloud = (x, y) => {
        const at = (px) => fbm(px / 62 + 2, y / 27 + 6);
        const wrap = clamp((x - (width - 120)) / 120);
        return mix(at(x), at(x - width), smooth(wrap));
    };
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            const n = cloud(x, y);
            const cover = clamp((n - look.cover) * 13) * clamp(1.35 - y / 110);
            const tone = ramp(
                0.55 + (n - cloud(Math.max(0, x - 3), y + 4)) * 6,
                look.cloud
            );
            const base = ramp(y / 118, look.sky);
            for (let k = 0; k < 3; k++)
                data[(y * width + x) * 3 + k] = mix(
                    base[k],
                    tone[k],
                    cover * 0.95
                );
        }
    await savePicture('sky', data, width);
}

// Fills the sky. The animation uses driftingSky instead.
function paintSky(s) {
    const [sunX, sunY, sunColor, sunPower] = look.sun;
    s.pen.sky = true;
    s.each((x, y) => s.put(x, y, ramp(y / 118, look.sky)));
    s.glow(sunX, sunY, 150, sunColor, sunPower * 0.8, 90);
    s.each((x, y) => {
        const at = (dx, dy) => fbm((x + dx) / 62 + 2, (y + dy) / 27 + 6);
        const n = at(0, 0);
        const cover = clamp((n - look.cover) * 13) * clamp(1.35 - y / 110);
        const lit = (n - at(Math.sign(sunX - x) * 3, 4)) * 6;
        s.put(x, y, ramp(0.55 + lit, look.cloud), cover * 0.95);
    });
    s.pen.sky = false;
}

// A building with a lit side, a shaded side and rows of windows.
function building(scene, x, w, top, wall, options = {}) {
    const { haze = 0, gap = [4, 4], size = [2, 2], bands = false } = options;
    const { s, rand, windows } = scene;
    const fog = (c) =>
        color(c).map((v, n) => mix(v, color(look.haze)[n], haze));
    const side = Math.max(2, Math.round(w * 0.26));
    const litLeft = look.sun[0] < x + w / 2;
    for (let y = top; y < STREET; y++)
        for (let i = 0; i < w; i++) {
            const shade = litLeft ? i >= w - side : i < side;
            const t = (y - top) / (STREET - top);
            const tone = (shade ? 0.62 : 0.05) + t * 0.32;
            s.put(x + i, y, fog(ramp(tone, wall)));
        }
    s.rect(x, top, w, 1, fog(ramp(0.6, ['#ffffff', wall[0]])));
    const width = bands ? gap[0] : size[0];
    for (let y = top + 3; y < STREET - 2; y += gap[1])
        for (let i = 2; i <= w - 2 - size[0]; i += gap[0]) {
            const on = rand() < 0.48;
            const tone = on
                ? look.lit[Math.floor(rand() * look.lit.length)]
                : fog(look.glass[0]);
            const strength = on ? 0.6 + rand() * 0.4 : 0.7;
            windows.push([x + i, y, width, size[1], on ? 1 : 0]);
            // Hazy windows are too far away to be seen switching.
            if (haze < 0.3) s.pen.tag = windows.length;
            s.rect(x + i, y, width, size[1], tone, strength);
            s.pen.tag = 0;
        }
}

function skyline(scene) {
    for (let x = -6; x < W; ) {
        const w = 8 + Math.floor(scene.rand() * 13);
        const top = Math.round(76 - scene.rand() * 28);
        const far = { haze: 0.45, gap: [3, 4], size: [1, 2] };
        building(scene, x, w, top, look.far, far);
        x += w - 1;
    }
}

// The skyscraper with a beam of light up the middle and a crystal on top.
function citadel(scene) {
    const { s } = scene;
    for (const [x, w, top] of [
        [216, 11, 40],
        [246, 11, 40],
        [225, 10, 22],
        [238, 10, 22],
    ]) {
        building(scene, x, w, top, look.citadel, { haze: 0.08, gap: [3, 3] });
        for (let i = 1; i < 10; i++)
            s.put(x + Math.floor(w / 2), top - i, look.citadel[i > 6 ? 0 : 2]);
    }
    for (let i = 0; i < 3; i++) s.rect(235 + i, 30, 1, 92, look.beam[i % 2]);
    const crystal = ['#ffffff', '#8fe4ff', '#4a9cdc'];
    for (let i = 0; i <= 5; i++)
        for (let k = -i; k <= i; k++) {
            s.put(236 + k, 18 + i, ramp(0.5 - k / 10, crystal));
            s.put(236 + k, 29 - i, ramp(0.6 - k / 10, crystal));
        }
    s.glow(236, 24, 18, '#c8f6ff', 0.7);
}

function redTower(s) {
    for (let y = 18; y < 122; y++) {
        const t = (y - 18) / 104;
        const half = 0.6 + t ** 2.1 * 18;
        const c = look.tower[y % 26 < 15 ? 0 : 1];
        const dark = ramp(0.35, [c, '#5a2434']);
        for (const e of t < 0.18 ? [0] : [0, 1]) {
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
}

function bigReactor(s) {
    reactor(s, 341, STREET, 35, 0);
    s.glow(341, 70, 40, '#a8ffb8', 0.75, 50);
    s.glow(341, 92, 26, '#7dffa8', 0.55);
}

// Light shining up from the crystal.
function skyBeam(s) {
    for (let y = 0; y < 30; y++)
        for (let k = -9; k <= 9; k++) {
            const edge = (1 - Math.abs(k) / 10) ** 2;
            s.add(236 + k, y, look.beam[0], edge * (0.15 + y / 55));
        }
}

function midBuildings(scene) {
    const { s, rand, beacons } = scene;
    for (const [x, w, top, k] of [
        [56, 26, 62, 3],
        [80, 20, 80, 2],
        [136, 22, 74, 1],
        [156, 28, 46, 0],
        [262, 24, 70, 3],
        [284, 30, 50, 1],
        [376, 24, 70, 1],
        [398, 20, 84, 2],
    ]) {
        const wall = look.walls[k];
        building(scene, x, w, top, wall, { haze: 0.06, bands: k === 1 });
        // Rooftop tank, then an aerial with a red light
        const tank = x + 3 + Math.floor(rand() * (w - 12));
        s.rect(tank, top - 4, 7, 4, wall[1]);
        s.rect(tank, top - 4, 7, 1, wall[0]);
        s.rect(tank + 5, top - 3, 2, 3, wall[2]);
        const beacon = { x: x + w - 4, y: top - 8 };
        s.rect(beacon.x, beacon.y, 1, 8, look.near[2]);
        s.put(beacon.x, beacon.y, '#ff5a4e');
        beacons.push(beacon);
    }
}

function railway(s) {
    const [light, middle, dark] = look.rail;
    s.rect(0, 107, W, 1, light);
    s.rect(0, 108, W, 4, middle);
    s.rect(0, 112, W, 1, dark);
    for (let x = 8; x < W; x += 44) {
        s.rect(x, 113, 6, 11, middle);
        s.rect(x + 4, 113, 2, 11, dark);
    }
    // Overhead wire and its poles
    for (let x = 30; x < W; x += 44) {
        s.rect(x, 85, 1, 22, dark);
        s.rect(x - 4, 87, 9, 1, dark);
    }
    s.rect(0, 89, W, 1, dark, 0.7);
}

function pipesAndLamps(s) {
    const rust = ['#1a1c16', '#54452c', '#a4804a', '#ecd088'];
    for (const [y, r] of [
        [114, 2],
        [120, 1],
    ])
        for (let x = 0; x < W; x++)
            for (let k = -r; k <= r; k++) {
                const band = x % 34 < 3 ? 0.2 : 0;
                const tone = 0.8 - (k + r) / (2 * r + 1) + band;
                s.put(x, y + k, ramp(tone, rust));
            }
    for (let x = 62; x < 416; x += 44) {
        s.rect(x, 112, 2, 13, '#142a28');
        s.rect(x - 1, 110, 4, 3, '#fff0b0');
        s.glow(x + 0.5, 111, 13, '#ffb050', 0.75);
    }
}

// The tall buildings on either side, with shops at street level.
function sideBuildings(scene) {
    const { s } = scene;
    const big = { gap: [6, 6], size: [4, 4] };
    building(scene, -4, 40, 6, look.near, big);
    building(scene, 35, 22, 42, look.walls[2], { gap: [5, 5], size: [3, 3] });
    building(scene, 416, 38, 14, look.near, big);
    sign(s, SIGNS.ramen);
    sign(s, SIGNS.purpleKaraoke);
    for (const [x, w, c] of [
        [0, 34, '#d84a3c'],
        [37, 19, '#3c8c6c'],
        [418, 32, '#3c6cb4'],
    ]) {
        s.rect(x, 116, w, 8, look.glass[0]);
        s.rect(x + 2, 117, w - 4, 6, look.glass[2], 0.7);
        for (let i = 0; i < w; i++)
            s.rect(x + i, 112, 1, 4, i % 6 < 3 ? c : '#fff6e8');
    }
}

// Pavement, curb, then the road with a crossing.
function street(s) {
    for (let y = STREET; y < H; y++)
        for (let x = 0; x < W; x++) {
            const d = y - STREET;
            const grit =
                (hash(x, y) - 0.5) * 0.12 + (fbm(x / 30, y / 7) - 0.5) * 0.3;
            if (d < 5) {
                const tile = (x + d * 2) % 12 === 0 || d === 2 ? 0.35 : 0;
                const paving = [look.walk, look.road[2]];
                s.put(x, y, ramp(0.3 + grit + tile, paving));
            } else if (d < 7) {
                s.put(x, y, d === 5 ? '#f4f0e8' : look.road[2]);
            } else {
                const edge = d === 7 ? 0.6 : 0;
                s.put(x, y, ramp(0.3 + grit * 2 + edge, look.road));
            }
        }
    for (let k = 0; k < 9; k++)
        for (let y = 133; y < 148; y++) {
            const depth = y - 133;
            const left = 152 + k * 17 + (k - 4) * depth * 0.55 * 0.55;
            for (let i = 0; i < 9 + depth * 0.25; i++) {
                const x = Math.round(left + i);
                if (hash(x, y) > 0.07) s.put(x, y, look.stripe, 0.88);
            }
        }
    // Signs and mako light spilling onto the road
    for (const [x, c] of [
        [31, '#ffb03c'],
        [169, '#ff6fae'],
        [298, '#6cf0ff'],
        [341, '#8dffb4'],
        [426, '#c08cff'],
    ])
        s.glow(x, 136, 46, c, 0.42, 15);
}

function sparks({ s, rand }) {
    for (let i = 0; i < 70; i++) {
        const [x, y] = [rand() * W, 40 + rand() * 96];
        s.add(x, y, '#d0ffd0', 0.9);
        if (rand() < 0.3) s.glow(x, y, 3, '#8dffb4', 0.7);
    }
}

// Paints from back to front. The still picture also gets the things that the
// animation draws for itself: a train and sparks.
function paint(still) {
    const s = stage();
    const scene = { s, rand: random(41), windows: [], beacons: [] };
    paintSky(s);
    skyline(scene);
    reactor(s, 196, STREET, 20, 0.34);
    citadel(scene);
    redTower(s);
    bigReactor(s);
    skyBeam(s);
    midBuildings(scene);
    sign(s, SIGNS.pinkKaraoke);
    sign(s, SIGNS.game);
    railway(s);
    if (still) {
        bulletTrain(s.put, 50, 264, false);
        s.glow(264, 104, 24, '#fff2b8', 0.8, 7);
    }
    pipesAndLamps(s);
    sideBuildings(scene);
    street(s);
    if (still) sparks(scene);
    return scene;
}

async function train() {
    const [length, top, height] = [300, 93, 14];
    const s = stage();
    bulletTrain(s.put, 0, length - 1, true);
    const crop = (list, size) => {
        const out = new list.constructor(length * height * size);
        for (let y = 0; y < height; y++) {
            const from = (top + y) * W * size;
            const row = list.subarray(from, from + length * size);
            out.set(row, y * length * size);
        }
        return out;
    };
    await savePicture('train', crop(s.data, 3), length, crop(s.solid, 1));
}

// Tells the animation where things are.
async function layout({ s, windows, beacons }) {
    // Only windows that nothing else was drawn over can switch on and off.
    const visible = windows.filter(([x, y, w, h], i) => {
        for (let py = y; py < y + h; py++)
            for (let px = x; px < x + w; px++)
                if (px < 0 || px >= W || s.owner[py * W + px] !== i + 1)
                    return false;
        return true;
    });
    const signs = Object.fromEntries(
        Object.entries(SIGNS).map(([name, { x, y, word }]) => [
            name,
            { x, y, letters: word.length },
        ])
    );
    const json = JSON.stringify({
        colors: { lit: look.lit, dark: look.glass[0] },
        signs,
        beacons,
        windows: visible,
    });
    await writeFile('src/assets/city/layout.json', `${json}\n`);
}

const still = paint(true);
const scene = paint(false);
await Promise.all([
    savePicture('still', still.s.data, W),
    savePicture('city', scene.s.data, W, scene.s.solid),
    savePicture('light', scene.s.light, W),
    driftingSky(),
    train(),
    layout(scene),
]);
