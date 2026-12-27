import { readFileSync } from 'node:fs';
import satori from 'satori';
import sharp from 'sharp';
import cv from '../_data/cv.md?raw';
import { questIconIndex } from './quest-icons';

const role = cv.match(/^\*\*([^|*\n]+)/m)?.[1]?.trim();
const experience = cv.match(/\b\d+\+? years?\b/)?.[0];
const cvCaption = [role, experience].filter(Boolean).join('  /  ');
const pages = {
  games: ['PLAYER 01', 'Games', 'Peter Mekhaeil'],
  pond: ['GAMES / 01', '2048', 'Peter Mekhaeil'],
  home: [
    'PLAYER 01',
    'Peter Mekhaeil',
    'Software engineer. I like to build things.'
  ],
  about: ['PLAYER 01', 'About me', 'Peter Mekhaeil  /  Singapore'],
  cv: [
    'CV / PLAYER STATS',
    'Peter Mekhaeil',
    cvCaption && cvCaption.length < 42 ? cvCaption : 'Curriculum vitae'
  ],
  projects: ['INVENTORY', 'Projects', 'Peter Mekhaeil'],
  writing: ['QUEST LOG', 'Writing', 'Peter Mekhaeil'],
  'today-i-learned': ['FIELD NOTES', 'Today I Learned', 'Peter Mekhaeil'],
  dashboard: ['SITE STATS', 'Dashboard', 'Peter Mekhaeil'],
  article: ['WRITING', '', ''],
  tip: ['TODAY I LEARNED', '', '']
} as const;
type Page = keyof typeof pages;
const ink = '#171944';
const cream = '#fffbe6';
const gold = '#ffdc48';
const asset = (name: string) => process.cwd() + '/public/quest/' + name;
const fonts = ['Jersey', 'Press', 'Space'].map((name, i) => ({
  name,
  data: readFileSync(asset([1, 2, 4][i] + '.ttf'))
}));

// Render the site's own fonts as paths, independent of the build machine's fonts.
async function lettering(
  text: string,
  fontFamily: string,
  fontSize: number,
  width: number,
  color = ink
) {
  const svg = await satori(
    {
      type: 'div',
      key: null,
      props: {
        style: {
          fontFamily,
          fontSize,
          color,
          lineHeight: fontFamily === 'Jersey' ? 0.83 : 1.2
        },
        children: text
      }
    },
    { width, fonts }
  );
  return {
    paths: svg.match(/<path [^>]+>/g)?.join('') || '',
    height: Number(svg.match(/height="(\d+)"/)?.[1])
  };
}
const group = (x: number, y: number, body: string) =>
  `<g transform="translate(${x} ${y})">${body}</g>`;
