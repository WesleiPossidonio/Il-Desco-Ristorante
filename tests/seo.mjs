import assert from 'node:assert/strict';
import { chromium } from '/home/wpossidonio/.nvm/versions/node/v22.23.1/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';

const root = `http://localhost:${process.env.TEST_PORT || 4173}`;
const canonical = 'https://eventi.ildescopadova.com/';
const whatsappMessage = 'Buongiorno! Ho visitato la vostra pagina dedicata alle cene aziendali di Natale 2026 e sarei interessato a ricevere maggiori informazioni sui menù e sulle disponibilità. Grazie!';
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
let checks = 0;
const pass = name => { checks++; console.log(`✓ ${name}`); };

try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: false });
    const page = await context.newPage();
    const external = [];
    page.on('request', request => { if (!request.url().startsWith(root)) external.push(request.url()); });
    await page.goto(root);
    const info = await page.evaluate(() => {
      const meta = selector => [...document.querySelectorAll(selector)].map(node => node.content);
      const schema = [...document.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent));
      return {
        lang: document.documentElement.lang,
        title: document.title,
        description: meta('meta[name="description"]'),
        canonical: [...document.querySelectorAll('link[rel="canonical"]')].map(node => node.href),
        ogUrl: meta('meta[property="og:url"]'),
        ogImage: meta('meta[property="og:image"]'),
        twitterImage: meta('meta[name="twitter:image"]'),
        favicon: document.querySelector('link[rel="icon"]')?.href,
        robots: meta('meta[name="robots"]'),
        schema,
        headingCounts: { h1: document.querySelectorAll('main h1').length, h2: document.querySelectorAll('main h2').length },
        sections: document.querySelectorAll('main > section').length,
        whatsapp: [...document.querySelectorAll('main a[href^="https://wa.me/"]')].map(node => node.href),
        body: document.querySelector('main').innerText,
        overflow: document.documentElement.scrollWidth > innerWidth,
        imageMissingAlt: [...document.images].filter(node => !node.hasAttribute('alt')).length,
        imagesBroken: [...document.images].filter(node => node.complete && node.naturalWidth === 0).map(node => node.src)
      };
    });
    assert.equal(info.lang, 'it');
    assert.match(info.title, /Cene aziendali di Natale 2026 a Padova/);
    assert.equal(info.description.length, 1);
    assert.deepEqual(info.canonical, [canonical]);
    assert.deepEqual(info.ogUrl, [canonical]);
    assert.equal(info.ogImage.length, 1);
    assert.deepEqual(info.twitterImage, info.ogImage);
    assert.ok(info.favicon?.endsWith('/public/assets/favicon-64.png'));
    assert.equal(info.robots.length, 0);
    assert.equal(info.schema.length, 1);
    assert.deepEqual(info.schema[0]['@graph'].map(node => node['@type']), ['Restaurant', 'WebPage']);
    assert.equal(info.schema[0]['@graph'][0].address.addressLocality, 'Padova');
    assert.equal(info.schema[0]['@graph'][1].url, canonical);
    assert.equal(info.headingCounts.h1, 1);
    assert.ok(info.headingCounts.h2 >= 5);
    assert.equal(info.sections, 7);
    assert.ok(info.whatsapp.length >= 2);
    for (const href of info.whatsapp) {
      const url = new URL(href);
      assert.equal(url.origin, 'https://wa.me');
      assert.equal(url.pathname, '/393409125717');
      assert.equal(url.searchParams.get('text'), whatsappMessage);
      assert.equal(url.search.slice('?text='.length), encodeURIComponent(whatsappMessage));
    }
    assert.match(info.body, /Tradizione di Natale/);
    assert.match(info.body, /€ 35,00/);
    assert.equal(info.imageMissingAlt, 0);
    assert.deepEqual(info.imagesBroken, []);
    assert.equal(info.overflow, false);
    assert.deepEqual(external, []);
    await context.close();
    pass(`render HTML sem JavaScript ${width}px: conteúdo, semântica, imagens, rede e metadados`);
  }

  const page = await browser.newPage();
  for (const [path, type] of [
    ['/robots.txt', 'text/plain'], ['/sitemap.xml', 'xml'],
    ['/public/assets/natale-social-1200x630.jpg', 'image/jpeg'],
    ['/public/assets/favicon-64.png', 'image/png']
  ]) {
    const response = await page.request.get(root + path);
    assert.equal(response.status(), 200, path);
    assert.ok(response.headers()['content-type'].includes(type), path);
  }
  assert.match(await (await page.request.get(root + '/robots.txt')).text(), /^Sitemap: https:\/\/eventi\.ildescopadova\.com\/sitemap\.xml/m);
  const sitemap = await (await page.request.get(root + '/sitemap.xml')).text();
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]), [canonical]);
  assert.doesNotMatch(sitemap, /privacy-policy|cookie-policy/);
  pass('robots, sitemap, imagem social e favicon acessíveis e coerentes');

  for (const slug of ['privacy-policy', 'cookie-policy']) {
    const result = await page.request.get(`${root}/${slug}.html`, { maxRedirects: 0 });
    assert.equal(result.status(), 302);
    assert.equal(result.headers().location, '/index.html');
  }
  pass('minutas jurídicas indisponíveis no pacote de produção');
  await page.close();
} finally {
  await browser.close();
}
console.log(`${checks} grupos de verificação SEO aprovados`);