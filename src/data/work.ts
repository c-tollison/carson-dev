import { type ButtonLink, felux } from '@/data/links';

interface Job {
    company: string;
    role: string;
    dates: string;
    points: string[];
    button?: ButtonLink;
}

export const jobs: Job[] = [
    {
        company: 'Felux',
        role: 'Founding Software Engineer',
        dates: 'Aug 2025 to now',
        button: felux,
        points: [
            'Led the ground-up rebuild of an AI-powered CRM and deal management platform (TypeScript, Vue, Hono, Postgres, AWS), going from first commit to production in under four months, now live with multiple steel companies.',
            'Work directly with customer sales teams to learn how they quote, then design, ship and support the fix, including Outlook integration, a daily follow-up board and per-company rules for matching steel products.',
            'Built an AI pipeline that turns email threads, PDFs and spreadsheets into structured quotes and purchase orders with 98% accuracy. It has processed 200K+ emails and saves each rep 1 to 2 hours of manual entry per day.',
            'Cut AI cost per email by about 40% and response time by about 35% by benchmarking eight models and redesigning the output format, and added a low-cost screening step that filters out most irrelevant email.',
        ],
    },
    {
        company: 'ChiroHD',
        role: 'Software Engineer',
        dates: 'Aug 2023 to Aug 2025',
        points: [
            'Eliminated a manual deploy process for 20 engineers with a self-service dashboard (TypeScript, React, Lambda) that provisioned isolated full-stack environments through GitHub Actions, so engineers could work on parallel branches without conflict.',
            'Built an X12 835 ingestion pipeline (SFTP to S3 to Lambda) with a CPT-code mapper supporting per-clinic overrides, cutting manual remittance processing time by auto-matching line items across 1,500 clinics and routing unmatched records to a human-review queue.',
            'Scaled Twilio SMS delivery to 1M+ messages per month by buffering direct API calls and webhook handling through a queue, absorbing burst peaks of 100K+ messages per hour and enabling delivery tracking for billing.',
            'Architected a double-entry ledger to replace a legacy system, recording transactions as balanced debit/credit pairs and migrating 150K+ weekly transactions via a gradual network-by-network rollout.',
        ],
    },
    {
        company: 'Amazon',
        role: 'Software Development Engineer Intern, APM',
        dates: 'May 2023 to Aug 2023',
        points: [
            'Designed an extensible Java parser framework (Lambda, S3, SQS, DynamoDB) that processed multi-gigabyte CSV and Excel files with millions of SKUs, reducing new format support to a single new class.',
            'Replaced serial file ingestion with a concurrent fan-out across S3-event-triggered Lambdas, eliminating a throughput bottleneck.',
        ],
    },
    {
        company: 'Amazon',
        role: 'Software Development Engineer Intern, Pay and Benefits',
        dates: 'May 2022 to Aug 2022',
        points: [
            'Built an event-driven SQS and Python Lambda pipeline to replace a manual SQL-script workflow, encoding paycode and holiday rules into Amazon’s global timecard system serving 1M+ employees.',
            'Added dead-letter queues and CloudWatch alerting that let on-call engineers replay failed events during downstream outages, preventing timecard data loss.',
        ],
    },
];
