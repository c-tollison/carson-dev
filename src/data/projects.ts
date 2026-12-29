import type { ImageMetadata } from 'astro';

import analog from '@/assets/analog.webp';
import bidforge from '@/assets/bidforge.webp';
import { site } from '@/data/site';

interface Project {
    name: string;
    description: string;
    tools: string[];
    links: { label: string; href: string }[];
    image?: { src: ImageMetadata; alt: string };
}

export const projects: Project[] = [
    {
        name: 'Analog',
        description:
            'Track the manga, light novels and books you own. Scan a barcode to add one, share shelves with friends and family, and log what you’ve read. I run it on my own server, with automatic deploys and daily database backups.',
        tools: ['Vue', 'Hono', 'PostgreSQL', 'Drizzle', 'Docker'],
        links: [
            { label: 'Open Analog', href: site.analog },
            {
                label: 'View the code',
                href: `${site.github}/analog`,
            },
        ],
        image: {
            src: analog,
            alt: 'Analog reading log with yearly stats, a 2026 reading goal and The Hero of Ages in progress',
        },
    },
    {
        name: 'BidForge',
        description:
            'Construction bids without the spreadsheet. A company sets up a bid template once, then BidForge fills in line items from live inventory prices, keeps every version, and turns approved bids into invoices.',
        tools: ['Next.js', 'Python', 'PostgreSQL', 'AWS Lambda'],
        links: [],
        image: {
            src: bidforge,
            alt: 'BidForge dashboard with bid templates for a new home, bathroom, kitchen and deck',
        },
    },
];
