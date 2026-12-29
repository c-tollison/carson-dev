// Draws small pixel logos with a dark outline. Analog has no logo, so it gets
// a book.
import sharp from 'sharp';

import { rgb } from './lib.mjs';

const SIZE = 16;
const OUTLINE = '#051a16';

const logos = {
    felux: {
        colors: { W: '#ffffff' },
        rows: [
            'WWWW......WW..',
            '.WWWW....WWWW.',
            '..WWWW...WWWW.',
            '..WWWW....WW..',
            '...WWWW.......',
            '....WWWW......',
            '.....WWWW.....',
            '.....WWWW.....',
            '....WWWWWW....',
            '...WWWWWWWW...',
            '...WWW.WWWW...',
            '..WWW...WWWW..',
            '.WWW.....WWWW.',
            'WWWW......WWWW',
        ],
    },
    chirohd: {
        colors: {
            c: '#00bfe1',
            t: '#00d7bc',
            p: '#8940dd',
            b: '#0815dc',
            m: '#0075cc',
        },
        rows: [
            '....cccttt....',
            '..cccccttttt..',
            '.cccccctttttt.',
            '.cccccctttttt.',
            'ccccc....ttttt',
            'mmcc......tttt',
            'mmmm......pppp',
            'mmmm......pppp',
            'mmmm......pppp',
            'mmmmm....ppppp',
            '.mmmmbbbbbppp.',
            '.mmmbbbbbbppp.',
            '..mbbbbbbbbp..',
            '....bbbbbb....',
        ],
    },
    amazon: {
        colors: { O: '#ff6200', W: '#ffffff' },
        rows: [
            '.OOOOOOOOOOOO.',
            'OOOOOOOOOOOOOO',
            'OOOOOOOOOOOOOO',
            'OOOOOOOOOOOOOO',
            'OOOOOOOOOWWWWO',
            'OOOOOOOOOOOOWO',
            'OWOOOOOOOOWOWO',
            'OWWOOOOOOWWOOO',
            'OOWWWWWWWWOOOO',
            'OOOOWWWWOOOOOO',
            'OOOOOOOOOOOOOO',
            'OOOOOOOOOOOOOO',
            'OOOOOOOOOOOOOO',
            '.OOOOOOOOOOOO.',
        ],
    },
    github: {
        colors: { W: '#ffffff', k: OUTLINE },
        rows: [
            '....WWWWWW....',
            '..WWWWWWWWWW..',
            '.WWWWWWWWWWWW.',
            '.WWkWWWWWWkWW.',
            'WWWkkkkkkkkWWW',
            'WWWkkkkkkkkWWW',
            'WWkkkkkkkkkkWW',
            'WWkkkkkkkkkkWW',
            'WWWkkkkkkkkWWW',
            'WWWWkkkkkkWWWW',
            '.WkWWkkkkWWWW.',
            '.WWkkkkkkWWWW.',
            '..WWWkkkkWWW..',
            '....WkkkkW....',
        ],
    },
    linkedin: {
        colors: { B: '#0a7bdc', W: '#ffffff' },
        rows: [
            '.BBBBBBBBBBBB.',
            'BBBBBBBBBBBBBB',
            'BBWWBBBBBBBBBB',
            'BBWWBBBBBBBBBB',
            'BBBBBBBBBBBBBB',
            'BBWWBWWBWWWBBB',
            'BBWWBWWWWWWWBB',
            'BBWWBWWWBBWWBB',
            'BBWWBWWBBBWWBB',
            'BBWWBWWBBBWWBB',
            'BBWWBWWBBBWWBB',
            'BBWWBWWBBBWWBB',
            'BBBBBBBBBBBBBB',
            '.BBBBBBBBBBBB.',
        ],
    },
    analog: {
        colors: { R: '#d9783f', D: '#a04f24', P: '#f4e3c8' },
        rows: [
            '..RRRRRRRRRR..',
            '.DDRRRRRRRRRR.',
            '.DDRRRRRRRRRR.',
            '.DDRRPPPPPRRR.',
            '.DDRRPPPPPRRR.',
            '.DDRRRRRRRRRR.',
            '.DDRRRRRRRRRR.',
            '.DDRRRRRRRRRR.',
            '.DDRRRRRRRRRR.',
            '.DDRRRRRRRRRR.',
            '.DPPPPPPPPPPR.',
            '.DPPPPPPPPPP..',
            '.DDPPPPPPPPPR.',
            '..RRRRRRRRRRR.',
        ],
    },
};

for (const [name, { colors, rows }] of Object.entries(logos)) {
    const at = (x, y) => colors[rows[y - 1]?.[x - 1]];
    const data = Buffer.alloc(SIZE * SIZE * 4);
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            const touching =
                at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
            const color = at(x, y) ?? (touching && OUTLINE);
            if (color) data.set([...rgb(color), 255], (y * SIZE + x) * 4);
        }
    }
    await sharp(data, { raw: { width: SIZE, height: SIZE, channels: 4 } })
        .png({ palette: true })
        .toFile(`src/assets/logos/${name}.png`);
}
