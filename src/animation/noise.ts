export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
};

/** Layered noise that repeats cleanly at the edges. */
export function cloudy(
    x: number,
    y: number,
    width: number,
    height: number,
    scale: number,
    seed: number
) {
    let sum = 0;
    let weight = 0.5;
    for (let octave = 0; octave < 4; octave++) {
        const f = 2 ** octave / scale;
        const [px, py] = [x * f, y * f];
        const [ix, iy] = [Math.floor(px), Math.floor(py)];
        const [fx, fy] = [smooth(px - ix), smooth(py - iy)];
        const cell = (cx: number, cy: number) =>
            hash((cx % (width * f)) + seed, (cy % (height * f)) + octave * 57);
        sum +=
            weight *
            mix(
                mix(cell(ix, iy), cell(ix + 1, iy), fx),
                mix(cell(ix, iy + 1), cell(ix + 1, iy + 1), fx),
                fy
            );
        weight /= 2;
    }
    return sum;
}
