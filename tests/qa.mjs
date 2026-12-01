import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from '/home/wpossidonio/.nvm/versions/node/v22.23.1/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';

const base = `${process.env.TEST_TLS_CERT ? 'https' : 'http'}://localhost:${process.env.TEST_PORT || 4173}`;
const chrome = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
const sizes = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920];
const findings = [];
const visit = async (browser, width, height, opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height }, ignoreHTTPSErrors: Boolean(process.env.TEST_TLS_CERT), ...opts });
  const page = await ctx.newPage();
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push(`request: ${r.url()}`));
  page.on('request', r => { if (!r.url().startsWith(base)) external.push(r.url()); });
  await page.goto(base);
  return { ctx, page, errors, external };
};

try {
  for (const width of sizes) {
    const height = width < 700 ? 844 : 900;
    const { ctx, page, errors, external } = await visit(chrome, width, height);
    const info = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      sections: document.querySelectorAll('main > section').length,
      dialog: document.querySelector('[data-consent-dialog]').tagName,
      fontDisplay: getComputedStyle(document.querySelector('h1')).fontFamily,
      broken: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src),
      ctas: [...document.querySelectorAll('a[href^="https://wa.me/"]')].map(a => ({ url: a.href, rect: a.getBoundingClientRect().width, height: a.getBoundingClientRect().height, rel: a.rel }))
    }));
    assert.equal(info.overflow, 0, `${width}px overflow`);
    assert.equal(info.sections, 7);
    assert.equal(info.dialog, 'DIALOG');
    assert.match(info.fontDisplay, /Georgia/);
    assert.deepEqual(info.broken, []);
    assert.equal(info.ctas.length >= 3, true);
    for (const cta of info.ctas) {
      assert.equal(new URL(cta.url).pathname, '/393514376149');
      assert.ok(new URL(cta.url).searchParams.get('text').includes('Natale 2026'));
      assert.ok(cta.rect > 0 && cta.height >= 44);
      assert.ok(cta.rel.includes('noopener'));
    }
    await page.locator('[data-consent-action="customize"]').click();
    assert.equal(await page.locator('[data-consent-dialog]').evaluate(e => e.open), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-consent-dialog]').evaluate(e => e.open), false);
    await page.locator('[data-consent-action="reject"]').first().click();
    for (let n = 1; n <= 7; n++) {
      const section = page.locator('main > section').nth(n - 1);
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(180);
      if ((width === 390 || width === 1440) && n <= 7) {
        await page.screenshot({ path: `/tmp/il-desco-qa-${width}-section-${n}.png` });
      }
    }
    await page.waitForTimeout(1200);
    const state = await page.evaluate(() => ({ triggers: window.ScrollTrigger?.getAll().length,
      visibleImagesBroken: [...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && i.complete && !i.naturalWidth; }).map(i => i.currentSrc) }));
    assert.deepEqual(state.visibleImagesBroken, []);
    assert.ok(state.triggers > 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    await ctx.close();
    console.log(`✓ Chrome ${width}×${height}`);
  }

  for (const [width, height] of [[390, 844], [844, 390], [820, 1180], [1180, 820]]) {
    const { ctx, page } = await visit(chrome, width, height);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('[data-consent-action="customize"]').click();
    assert.equal(await page.locator('[data-consent-dialog]').isVisible(), true);
    await ctx.close(); console.log(`✓ orientation ${width}×${height}`);
  }

  const { ctx, page } = await visit(chrome, 390, 844, { reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(() => window.ScrollTrigger.getAll().length), 0);
  await page.locator('[data-consent-action="reject"]').first().click();
  await page.locator('[data-section-05]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  assert.equal(await page.locator('[data-section-05]').isVisible(), true);
  await ctx.close();

  // Reflow stress: 320 CSS px with 200% zoom is narrower than the usual 320px viewport.
  const zoom = await visit(chrome, 320, 640);
  await zoom.page.locator('[data-consent-action="reject"]').first().click();
  await zoom.page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  const reflow = await zoom.page.locator('[data-finale-cta]').evaluate(el => ({
    scrollWidth: document.documentElement.scrollWidth,
    viewport: innerWidth,
    ctaRight: el.getBoundingClientRect().right,
    iconRight: el.querySelector('span:last-child').getBoundingClientRect().right
  }));
  assert.equal(reflow.scrollWidth, reflow.viewport);
  assert.ok(reflow.iconRight <= reflow.ctaRight);
  await zoom.ctx.close();

  const firefoxBrowser = await firefox.launch({ headless: true }).catch(e => { findings.push(`Firefox unavailable: ${e.message.slice(0, 180)}`); return null; });
  // WebKit upgrades HTTP localhost asset requests under upgrade-insecure-requests.
  // Without local TLS its layout would be tested with no stylesheet, a false positive.
  const webkitBrowser = process.env.TEST_TLS_CERT
    ? await webkit.launch({ headless: true }).catch(e => { findings.push(`WebKit unavailable: ${e.message.slice(0, 180)}`); return null; })
    : null;
  if (!process.env.TEST_TLS_CERT) findings.push('WebKit requires local HTTPS with TEST_TLS_CERT and TEST_TLS_KEY');
  for (const [name, browser] of [['Firefox', firefoxBrowser], ['WebKit', webkitBrowser]]) {
    if (!browser) continue;
    console.log(`${name} ${browser.version()}`);
    for (const width of [390, 1440]) {
      const { ctx, page, errors, external } = await visit(browser, width, 900);
      assert.equal(await page.locator('main > section').count(), 7);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.locator('[data-consent-action="customize"]').click();
      assert.equal(await page.locator('[data-consent-dialog]').evaluate(e => e.open), true);
      await page.keyboard.press('Escape');
      await page.locator('[data-consent-action="reject"]').first().click();
      assert.deepEqual(errors, []); assert.deepEqual(external, []);
      await ctx.close(); console.log(`✓ ${name} ${width}`);
    }
    await browser.close();
  }
  for (const f of findings) console.log(`NOT TESTED ${f}`);
} finally { await chrome.close(); }