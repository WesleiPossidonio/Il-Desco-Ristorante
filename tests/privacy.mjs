import assert from 'node:assert/strict';
import { chromium } from '/home/wpossidonio/.nvm/versions/node/v22.23.1/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';
import { createConsentManager, validateRecord, storageKey } from '../public/assets/consent.js';
import { createScriptManager, deniedGoogleConsent } from '../public/assets/tracking.js';
import { policyVersion } from '../public/assets/privacy-config.js';

const base = `http://localhost:${process.env.TEST_PORT || 4173}`;
let total = 0;
const check = (name, fn) => { fn(); total++; console.log('✓', name); };
const now = new Date('2026-12-01T12:00:00.000Z');
const sample = { schemaVersion: 1, policyVersion, preferences: { necessary: true, analytics: false, marketing: false }, action: 'reject_all', createdAt: now.toISOString(), updatedAt: now.toISOString() };
const memory = () => { const data = new Map(); return { getItem: k => data.get(k) || null, setItem: (k, v) => data.set(k, v) }; };
check('validates legitimate record', () => assert.ok(validateRecord(sample, now)));
check('rejects invalid record, schema, policy and future dates', () => {
  for (const value of [{ ...sample, policyVersion: 'old' }, { ...sample, schemaVersion: 2 }, { ...sample, updatedAt: 'invalid' }, { ...sample, updatedAt: '2027-01-01T00:00:00.000Z' }, { ...sample, preferences: { necessary: false, analytics: true, marketing: true } }]) assert.equal(validateRecord(value, now), null);
});
check('six calendar months including leap-month end', () => {
  const jan = { ...sample, createdAt: '2024-01-31T12:00:00.000Z', updatedAt: '2024-01-31T12:00:00.000Z' };
  assert.ok(validateRecord(jan, new Date('2024-07-30T12:00:00.000Z')));
  assert.equal(validateRecord(jan, new Date('2024-07-31T12:00:00.000Z')), null);
});
check('storage failure stays restrictive', () => {
  const broken = { getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('blocked'); } };
  const manager = createConsentManager(broken, createScriptManager(), () => now);
  assert.equal(manager.acceptAll(), false); assert.equal(manager.getState().preferences.analytics, false);
});
check('disabled or unconfigured services cannot initialize, duplicate initialization blocked', () => {
  let count = 0, sent = 0;
  const adapters = { test: { start: ({ canSend }) => { count++; if (canSend()) sent++; }, stop: () => true } };
  const manager = createScriptManager({ test: { enabled: false, id: 'LOCAL_ONLY', category: 'analytics' } }, adapters);
  manager.firstInteraction(); manager.update({ necessary: true, analytics: true, marketing: false }); assert.equal(count, 0);
  const missing = createScriptManager({ test: { enabled: true, id: null, category: 'analytics' } }, adapters);
  missing.firstInteraction(); missing.update({ necessary: true, analytics: true, marketing: false }); assert.equal(count, 0);
  const active = createScriptManager({ test: { enabled: true, id: 'LOCAL_ONLY', category: 'analytics' } }, adapters);
  active.update({ necessary: true, analytics: true, marketing: false }); assert.equal(count, 0);
  active.firstInteraction(); active.firstInteraction(); active.update({ necessary: true, analytics: true, marketing: false });
  assert.equal(count, 1); assert.equal(sent, 1);
  active.update({ necessary: true, analytics: false, marketing: false }); assert.equal(active.canRun('test'), false);
  assert.deepEqual(active.getConsentState(), deniedGoogleConsent);
});
check('first interaction without consent and consent without service remain blocked', () => {
  const mgr = createConsentManager(memory(), createScriptManager(), () => now);
  mgr.scripts.firstInteraction(); assert.equal(mgr.scripts.canRun('googleAnalytics'), false);
  mgr.acceptAll(); assert.equal(mgr.scripts.canRun('googleAnalytics'), false);
  mgr.revoke(); assert.equal(mgr.getState().preferences.analytics, false);
});

