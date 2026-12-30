// Things that come into view together open one after another.
const STAGGER = 55;
const LONGEST_WAIT = 600;

/**
 * Holds each element's CSS opening animation until the element is scrolled to.
 * Without scripts, the animations play when the page loads.
 */
export function openOnScroll(elements: Iterable<Element>) {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.sort(
                (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
            );
            let wait = 0;
            for (const { isIntersecting, target } of entries) {
                for (const animation of target.getAnimations({
                    subtree: true,
                })) {
                    if (isIntersecting) animation.play();
                    else animation.pause();
                    animation.currentTime = isIntersecting ? -wait : 0;
                }
                if (!isIntersecting) continue;
                observer.unobserve(target);
                wait = Math.min(wait + STAGGER, LONGEST_WAIT);
            }
        },
        { rootMargin: '0px 0px -40px' }
    );
    for (const element of elements) observer.observe(element);
}
