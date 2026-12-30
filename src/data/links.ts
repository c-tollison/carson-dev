import analogLogo from '@/assets/logos/analog.png';
import feluxLogo from '@/assets/logos/felux.png';
import githubLogo from '@/assets/logos/github.png';
import gmailLogo from '@/assets/logos/gmail.png';
import linkedinLogo from '@/assets/logos/linkedin.png';
import { site } from '@/data/site';

/** Ways to reach me. These are also in the footer. */
export const contacts = [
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

export const links = [
    ...contacts,
    { label: 'Felux', href: site.felux, icon: feluxLogo, color: '#0f1512' },
    { label: 'Analog', href: site.analog, icon: analogLogo, color: '#5b3a29' },
];
