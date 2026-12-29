// Draws the picture that shows when someone shares a link to the site: the
// city, with my name bar on the road below it.
import sharp from 'sharp';

import { site } from '../../src/data/site.ts';
import { H, W } from './lib.mjs';

const [WIDTH, HEIGHT] = [1200, 630];
const SCALE = 3;
const ROAD = H * SCALE;
const BAR = { x: 60, y: ROAD + 38, width: 1080, height: 104 };
const NAME_WIDTH = 560;

const pixels = (file, width) =>
    sharp(file).resize({ width, kernel: 'nearest' });

const city = await pixels('src/assets/city/still.png', W * SCALE)
    .extract({
        left: (W * SCALE - WIDTH) / 2,
        top: 0,
        width: WIDTH,
        height: ROAD,
    })
    .toBuffer();

const road = await pixels('src/assets/textures/asphalt.png', 512)
    .png()
    .toBuffer();

const slate = await sharp('src/assets/textures/storm.webp')
    .resize(NAME_WIDTH, BAR.height, { fit: 'cover' })
    .composite([
        {
            input: Buffer.from(
                `<svg width="${NAME_WIDTH}" height="${BAR.height}"><path d="M0 0H${NAME_WIDTH}L${NAME_WIDTH - 60} ${BAR.height}H0Z"/></svg>`
            ),
            blend: 'dest-in',
        },
    ])
    .png()
    .toBuffer();

const middle = BAR.y + BAR.height / 2;
const svg = (inside) =>
    Buffer.from(
        `<svg width="${WIDTH}" height="${HEIGHT}" font-family="Verdana, DejaVu Sans, sans-serif" font-weight="bold">${inside}</svg>`
    );

const round = BAR.height / 2;
const bar = svg(`
    <linearGradient id="silver" x2="0" y2="1">
        <stop stop-color="#e2e9eb"/>
        <stop offset=".55" stop-color="#a8b7bc"/>
        <stop offset="1" stop-color="#8898a0"/>
    </linearGradient>
    <path fill="#f4f0e8" d="M0 ${ROAD}h${WIDTH}v5H0z"/>
    <path fill="url(#silver)" stroke="#10181c" stroke-width="3" d="M${BAR.x} ${BAR.y}h${BAR.width - round}a${round} ${round} 0 0 1 0 ${BAR.height}h${round - BAR.width}z"/>
`);

const words = svg(`
    <text x="${BAR.x + 32}" y="${middle + 15}" font-size="43" fill="#f5fff8" stroke="#051a16" stroke-width="5" paint-order="stroke">${site.name}</text>
    <text x="${BAR.x + BAR.width - 44}" y="${middle + 10}" font-size="28" fill="#1a1d20" text-anchor="end">${site.role}</text>
`);

await sharp({
    create: {
        width: WIDTH,
        height: HEIGHT,
        channels: 3,
        background: '#213035',
    },
})
    .composite([
        { input: road, tile: true, top: ROAD, left: 0 },
        { input: city, top: 0, left: 0 },
        { input: bar },
        { input: slate, top: BAR.y, left: BAR.x },
        { input: words },
    ])
    .png({ palette: true, quality: 90 })
    .toFile('public/og-image.png');
