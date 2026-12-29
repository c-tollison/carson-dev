import { playWhileVisible } from '@/animation/loop';
import { cloudy, mix } from '@/animation/noise';

const WIDTH = 192;
const HEIGHT = 48;
// Pixels per second.
const SPEED = 7;
// Each canvas starts this far into the pattern, so no two look the same.
const HEAD_START = 53;

const DARK = [11, 63, 56] as const;
const LIGHT = [28, 128, 100] as const;
const GLOW = [120, 135, 95] as const;

const layer = (seed: number) => {
    const values = Float32Array.from({ length: WIDTH * HEIGHT }, (_, i) =>
        cloudy(i % WIDTH, Math.floor(i / WIDTH), WIDTH, HEIGHT, 48, seed)
    );
    // Reads a row at any position, blending the two nearest pixels.
    return (x: number, y: number) => {
        const left = Math.floor(x);
        const at = (column: number) =>
            values[y * WIDTH + (((column % WIDTH) + WIDTH) % WIDTH)] ?? 0;
        return mix(at(left), at(left + 1), x - left);
    };
};

/** Plays drifting veins of energy on each canvas, while it is on screen. */
export function playEnergy(canvases: Iterable<HTMLCanvasElement>) {
    // The veins run where two layers add up to their average. The layers slide
    // in opposite directions, so the veins bend, split and join.
    const [one, two, clouds] = [layer(31), layer(41), layer(7)];

    [...canvases].forEach((canvas, index) => {
        canvas.width = WIDTH;
        canvas.height = HEIGHT;
        const context = canvas.getContext('2d');
        if (!context) return;
        const image = context.createImageData(WIDTH, HEIGHT);

        playWhileVisible(canvas, 30, (time) => {
            const shift = (time / 1000) * SPEED + index * HEAD_START;
            for (let y = 0; y < HEIGHT; y++) {
                for (let x = 0; x < WIDTH; x++) {
                    const sum = one(x + shift, y) + two(x - shift * 0.6, y);
                    const vein = Math.max(0, 1 - Math.abs(sum * 1.5 - 1.41));
                    const glow = vein ** 22;
                    const cloud = clouds(x + shift * 0.4, y) * 1.8 - 0.4;
                    const shade = Math.min(1, Math.max(0, cloud));
                    const i = (y * WIDTH + x) * 4;
                    for (const n of [0, 1, 2] as const)
                        image.data[i + n] =
                            mix(DARK[n], LIGHT[n], shade) + GLOW[n] * glow;
                    image.data[i + 3] = 255;
                }
            }
            context.putImageData(image, 0, 0);
        });
    });
}
