import assert from 'node:assert/strict';
import { chromium } from '/home/wpossidonio/.nvm/versions/node/v22.23.1/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';

const base = `http://localhost:${process.env.TEST_PORT || 4173}`;
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });

try {
  for (const width of [390, 1440]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
      const page = await context.newPage();
      await page.goto(base);
      const link = page.locator('a[href="#menu-di-natale"]');
      await link.scrollIntoViewIfNeeded();
      // Avoid the consent banner covering the CTA during the click.
      await page.locator('[data-consent-action="reject"]').first().click();
      const start = await page.evaluate(() => scrollY);
      const destination = await page.locator('#menu-di-natale').evaluate(el => el.getBoundingClientRect().top + scrollY);
      assert.ok(destination - start > 300, 'menu must be far enough to measure scrolling');
      await link.click();
      assert.equal(new URL(page.url()).hash, '#menu-di-natale');
      if (reducedMotion === 'no-preference') {
        const early = await page.evaluate(() => scrollY);
        assert.ok(early < destination - 20, 'menu should not jump instantly');
        await page.waitForFunction(() => Math.abs(document.getElementById('menu-di-natale').getBoundingClientRect().top) < 2);
        assert.equal(await page.locator('#menu-di-natale').evaluate(el => document.activeElement === el), true);
      } else {
        assert.ok(Math.abs((await page.evaluate(() => scrollY)) - destination) < 2, 'reduced motion should jump immediately');
      }
      await context.close();
      console.log(`✓ menu scroll ${width}px / ${reducedMotion}`);
    }
  }

  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(base);
  await page.locator('a[href="#menu-di-natale"]').click();
  assert.equal(new URL(page.url()).hash, '#menu-di-natale');
  assert.ok(Math.abs(await page.locator('#menu-di-natale').evaluate(el => el.getBoundingClientRect().top)) < 2);
  console.log('✓ menu anchor without JavaScript');
  await context.close();
} finally {
  await browser.close();
}