// Things that come into view together open one after another.
const STAGGER = 55;
const LONGEST_WAIT = 600;

/**
 * Holds each element's CSS opening animation until the element is scrolled to.
 * Everything inside a `data-together` element opens as soon as any of it shows.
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
                const together = target.hasAttribute('data-together');
                for (const part of together ? target.children : [target]) {
                    for (const animation of part.getAnimations({
                        subtree: true,
                    })) {
                        if (isIntersecting) animation.play();
                        else animation.pause();
                        animation.currentTime = isIntersecting ? -wait : 0;
                    }
                    if (isIntersecting)
                        wait = Math.min(wait + STAGGER, LONGEST_WAIT);
                }
                if (isIntersecting) observer.unobserve(target);
            }
        },
        { rootMargin: '0px 0px -40px' }
    );
    for (const element of elements) observer.observe(element);
}
