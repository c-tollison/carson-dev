import type { ImageMetadata } from 'astro';

import analogLogo from '@/assets/logos/analog.png';
import feluxLogo from '@/assets/logos/felux.png';
import githubLogo from '@/assets/logos/github.png';
import gmailLogo from '@/assets/logos/gmail.png';
import linkedinLogo from '@/assets/logos/linkedin.png';
import { site } from '@/data/site';

export interface ButtonLink {
    label: string;
    href: string;
    icon: ImageMetadata;
    color: string;
}

/** Ways to reach me, shown under the bio and in the footer. */
export const contacts: ButtonLink[] = [
    {
        label: 'Email',
        href: `mailto:${site.email}`,
        icon: gmailLogo,
        color: '#7d2c28',
    },
    {
        label: 'LinkedIn',
        href: site.linkedin,
        icon: linkedinLogo,
        color: '#1f5f9e',
    },
    { label: 'GitHub', href: site.github, icon: githubLogo, color: '#3a3a44' },
];

export const felux: ButtonLink = {
    label: 'Felux',
    href: site.felux,
    icon: feluxLogo,
    color: '#0f1512',
};

export const analog: ButtonLink = {
    label: 'Analog',
    href: site.analog,
    icon: analogLogo,
    color: '#5b3a29',
};
