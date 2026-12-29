const MAX_LEVEL = 99;
// Raise this to make every level slower to reach.
const MAX_LEVEL_EXP = 25_000;

/** Total EXP needed for a level. Each level costs a little more than the last. */
const expFor = (level: number) =>
    Math.ceil(MAX_LEVEL_EXP * ((level - 1) / (MAX_LEVEL - 1)) ** 2);

export function getLevel(exp: number) {
    let level = 1;
    while (level < MAX_LEVEL && exp >= expFor(level + 1)) level++;
    if (level === MAX_LEVEL) return { level, progress: 1, remaining: 0 };

    const [from, to] = [expFor(level), expFor(level + 1)];
    return {
        level,
        progress: (exp - from) / (to - from),
        remaining: to - exp,
    };
}
