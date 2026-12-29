import type { ImageMetadata } from 'astro';

import cityLayer from '@/assets/city/city.png';
import layout from '@/assets/city/layout.json';
import lightLayer from '@/assets/city/light.png';
import skyLayer from '@/assets/city/sky.png';
import trainLayer from '@/assets/city/train.png';

const { colors, signs, beacons, windows } = layout;

const FRAME = 1000 / 24;

// The gap between the two tall buildings, where the train can be seen.
const TRACK = { left: 57, right: 416, y: 93, length: 300 };
const TRAIN = { every: 11000, first: 1500, speed: 0.2 };

type Sign = (typeof signs)['ramen'];

interface Puff {
    x: number;
    y: number;
    drift: number;
    age: number;
    life: number;
}

const random = (from: number, to: number) => from + Math.random() * (to - from);

const load = async ({ src }: ImageMetadata) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
};

/** Plays the city animation on a canvas, while it is on screen. */
export async function playCity(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const [sky, light, city, train] = await Promise.all([
        load(skyLayer),
        load(lightLayer),
        load(cityLayer),
        load(trainLayer),
    ]);

    const dot = (
        x: number,
        y: number,
        color: string,
        alpha = 1,
        width = 1,
        height = 1
    ) => {
        context.globalAlpha = alpha;
        context.fillStyle = color;
        context.fillRect(Math.round(x), Math.round(y), width, height);
        context.globalAlpha = 1;
    };

    const drawSky = (time: number) => {
        const shift = Math.floor(time / 450) % sky.width;
        context.drawImage(sky, -shift, 0);
        context.drawImage(sky, sky.width - shift, 0);
        context.globalCompositeOperation = 'screen';
        context.drawImage(light, 0, 0);
        context.globalCompositeOperation = 'source-over';
    };

    // A few windows switch on or off, then go back later.
    const changed = new Map<number, string>();
    let nextWindow = 0;
    const drawWindows = (time: number) => {
        if (time > nextWindow) {
            nextWindow = time + random(120, 420);
            const index = Math.floor(Math.random() * windows.length);
            const color =
                colors.lit[Math.floor(Math.random() * colors.lit.length)] ??
                colors.dark;
            if (changed.has(index)) changed.delete(index);
            else changed.set(index, windows[index]?.[4] ? colors.dark : color);
            const oldest = changed.keys().next().value;
            if (changed.size > 70 && oldest !== undefined)
                changed.delete(oldest);
        }
        for (const [index, color] of changed) {
            const [x = 0, y = 0, width = 0, height = 0] = windows[index] ?? [];
            dot(x, y, color, 0.9, width, height);
        }
    };

    const drawBeacons = (time: number) => {
        beacons.forEach(({ x, y }, i) => {
            const on = (time + i * 370) % 2200 < 900;
            dot(x, y, on ? '#ff7a6a' : '#4a2a2a');
            if (!on) return;
            context.globalCompositeOperation = 'lighter';
            dot(x - 1, y, '#ff3a2e', 0.4, 3, 1);
            dot(x, y - 1, '#ff3a2e', 0.4, 1, 3);
            context.globalCompositeOperation = 'source-over';
        });
    };

    // Steam from the reactor. Puffs spread and break up as they rise.
    const steam = (age = 0): Puff => ({
        x: random(329, 353),
        y: 77,
        drift: random(-0.1, 0.22),
        age,
        life: random(60, 120),
    });
    let puffs = Array.from({ length: 26 }, () => steam(-random(0, 120)));
    const drawReactor = (time: number) => {
        const pulse = Math.round((Math.sin(time / 700) + 1) * 2) / 4;
        context.globalCompositeOperation = 'lighter';
        for (const { radius, power } of [
            { radius: 34, power: 0.025 },
            { radius: 24, power: 0.03 },
            { radius: 14, power: 0.04 },
        ]) {
            for (let y = -radius; y <= radius; y += 2) {
                const half = Math.round(Math.sqrt(radius ** 2 - y ** 2));
                dot(341 - half, 76 + y, '#7dffa8', power * pulse, half * 2, 2);
            }
        }
        context.globalCompositeOperation = 'source-over';
        puffs = puffs.map((puff) =>
            puff.age > puff.life ? steam() : { ...puff, age: puff.age + 1 }
        );
        for (const { x, y, drift, age, life } of puffs) {
            if (age < 0) continue;
            const t = age / life;
            const size = Math.round(1 + t * 5);
            const cx = Math.round(x + drift * age);
            const cy = Math.round(y - age * 0.42);
            for (let py = -size; py <= size; py++)
                for (let px = -size; px <= size; px++) {
                    if (Math.hypot(px, py) > size) continue;
                    // Each puff has its own ragged pattern of gaps.
                    const grain =
                        Math.sin(px * 12.9 + py * 78.2 + life) * 43758.5;
                    const edge = Math.hypot(px, py) / (size + 1);
                    if (grain - Math.floor(grain) < t * 0.75 + edge * 0.4)
                        continue;
                    dot(cx + px, cy + py, '#c4ffd0', 0.42 * (1 - t));
                }
        }
    };

    // Energy climbs the tower, then the crystal flashes.
    const drawTower = (time: number) => {
        const at = (time % 4200) / 1500;
        context.globalCompositeOperation = 'lighter';
        if (at < 1) {
            const y = 104 - at * 74;
            for (let i = 0; i < 12; i++)
                if (y + i < 105)
                    dot(234, y + i, '#b8ffd0', 0.7 - i * 0.055, 5, 1);
        } else if (at < 1.5) {
            const fade = 1 - (at - 1) * 2;
            const reach = Math.round(4 + (1 - fade) * 10);
            dot(236 - reach, 24, '#e8fff4', fade, reach * 2 + 1, 1);
            dot(236, 24 - reach, '#e8fff4', fade, 1, reach * 2 + 1);
            dot(233, 21, '#e8fff4', fade * 0.6, 7, 7);
        }
        context.globalCompositeOperation = 'source-over';
    };

    // Trains alternate direction.
    const drawTrain = (time: number) => {
        const since = time - TRAIN.first;
        if (since < 0) return;
        const travel = Math.round((since % TRAIN.every) * TRAIN.speed);
        const span = TRACK.right - TRACK.left;
        if (travel > span + TRACK.length + 30) return;
        const back = Math.floor(since / TRAIN.every) % 2 === 1;
        context.save();
        context.beginPath();
        context.rect(TRACK.left, 0, span, canvas.height);
        context.clip();
        if (back) {
            context.translate(TRACK.left + TRACK.right, 0);
            context.scale(-1, 1);
        }
        const front = TRACK.left + travel;
        context.drawImage(train, front - TRACK.length, TRACK.y);
        context.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++)
            dot(
                front - 4,
                104 - Math.floor(i / 2),
                '#fff2b8',
                0.2,
                26 - i * 5,
                1 + Math.floor(i / 2) * 2
            );
        context.restore();
    };

    // Darkens a whole sign, as if the tube went out.
    const blackout = ({ x, y, letters }: Sign) =>
        dot(x, y, '#06201a', 0.68, 11, letters * 9 + 3);
    // Lights a sign up one letter at a time.
    const spell = ({ x, y, letters }: Sign, time: number) => {
        for (let i = Math.floor(time / 320); i < letters; i++)
            dot(x + 1, y + 1 + i * 9, '#06201a', 0.68, 9, 9);
    };
    const drawSigns = (time: number) => {
        const buzz = time % 7300;
        if ((buzz > 200 && buzz < 280) || (buzz > 480 && buzz < 900))
            blackout(signs.pinkKaraoke);
        spell(signs.game, time % 6100);
        spell(signs.purpleKaraoke, (time + 3000) % 8700);
        if ((time + 4000) % 12700 < 140) blackout(signs.ramen);
    };

    const sparks = Array.from({ length: 34 }, () => ({
        x: random(0, canvas.width),
        y: random(40, canvas.height),
        speed: random(0.06, 0.2),
        phase: random(0, 6),
    }));
    const drawSparks = (time: number) => {
        for (const spark of sparks) {
            spark.y -= spark.speed;
            if (spark.y < 36) spark.y = 142;
            const x = spark.x + Math.sin(time / 1400 + spark.phase) * 4;
            const glow = Math.sin(time / 500 + spark.phase * 3);
            if (glow > -0.4)
                dot(x, spark.y, '#c8ffd4', glow > 0.4 ? 0.95 : 0.5);
        }
    };

    const draw = (time: number) => {
        drawSky(time);
        context.drawImage(city, 0, 0);
        drawWindows(time);
        drawBeacons(time);
        drawReactor(time);
        drawTower(time);
        drawTrain(time);
        drawSigns(time);
        drawSparks(time);
    };

    // Runs only while the header is on screen.
    let visible = false;
    let clock = 0;
    let last = 0;
    const loop = (now: number) => {
        if (!visible) return;
        const passed = now - last;
        if (passed >= FRAME) {
            clock += Math.min(passed, 100);
            last = now;
            draw(clock);
        }
        requestAnimationFrame(loop);
    };
    new IntersectionObserver(([entry]) => {
        const showing = entry?.isIntersecting ?? false;
        if (showing && !visible) requestAnimationFrame(loop);
        visible = showing;
    }).observe(canvas);
}
