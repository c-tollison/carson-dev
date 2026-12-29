import { site } from '@/data/site';

export const CODING_SINCE = 2021;

export const details = [
    { label: 'Location', value: 'South Carolina' },
    { label: 'Coding for work since', value: String(CODING_SINCE) },
    {
        label: 'Works on',
        value: 'Backend systems, AI pipelines, whatever the customer needs',
    },
];

// TODO(Carson): replace the placeholder values before this ships.
export const interests = [
    { label: 'Music', value: 'Your bands go here', placeholder: true },
    {
        label: 'Reading',
        value: 'Your books and manga go here',
        placeholder: true,
    },
    { label: 'Also', value: 'Graphic design', placeholder: false },
];

/** Tools on the sphere grid. x and y are positions in a 188 by 394 drawing. */
export const spheres = [
    { name: 'TypeScript', mark: 'TS', x: 58, y: 36, color: '#3f7fd6' },
    { name: 'Postgres', mark: 'Pg', x: 134, y: 80, color: '#2f8f8f' },
    { name: 'Vue', mark: 'V', x: 54, y: 126, color: '#3c9a52' },
    { name: 'Hono', mark: 'H', x: 132, y: 170, color: '#d0682f' },
    { name: 'AWS', mark: 'A', x: 54, y: 216, color: '#c79a1f' },
    { name: 'Docker', mark: 'D', x: 134, y: 260, color: '#2f7fb8' },
    { name: 'Go', mark: 'Go', x: 56, y: 306, color: '#3aa5b0' },
    { name: 'Python', mark: 'Py', x: 134, y: 350, color: '#8a4fb0' },
];

/** Contact links, written as gambits: a condition, then what to do. */
export const gambits = [
    {
        when: 'Has a job or an idea',
        action: 'Email me',
        href: `mailto:${site.email}`,
        help: 'Send me an email.',
    },
    {
        when: 'Recruiter: any',
        action: 'LinkedIn',
        href: site.linkedin,
        help: 'Find me on LinkedIn.',
    },
    {
        when: 'Wants to read code',
        action: 'GitHub',
        href: site.github,
        help: 'Look around my GitHub.',
    },
    {
        when: 'Owns too many books',
        action: 'Open Analog',
        href: site.analog,
        help: 'Track your shelves with the app I built.',
    },
];
