import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
    site: 'https://carson-dev.com',
    vite: { plugins: [tailwindcss()] },
    fonts: [
        {
            provider: fontProviders.fontsource(),
            name: 'Unbounded',
            cssVariable: '--font-unbounded',
            weights: ['400 900'],
            styles: ['normal'],
            subsets: ['latin'],
            fallbacks: ['sans-serif'],
        },
        {
            provider: fontProviders.fontsource(),
            name: 'Rubik',
            cssVariable: '--font-rubik',
            weights: ['400 900'],
            styles: ['normal'],
            subsets: ['latin'],
            fallbacks: ['sans-serif'],
        },
    ],
});
