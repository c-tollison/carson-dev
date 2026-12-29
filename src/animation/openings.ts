/**
 * Opening animations play when the page loads. Anything that was off screen by
 * then plays again the first time it is scrolled to.
 */
export function replayOpenings(elements: Iterable<Element>) {
    const observer = new IntersectionObserver((entries) => {
        for (const { isIntersecting, target } of entries) {
            if (!isIntersecting) continue;
            observer.unobserve(target);
            for (const animation of target.getAnimations({ subtree: true })) {
                if (animation.playState !== 'finished') continue;
                animation.cancel();
                animation.play();
            }
        }
    });
    for (const element of elements) observer.observe(element);
}
