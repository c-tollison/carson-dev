import { site } from '@/data/site';

interface Job {
    company: string;
    role: string;
    dates: string;
    points: string[];
    url?: string;
}

export const jobs: Job[] = [
    {
        company: 'Felux',
        role: 'Founding engineer',
        dates: 'Aug 2025 to now',
        url: site.felux,
        points: [
            'Work directly with customers and build what they need, across the whole stack.',
            'Rebuilt the product from scratch: a CRM for steel sales teams, with deals, teams, permissions and dashboards.',
            'Built an AI workflow that reads each email thread and its attachments, pulls out quotes and purchase orders, and tracks every deal. It has processed about 200,000 emails and saves 1 to 2 hours of manual entry a day.',
            'Built two-way Outlook sync, and an add-in that shows the deal beside the email.',
            'Set up the AWS infrastructure, deploys and scheduled jobs.',
        ],
    },
    {
        company: 'ChiroHD',
        role: 'Software engineer',
        dates: 'Aug 2023 to Aug 2025',
        points: [
            'Built a dashboard that gives 20 engineers their own full copy of the app to work in, replacing a manual deploy process.',
            'Built insurance payment processing for 1,500 clinics, matching line items automatically and sending the rest to a person.',
            'Scaled text messaging past 1 million a month, with bursts of 100,000 an hour.',
            'Replaced a legacy billing system with a double-entry ledger and moved 150,000 weekly transactions onto it.',
        ],
    },
    {
        company: 'Amazon',
        role: 'Software engineer intern',
        dates: 'Summer 2022 and 2023',
        points: [
            'Built a parser framework for multi-gigabyte product files, where a new format takes one new class.',
            'Automated paycode and holiday rules in the timecard system used by over 1 million employees.',
        ],
    },
];