const rect = (x: number, y: number, w: number, h: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
function frame(x: number, y: number, w: number, h: number, color: string) {
  const box = (n: number, c: string) =>
    rect(x + n + 10, y + n, w - 2 * n - 20, h - 2 * n, c) +
    rect(x + n, y + n + 10, w - 2 * n, h - 2 * n - 20, c);
  return (
    group(0, 9, box(0, ink)) + box(0, ink) + box(7, cream) + box(13, color)
  );
}
const cache = new Map<string, Promise<string>>();
async function sprite(
  file: string,
  x: number,
  y: number,
  w: number,
  h: number,
  index?: number
) {
  const key = [file, w, h, index].join('/');
  if (!cache.has(key)) {
    const img = sharp(asset(file));
    if (index !== undefined)
      img.extract({
        left: (index % 5) * 16,
        top: Math.floor(index / 5) * 16,
        width: 16,
        height: 16
      });
    cache.set(
      key,
      img
        .resize(
          w,
          h,
          file.endsWith('.jpg')
            ? { fit: 'cover' }
            : { fit: 'fill', kernel: 'nearest' }
        )
        .png()
        .toBuffer()
        .then((b) => b.toString('base64'))
    );
  }
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" xlink:href="data:image/png;base64,${await cache.get(key)}"/>`;
}
const icon = (n: number, x: number, y: number, size: number) =>
  sprite('icons.png', x, y, size, size, n);
function sparkle(x: number, y: number, s: number) {
  return group(
    x,
    y,
    rect(-s, -3 * s, 2 * s, 6 * s, ink) +
      rect(-3 * s, -s, 6 * s, 2 * s, ink) +
      rect(-s, -2 * s, 2 * s, 4 * s, gold) +
      rect(-2 * s, -s, 4 * s, 2 * s, gold) +
      rect(-s, -s, 2 * s, 2 * s, cream)
  );
}

async function artwork(page: Page, index: number) {
  switch (page) {
    case 'games':
    case 'pond':
      return frame(785, 136, 310, 310, gold) +
        group(820, 203, (await lettering('2048', 'Jersey', 138, 290)).paths);
    case 'home':
      return (
        (await sprite('island.png', 638, 85, 504, 426)) +
        (await sprite('peter-sprite.png', 740, 131, 186, 168))
      );
    case 'about':
      return (
        frame(765, 113, 318, 318, gold) +
        (await sprite('petermekh.jpg', 786, 134, 276, 276)) +
        (await icon(23, 996, 371, 104))
      );
    case 'cv': {
      let panel = frame(742, 120, 360, 330, '#393483');
      for (const [i, label] of [
        'ARCHITECTURE',
        'PRODUCT',
        'TOOLING'
      ].entries()) {
        panel += group(
          778,
          161 + i * 87,
          (await lettering(label, 'Press', 17, 300, cream)).paths
        );
        for (let j = 0; j < 12; j++)
          panel += rect(
            778 + j * 24,
            194 + i * 87,
            19,
            25,
            [gold, '#5af4cc', '#ff8298'][i]!
          );
      }
      return panel;
    }
    case 'writing': {
      let shelf = frame(750, 183, 348, 284, '#603854');
      for (let i = 0; i < 2; i++) {
        const y = 309 + i * 137;
        shelf += rect(763, y, 322, 8, '#ef995b');
        for (let j = 0; j < 8; j++) {
          const h = 64 + ((i * 31 + j * 17) % 42),
            x = 778 + 37 * j;
          shelf +=
            rect(x, y - h, 32, h, ink) +
            rect(
              x + 4,
              y - h + 4,
              24,
              h - 8,
              ['#58eeba', gold, '#ff687e', '#7bbaff', '#bf90ff'][
                (j + i * 2) % 5
              ]!
            ) +
            rect(x + 4, y - h + 14, 24, 7, cream) +
            rect(x + 4, y - 20, 24, 6, ink);
        }
      }
      return shelf + (await icon(2, 852, 62, 144));
    }
    case 'projects': {
      let menu = frame(720, 142, 408, 274, '#393483');
      for (const [i, id] of [4, 0, 1, 5, 10, 16].entries()) {
        const x = 749 + (i % 3) * 120,
          y = 166 + Math.floor(i / 3) * 112;
        menu +=
          rect(x, y, 108, 102, i === 0 ? gold : '#7666ca') +
          (await icon(id, x + 6, y + 3, 96));
      }
      return menu + (await icon(22, 705, 95, 96));
    }
    default: {
      const til = page === 'tip' || page === 'today-i-learned';
      const id =
        page === 'dashboard' ? 15 : page === 'today-i-learned' ? 6 : index;
      const stack = til
        ? group(
            930,
            282,
            `<g transform="rotate(13)">${frame(-125, -147, 260, 298, '#ff8398')}</g>`
          )
        : '';
      return (
        stack +
        frame(790, 124, 260, 308, til ? gold : '#b7a4ff') +
        (await icon(id, 824, 163, 192)) +
        [0, 1, 2].map((i) => sparkle(883 + 37 * i, 385, 4)).join('')
      );
    }
  }
}
// Satori wraps at spaces, so measure code identifiers before laying out a title.
async function titleSize(title: string, width: number) {
  let size = 106;
  for (const word of title.split(/\s+/)) {
    const svg = await satori(
      {
        type: 'div',
        key: null,
        props: {
          style: { fontFamily: 'Jersey', fontSize: 106 },
          children: word
        }
      },
      { height: 130, fonts }
    );
    const measured = Number(svg.match(/width="(\d+)"/)?.[1]);
    if (measured > width)
      size = Math.min(size, Math.floor((106 * width) / measured));
  }
  return size;
}
export async function card(
  page: Page,
  post?: { title: string; date: string | Date; index: number }
) {
  const [label, name, description] = pages[page];
  const title = post?.title || name;
  const caption = post
    ? 'Peter Mekhaeil  /  ' +
      new Intl.DateTimeFormat('en-US', {
        dateStyle: 'long',
        timeZone: 'UTC'
      }).format(new Date(post.date))
    : description;
  const width = page === 'home' ? 570 : 656;
  let size = post ? await titleSize(title, width) : 166;
  let heading = await lettering(title, 'Jersey', size, width, cream);
  while (heading.height > 286 && size > 32)
    heading = await lettering(title, 'Jersey', (size -= 4), width, cream);
  if (heading.height > 286) throw Error('OG title too tall: ' + title);
  const top = 284 - Math.round(heading.height / 2);
  const sky = await sprite('sky.png', 0, 0, 1200, 630);
  const art = await artwork(page, questIconIndex(title, post?.index || 0));
  const hearts = await sprite('lives.png', 78, top - 57, 108, 27);
  const badge = await lettering(label, 'Press', 20, 510);
  const subtitle = await lettering(caption, 'Space', 30, 680);
  const domain = await lettering('petermekhaeil.com', 'Press', 18, 500);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#74bcff"/><stop offset="1" stop-color="#b6e6ff"/></linearGradient></defs>
  ${rect(0, 0, 1200, 630, 'url(#sky)')}${sky}${art}
  ${page === 'home' ? '' : sparkle(713, 111, 5) + sparkle(1130, 458, 4) + sparkle(690, 420, 3) + sparkle(1113, 82, 3)}
  ${hearts}${group(210, top - 54, badge.paths)}
  ${group(76, top + Math.min(7, Math.round(size * 0.05)), `<g stroke="${ink}" stroke-width="${Math.min(12, size * 0.095)}">${heading.paths}</g>`)}
  ${group(76, top, `<g stroke="${ink}" stroke-width="${Math.min(12, size * 0.095)}">${heading.paths}</g>` + heading.paths)}
  ${group(77, top + heading.height + 22, subtitle.paths)}
  ${group(78, 555, domain.paths)}</svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' }
  });
}