const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
try {
  for (const [width, height] of [[1440, 900], [768, 900], [390, 844], [320, 640]]) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    const page = await ctx.newPage(), external = [];
    page.on('request', request => { if (!request.url().startsWith(base)) external.push(request.url()); });
    await page.goto(base);
    await page.waitForTimeout(1600);
    assert.equal(await page.locator('[data-consent-banner]').isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(external.length, 0, `unexpected network requests: ${external}`);
    assert.equal(await page.locator('main > section').count(), 7);
    assert.ok((await page.locator('a[href^="https://wa.me/"]').first().getAttribute('href')).includes('wa.me'));
    if (width === 1440 || width === 390) await page.screenshot({ path: `/tmp/il-desco-banner-${width}.png` });
    await page.locator('[data-consent-action="customize"]').click();
    assert.equal(await page.locator('[data-consent-dialog]').evaluate(el => el.open), true);
    if (width === 1440) await page.screenshot({ path: '/tmp/il-desco-modal.png' });
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-consent-dialog]').evaluate(el => el.open), false);
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.consentAction), 'customize');
    await page.locator('[data-consent-action="reject"]').first().click();
    assert.equal(await page.locator('[data-consent-banner]').isVisible(), false);
    assert.equal(JSON.parse(await page.evaluate(key => localStorage.getItem(key), storageKey)).action, 'reject_all');
    await page.reload(); assert.equal(await page.locator('[data-consent-banner]').isVisible(), false);
    await page.locator('[data-open-privacy]').first().click();
    assert.equal(await page.locator('input[name="analytics"]').isChecked(), false);
    await page.locator('input[name="analytics"]').check();
    await page.getByRole('button', { name: 'Salva le preferenze' }).click();
    assert.equal(JSON.parse(await page.evaluate(key => localStorage.getItem(key), storageKey)).preferences.analytics, true);
    await page.locator('[data-open-privacy]').first().click();
    assert.equal(await page.locator('input[name="analytics"]').isChecked(), true);
    await page.locator('[data-consent-dialog] [data-consent-action="reject"]').click();
    assert.equal(JSON.parse(await page.evaluate(key => localStorage.getItem(key), storageKey)).preferences.analytics, false);
    await ctx.close(); total++; console.log('✓ browser viewport', width);
  }
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(base); await p.locator('[data-consent-action="close"]').click();
  assert.equal(JSON.parse(await p.evaluate(key => localStorage.getItem(key), storageKey)).action, 'reject_all');
  await p.evaluate(key => localStorage.setItem(key, '{broken'), storageKey); await p.reload();
  assert.equal(await p.locator('[data-consent-banner]').isVisible(), true);
  await p.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [storageKey, { ...sample, policyVersion: 'incompatible' }]); await p.reload();
  assert.equal(await p.locator('[data-consent-banner]').isVisible(), true);
  await p.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [storageKey, { ...sample, createdAt: '2026-01-01T12:00:00.000Z', updatedAt: '2026-01-01T12:00:00.000Z' }]); await p.reload();
  assert.equal(await p.locator('[data-consent-banner]').isVisible(), true);
  await p.locator('[data-consent-action="accept"]').first().click();
  assert.equal(JSON.parse(await p.evaluate(key => localStorage.getItem(key), storageKey)).action, 'accept_all');
  const tab = await ctx.newPage(); await tab.goto(base); assert.equal(await tab.locator('[data-consent-banner]').isVisible(), false);
  await p.locator('[data-open-privacy]').first().click(); await p.locator('[data-consent-dialog] [data-consent-action="reject"]').click();
  await tab.waitForFunction(key => JSON.parse(localStorage.getItem(key)).action === 'reject_all', storageKey);
  assert.equal(await tab.locator('[data-consent-banner]').isVisible(), false);
  for (const slug of ['privacy-policy', 'cookie-policy']) {
    const response = await p.request.get(`${base}/${slug}.html`, { maxRedirects: 0 });
    assert.equal(response.status(), 302);
  }
  await ctx.close(); total++; console.log('✓ browser edge cases, tabs and unpublished legal drafts');
  const nojs = await browser.newContext({ javaScriptEnabled: false });
  const nojsPage = await nojs.newPage(); const requests = [];
  nojsPage.on('request', r => { if (!r.url().startsWith(base)) requests.push(r.url()); });
  await nojsPage.goto(base); assert.equal(requests.length, 0); assert.equal(await nojsPage.locator('a[href^="https://wa.me/"]').count() > 0, true);
  await nojs.close(); total++; console.log('✓ JS disabled, WhatsApp anchor and no vendor requests');
  const denied = await browser.newContext();
  await denied.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw Error('denied'); } }));
  const deniedPage = await denied.newPage(); await deniedPage.goto(base);
  await deniedPage.locator('[data-consent-action="accept"]').first().click();
  assert.equal(await deniedPage.locator('[data-consent-banner]').isVisible(), true);
  assert.equal(await deniedPage.locator('[data-consent-feedback]').first().textContent() !== '', true);
  await denied.close(); total++; console.log('✓ browser storage unavailable stays restricted');
  const reduced = await browser.newContext({ reducedMotion: 'reduce' }); const r = await reduced.newPage();
  await r.goto(base); assert.equal(await r.locator('[data-consent-banner]').evaluate(el => getComputedStyle(el).animationName), 'none'); await reduced.close();
  total++; console.log('✓ reduced motion');
} finally { await browser.close(); }
console.log(`${total} checks passed`);