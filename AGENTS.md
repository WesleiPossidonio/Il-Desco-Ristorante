# Instruções do projeto — Il Desco

> Atualização de homologação v2: o guia histórico abaixo documenta a landing anterior e **não descreve** a implementação atual. Para este commit, prevalecem as regras a seguir.

- Trabalhe na branch de homologação; não faça merge ou push em `main` nem publique no domínio oficial sem autorização específica e confirmação da configuração Netlify.
- Preserve a landing aprovada: sete seções, animações e conteúdo, sem adicionar rastreadores ou novos menus.
- A saída pública de `npm run build` é exclusivamente `dist/`, com quatro documentos e os assets aprovados em `scripts/build.mjs`. Não versione `dist/`, minutas jurídicas, PDFs não aprovados, originais de fotografias ou credenciais.
- A implementação é HTML estático (`index.html`), Tailwind (`src/input.css`), JavaScript (`public/assets/`) e scripts Node (`scripts/`). Não reintroduza templates ou a arquitetura antiga de `content/`.
- `netlify.toml` contém CSP, cache e redirecionamentos jurídicos. Confirme a configuração remota da Netlify antes de qualquer publicação.
- Execute `npm ci`, `npm run build` e os testes locais em `tests/` com o servidor simulado de `tests/server.mjs`; consulte `SECURITY-DEPLOY.md`. Não apresente medições locais como medições da Netlify.
- Os documentos em `docs/` registram o histórico da implementação anterior; não são instruções operacionais para esta versão.
## Escopo e fluxo
- Landing independente para cene aziendali di Natale 2026, inteiramente em italiano.
- Trabalhar em feature/landing-natale-2026; preservar a página provisória de main.
- Commits organizados e PR para revisão. Não fazer merge, publicar campanha, alterar branch de produção ou DNS sem autorização explícita.
- Inspecionar estado e alterações antes de editar; não sobrescrever trabalho existente.
## Arquitetura
- HTML5 semântico, Tailwind compilado e JavaScript ES modules. Node somente como build.
- Sem React, Next.js, Vite, backend, CMS, banco de dados, login, formulários, reservas ou checkout.
- Conteúdo editorial em content/landing.json; conteúdo essencial presente no HTML estático entregue.
- Adicionar arquivos somente quando tiverem função real; build pequeno e reproduzível com lockfile.
## Design e conteúdo
- Captura recebida em 27/11/2026. Responsável autorizou refinar o layout com direção UI/UX minimalista, mantendo identidade editorial e escopo.
- Sem header convencional nem navegação sticky. Hero: “Il Natale si vive insieme.”
- Cinco áreas: Hero, apresentação, dois menus oficiais, restaurante e CTA final verde profundo.
- Usar a imagem natalina aprovada no Hero, identificando sua natureza conceitual quando necessário; fotos oficiais para representar o espaço físico.
- Não inventar menus, preços, pratos, telefone, endereço, diferenciais ou identificadores.
- Confirmar logo atual: o PDF encontrado em logo vecchio não deve ser adotado automaticamente.
- Centralizar tokens e preservar tipografia da referência; fontes locais com licença verificada.
## Contato e privacidade
- WhatsApp oficial confirmado; número e mensagem centralizados; encodeURIComponent na mensagem.
- Contato deve funcionar sem Analytics e sem aguardar envio de eventos.
- Não carregar rastreadores não essenciais antes de consentimento válido; interação genérica não é consentimento.
- Aceitar, rejeitar, configurar e revogar quando houver CMP; rejeição não bloqueia conteúdo.
- GTM, GA4, Ads, Meta e Clarity somente com configuração e autorização disponíveis.
- Eventos previstos: whatsapp_click por posição, menu_view e menu_download. Clique não equivale a reserva.
- Não inventar políticas ou dados legais; confirmar cobertura iubenda no subdomínio.
## Qualidade e entrega
- Mobile-first; HTML acessível, foco visível, headings corretos, contraste e áreas de toque.
- Hero sem lazy loading e imagens com dimensões. Responsável autorizou formatos originais nesta etapa; conversão posterior. Lazy loading abaixo da dobra.
- Movimento discreto com transform/opacity e prefers-reduced-motion; conteúdo visível sem JS.
- SEO italiano, metadados, OG e JSON-LD apenas com fatos verificados; prévias sem indexação.
- Canonical de produção somente após validar URL final. Nenhum segredo em arquivos públicos.
- Documentar decisões e bloqueios; registrar somente testes e métricas realmente executados.
- Lighthouse alvo: performance 90+, acessibilidade/boas práticas/SEO 95+; metas não são resultados.
