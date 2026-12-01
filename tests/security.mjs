import assert from 'node:assert/strict';
import { readdir, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { chromium } from '/home/wpossidonio/.nvm/versions/node/v22.23.1/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';

const dist = resolve(import.meta.dirname, '../dist');
const base = `http://localhost:${process.env.TEST_PORT || 4173}`;
const entries = await readdir(dist);
assert.deepEqual(entries.sort(), ['404.html', 'index.html', 'public', 'robots.txt', 'sitemap.xml']);
const assets = await readdir(join(dist, 'public/assets'));
assert.ok(assets.includes('rede-lossless.webp') && !assets.includes('rede.png'));
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [], external = [], violations = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (!r.url().startsWith(base)) external.push(r.url()); });
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) frame.evaluate(() => document.addEventListener('securitypolicyviolation', e => {
      window.__cspViolations ??= [];
      window.__cspViolations.push([e.effectiveDirective, e.blockedURI]);
    })).catch(() => {});
  });
  const response = await page.goto(base);
  const headers = response.headers();
  assert.match(headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.match(headers['content-security-policy'], /script-src 'self' 'sha256-/);
  assert.ok(!headers['content-security-policy'].includes('unsafe-'));
  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.equal(headers['x-frame-options'], 'DENY');
  assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.equal(headers['cache-control'], 'public, max-age=0, must-revalidate');
  assert.equal(await page.locator('main > section').count(), 7);
  assert.equal(await page.locator('script[type="application/ld+json"]').count(), 1);
  assert.equal(await page.locator('[data-consent-banner]').isVisible(), true);
  await page.locator('[data-consent-action="customize"]').click();
  assert.equal(await page.locator('[data-consent-dialog]').evaluate(el => el.open), true);
  await page.keyboard.press('Escape');
  await page.locator('[data-consent-action="reject"]').first().click();
  for (const selector of ['[data-section-02]', '[data-section-03]', '[data-section-04]', '[data-section-05]', '[data-section-06]', '[data-section-07]']) {
    await page.locator(selector).scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
  }
  await page.waitForTimeout(1500);
  assert.ok(await page.evaluate(() => window.ScrollTrigger.getAll().length > 0));
  assert.deepEqual(await page.evaluate(() => window.__cspViolations || []), []);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  await page.screenshot({ path: '/tmp/il-desco-security-desktop.png', fullPage: true });

  // Controlled negative tests use a separate page: no visitor traffic and no external requests are made.
  await page.goto(base);
  const blocked = await page.evaluate(async () => {
    const violations = [];
    document.addEventListener('securitypolicyviolation', e => violations.push(e.effectiveDirective));
    const script = document.createElement('script'); script.textContent = 'window.__untrustedExecuted = true'; document.body.append(script);
    try { await fetch('https://blocked.example.invalid/test'); } catch {}
    await new Promise(r => setTimeout(r, 250));
    return { executed: window.__untrustedExecuted === true, violations };
  });
  assert.equal(blocked.executed, false);
  assert.ok(blocked.violations.includes('script-src-elem'));
  assert.ok(blocked.violations.includes('connect-src'));

  // frame-ancestors is enforced on the framed response, not the page embedding it.
  const other = await browser.newContext();
  await other.route('http://attacker.example.test/**', route => route.fulfill({ contentType: 'text/html', body: `<iframe src="${base}/"></iframe>` }));
  const attacker = await other.newPage();
  await attacker.goto('http://attacker.example.test/');
  await attacker.waitForTimeout(350);
  assert.equal(await attacker.locator('iframe').contentFrame().locator('main > section').count(), 0);
  await other.close();

  for (const path of ['/.git/config', '/.env', '/references/', '/tests/', '/node_modules/', '/SEO-HANDOFF.md', '/package-lock.json', '/privacy-policy.html.bak', '/public/assets/rede.png', '/public/assets/Img-Hero.png', '/missing-url']) {
    const r = await page.request.get(base + path, { maxRedirects: 0 });
    assert.equal(r.status(), 404, path);
    assert.match(await r.text(), /Pagina non trovata/);
  }
  for (const path of ['/privacy-policy', '/cookie-policy', '/privacy-policy.html', '/cookie-policy.html']) {
    const r = await page.request.get(base + path, { maxRedirects: 0 });
    assert.equal(r.status(), 302, path);
    assert.equal(r.headers().location, '/index.html');
  }
  assert.equal((await page.request.get(base + '/public/assets/rede-lossless.webp')).status(), 200);
  assert.equal((await page.request.get(base + '/public/assets/styles.css')).headers()['cache-control'], 'public, max-age=0, must-revalidate');
  assert.equal((await page.request.get(base + '/public/assets/hero-900.webp')).headers()['cache-control'], 'public, max-age=86400, must-revalidate');
  assert.equal((await page.request.get(base + '/public/assets/natale-social-1200x630.jpg')).headers()['cache-control'], 'public, max-age=0, must-revalidate');
  assert.equal((await page.request.get(base + '/404.html')).status(), 200);
  assert.ok((await stat(join(dist, '404.html'))).size > 0);
  await context.close();

  for (const [width, height, reduced] of [[768, 900, false], [390, 844, false], [320, 640, false], [390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const mobile = await ctx.newPage();
    const missing = [], violations = [], failures = [];
    mobile.on('requestfailed', r => failures.push(r.url()));
    mobile.on('pageerror', e => failures.push(e.message));
    mobile.on('request', r => { if (!r.url().startsWith(base)) failures.push(r.url()); });
    await mobile.goto(base);
    await mobile.evaluate(() => document.addEventListener('securitypolicyviolation', e => window.__violations = [...(window.__violations || []), e.effectiveDirective]));
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await mobile.locator('main > section').count(), 7);
    assert.match(await mobile.locator('[data-finale-cta]').getAttribute('href'), /^https:\/\/wa\.me\/393514376149\?text=/);
    await mobile.locator('[data-consent-action="reject"]').first().click();
    for (const selector of ['[data-section-02]', '[data-section-03]', '[data-section-04]', '[data-section-05]', '[data-section-06]', '[data-section-07]']) {
      await mobile.locator(selector).scrollIntoViewIfNeeded();
      await mobile.waitForTimeout(300);
    }
    // Lazy loading can still be pending during a fast scroll: wait for visible images to settle.
    await mobile.waitForTimeout(2300);
    const loaded = await mobile.evaluate(() => ({
      missing: [...document.images].filter(img => img.getBoundingClientRect().top < innerHeight && img.getBoundingClientRect().bottom > 0 && (!img.complete || !img.naturalWidth)).map(img => img.currentSrc),
      active: window.ScrollTrigger.getAll().length,
      font: getComputedStyle(document.querySelector('h1')).fontFamily,
      requests: performance.getEntriesByType('resource').filter(r => /\.(woff2?|ttf)(\?|$)/.test(r.name)).length,
      violations: window.__violations || []
    }));
    missing.push(...loaded.missing);
    assert.deepEqual(missing, []);
    assert.deepEqual(failures, []);
    assert.deepEqual(loaded.violations, []);
    assert.equal(loaded.requests, 0);
    assert.match(loaded.font, /Georgia/);
    if (reduced) assert.equal(loaded.active, 0); else assert.ok(loaded.active > 0);
    if (width === 390 && !reduced) await mobile.screenshot({ path: '/tmp/il-desco-security-mobile.png', fullPage: true });
    await ctx.close();
  }
  console.log('✓ CSP efetiva, bloqueios controlados, clickjacking, integridade do pacote, regressões e HTTP 404');
} finally { await browser.close(); }