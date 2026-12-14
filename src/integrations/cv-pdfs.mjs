import { fileURLToPath } from 'node:url';

async function renderCVs({ dir, logger }) {
  const { chromium } = await import('playwright-core');
  const binary = await import('@sparticuz/chromium').then(
    (module) => module.default
  );
  const bundled = process.platform === 'linux' && process.arch === 'x64';
  const browser = await chromium.launch(
    bundled
      ? {
          executablePath: await binary.executablePath(),
          args: binary.args
        }
      : { channel: 'chrome' }
  );

  try {
    // Serve only the current build to Chromium, without running analytics or
    // requesting an older deployment. Keep the real URL for links in the PDF.
    const page = await browser.newPage({ javaScriptEnabled: false });
    const origin = 'https://petermekhaeil.com';
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const path = url.pathname.endsWith('/')
        ? url.pathname + 'index.html'
        : url.pathname;
      await route.fulfill({ path: fileURLToPath(new URL('.' + path, dir)) });
    });
    await page.emulateMedia({ media: 'print' });
    for (const path of ['/cv/', '/cv/illustrated/']) {
      await page.goto(origin + path);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((image) => image.decode()));
        if ([...document.fonts].some((font) => font.status === 'error'))
          throw Error('CV font failed to load');
      });
      const download = await page.locator('a[download]').getAttribute('href');
      if (!download?.startsWith(path) || !download.endsWith('.pdf'))
        throw Error('Missing CV download for ' + path);
      await page.pdf({
        path: fileURLToPath(new URL('.' + download, dir)),
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true
      });
      logger.info('Generated ' + download);
    }
  } finally {
    await browser.close();
  }
}

export default function cvPdfs() {
  return { name: 'cv-pdfs', hooks: { 'astro:build:done': renderCVs } };
}
