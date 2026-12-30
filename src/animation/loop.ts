let paused = false;

/** Stops or restarts every animation. Returns true if they are now stopped. */
export function togglePause() {
    paused = !paused;
    return paused;
}

/** Calls `draw` with the time played so far, while the canvas is on screen. */
export function playWhileVisible(
    canvas: HTMLCanvasElement,
    fps: number,
    draw: (time: number) => void
) {
    let visible = false;
    let clock = 0;
    let last = 0;
    const loop = (now: number) => {
        if (!visible) return;
        const passed = now - last;
        if (!paused && passed >= 1000 / fps) {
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
