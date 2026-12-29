import type { ImageMetadata } from 'astro';

import amazonLogo from '@/assets/logos/amazon.png';
import chirohdLogo from '@/assets/logos/chirohd.png';
import feluxLogo from '@/assets/logos/felux.png';
import { site } from '@/data/site';

interface Job {
    company: string;
    logo: ImageMetadata;
    role: string;
    dates: string;
    points: string[];
    url?: string;
}

export const jobs: Job[] = [
    {
        company: 'Felux',
        logo: feluxLogo,
        role: 'Founding engineer',
        dates: 'Aug 2025 to now',
        url: site.felux,
        points: [
            'Work directly with the companies using Felux and build whatever they need, across the whole stack.',
            'Rewrote the app from the ground up.',
            'Built an AI pipeline that reads inbound mail, pulls out quote line items and tracks each deal, at 98% accuracy.',
            'Built two-way Outlook sync, loading up to 50,000 messages per user at signup.',
            'Added a daily digest of each person’s pipeline, which took daily active usage from 30% to 75%.',
        ],
    },
    {
        company: 'ChiroHD',
        logo: chirohdLogo,
        role: 'Software engineer',
        dates: 'Nov 2021 to Aug 2025',
        points: [
            'Built insurance payment processing for 1,500 clinics, matching line items automatically and sending the rest to a person.',
            'Scaled text messaging past 1 million a month, with bursts of 100,000 an hour.',
            'Replaced a legacy billing system with a double-entry ledger and moved 150,000 weekly transactions onto it.',
        ],
    },
    {
        company: 'Amazon',
        logo: amazonLogo,
        role: 'Software engineer intern, two summers',
        dates: 'Summer 2022 and 2023',
        points: [
            'Built a parser framework for multi-gigabyte product files, where a new format takes one new class.',
            'Automated paycode and holiday rules in the timecard system used by over 1 million employees.',
        ],
    },
];
