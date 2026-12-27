// Start the site first, then run POND_URL=http://localhost:4321 node --test tests/pond-mobile.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

test('pond fits the phone viewport and responds to a swipe', {
  skip: !process.env.POND_URL
}, async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  t.after(() => browser.close());
  for (const [width, height] of [[320,568],[390,844],[844,390]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
    await page.goto(new URL('/games/2048/', process.env.POND_URL).href);
    await page.waitForSelector('#board .tile');
    const box = await page.locator('#board').boundingBox();
    assert.ok(box.width >= Math.min(width, height) * 0.6);
    assert.ok(Math.abs(box.width - box.height) < 1);
    assert.ok(box.y + box.height <= height);
    const touch = await page.context().newCDPSession(page);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const cells = await page.locator('.cell').allTextContents();
    const dx = cells.some((value, i) => value && i % 4) ? -60 : 60;
    await touch.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x,y}]});
    await touch.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:[{x:x+dx,y}]});
    await touch.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(before => {
      const after = Array.from(document.querySelectorAll('.cell'), cell => cell.textContent);
      return after.some((value, i) => value !== before[i]);
    }, cells);
    const sound = page.locator('#sound');
    await sound.click();
    assert.equal(await sound.getAttribute('aria-pressed'), 'false');
    await page.reload();
    assert.equal(await sound.getAttribute('aria-pressed'), 'false');
    await page.close();
  }
});
