# Il Desco — landing Natal 2026

Esta branch prepara a nova landing estática para homologação. A página oficial não deve ser substituída sem autorização explícita e confirmação da configuração de produção da Netlify.

## Build

Node.js 22 e npm: execute `npm ci` e `npm run build`. A saída publicada é `dist/`, gerada a partir de `index.html`, `404.html`, `robots.txt`, `sitemap.xml`, `src/input.css` e dos assets explicitamente permitidos em `scripts/build.mjs`. Não versione `dist/`.

`netlify.toml` declara build, diretório de publicação, CSP, cache e redirects jurídicos. Confira a configuração remota da Netlify antes de qualquer push ou merge; `main` contém o histórico do site existente. As minutas jurídicas e os PDFs oficiais não integram a nova saída de build. Rastreamento opcional está desativado.

## Verificação local

Com `dist/` gerado, inicie `TEST_PORT=4192 node tests/server.mjs` e execute, em outro terminal, `TEST_PORT=4192 node tests/seo.mjs`, `TEST_PORT=4192 node tests/privacy.mjs` e `TEST_PORT=4192 node tests/security.mjs`. Para QA WebKit via HTTPS local, siga `SECURITY-DEPLOY.md`. O servidor de teste simula a configuração; não substitui verificações HTTP e TLS na Netlify.

Os testes de navegador locais em `tests/` usam uma instalação Playwright externa ao repositório. Sua execução em CI requer parametrizar essa dependência e instalar os navegadores; o workflow atual valida apenas o build e o diff.
