import { cp, mkdir, readFile, readdir, rm, stat } from 'node:fs/promises';
import { join, resolve, relative } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist');
const assets = [
  'ScrollTrigger.min.js', 'call-action-1600.webp', 'call-action-2400.webp', 'call-action-960.webp',
  'consent.js', 'desco-ambiente-3be6791-1200.webp', 'desco-ambiente-3be6791-720.webp',
  'desco-natale-640.webp', 'desco-natale-768.webp', 'imageAbout-360.webp', 'imageAbout-700.webp',
  'favicon-64.png', 'gsap.min.js', 'hero-1600.webp', 'hero-900.webp', 'hero.js',
  'logo-hero.png', 'mosaico-01.webp', 'mosaico-02.webp', 'mosaico-03.webp',
  'Pranzo di Natale.jpeg', 'Menu 31 dicembre.jpeg', 'Pranzo-di-Natale.pdf', 'Menu-31-dicembre.pdf',
  'Il_Desco_natale_di_mare_aggiornato.pdf', 'Il_Desco_sapori_di_inverno_aggiornato.pdf',
  'Il_Desco_tradizione_di_natale_aggiornato.pdf',
  'mosaico-04.webp', 'mosaico-05.webp', 'mosaico-06.webp', 'natale-social-1200x630.jpg',
  'privacy-config.js', 'rede-lossless.webp', 'section-02.js', 'section-03.js',
  'section-04.js', 'section-05.js', 'section-06.js', 'section-07.js', 'styles.css', 'tracking.js'
];

// Fail closed if HTML/CSS starts referencing another first-party asset without review.
const html = await readFile(join(root, 'index.html'), 'utf8');
const css = await readFile(join(root, 'public/assets/styles.css'), 'utf8');
const paths = [...(html + css).matchAll(/\/public\/assets\/([\w.-]+\.(?:js|css|png|jpe?g|webp|svg|pdf|woff2?))/g)].map(x => x[1]);
for (const name of paths) assert.ok(assets.includes(name), `Asset must be explicitly approved: ${name}`);
const jsonld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || [];
assert.equal(jsonld.length, 1, 'Expected exactly one JSON-LD block');
const body = jsonld[0].slice(jsonld[0].indexOf('>') + 1, -'</script>'.length);
const hash = createHash('sha256').update(body).digest('base64');
const config = await readFile(join(root, 'netlify.toml'), 'utf8');
const cspLine = config.split('\n').find(line => line.trimStart().startsWith('Content-Security-Policy ='));
// The CSP header is intentionally absent while marketing integrations are being validated.
// If a CSP is reintroduced, keep the JSON-LD hash synchronized with the structured data.
if (cspLine) assert.ok(cspLine.includes(`'sha256-${hash}'`), 'Update CSP JSON-LD hash when structured data changes');
assert.ok(config.includes('publish = "dist"'), 'Publish directory must be dist');
assert.ok(resolve(out) !== root && relative(root, out) === 'dist', 'Unsafe build directory');

await rm(out, { recursive: true, force: true });
await mkdir(join(out, 'public/assets'), { recursive: true });
for (const file of ['index.html', '404.html', 'robots.txt', 'sitemap.xml']) {
  await cp(join(root, file), join(out, file));
}
for (const name of assets) await cp(join(root, 'public/assets', name), join(out, 'public/assets', name));
const published = await readdir(join(out, 'public/assets'));
assert.deepEqual(published.sort(), assets.sort());
const bytes = (await Promise.all([...(await readdir(out)).filter(x => x !== 'public').map(x => stat(join(out, x))), ...published.map(x => stat(join(out, 'public/assets', x)))]))
  .reduce((sum, file) => sum + file.size, 0);
console.log(`Published ${published.length + 4} files, ${bytes} bytes to dist/`);