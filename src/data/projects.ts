import type { ImageMetadata } from 'astro';

import analogShelf from '@/assets/analog.webp';
import bidforge from '@/assets/bidforge.webp';
import { analog, type ButtonLink } from '@/data/links';
import { site } from '@/data/site';

interface Project {
    name: string;
    description: string;
    tools: string[];
    button?: ButtonLink;
    links: { label: string; href: string }[];
    image?: { src: ImageMetadata; alt: string };
}

export const projects: Project[] = [
    {
        name: 'Analog',
        description:
            'Track the books and manga you own from anywhere. I built it because I could never remember which volumes of a long-running manga I had when I was at the store. It’s full stack and runs on my own server. It’s a lot to maintain, but it’s been a great way to learn what it takes to keep things secure these days. I’m improving the architecture and features every day. Anyone can sign up, and it’s free.',
        tools: ['Vue', 'Hono', 'PostgreSQL', 'Drizzle', 'Docker'],
        button: analog,
        links: [
            {
                label: 'View the code',
                href: `${site.github}/analog`,
            },
        ],
        image: {
            src: analogShelf,
            alt: 'An Analog shelf with the covers of ten books, including The Hobbit, Eragon and Mistborn',
        },
    },
    {
        name: 'BidForge',
        description:
            'Construction bidding software that we were contracted to build for my capstone project at Clemson. We built a custom template generator, so users could create a bid template or questionnaire to use out in the field. They could price from their live inventory, keep every version of a bid, and turn approved bids into PDF invoices.',
        tools: ['Next.js', 'Python', 'PostgreSQL', 'AWS Lambda'],
        links: [],
        image: {
            src: bidforge,
            alt: 'BidForge dashboard with bid templates for a new home, bathroom, kitchen and deck',
        },
    },
];
