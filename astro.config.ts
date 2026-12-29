import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
    site: 'https://carson-dev.com',
    vite: { plugins: [tailwindcss()] },
    fonts: [
        {
            provider: fontProviders.fontsource(),
            name: 'Michroma',
            cssVariable: '--font-michroma',
            weights: [400],
            styles: ['normal'],
            subsets: ['latin'],
            fallbacks: ['sans-serif'],
        },
    ],
});
