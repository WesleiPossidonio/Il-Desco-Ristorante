# Etapa 10 — entrega técnica, não publicada

## Fonte de verdade e limites

- Canonical e sitemap: `https://eventi.ildescopadova.com/` (URL informada pelo cliente).
- `index.html` contém title, description, Open Graph, Twitter Card e JSON-LD estáticos.
- O JSON-LD descreve somente o restaurante (nome, site, cidade, região, país,
  foto existente) e a página; não afirma horários, nota, avaliações, telefone,
  endereço completo ou datas e disponibilidade da campanha.
- `robots.txt` permite acesso; `sitemap.xml` contém só a home.
- As minutas jurídicas continuam `noindex` e protegidas por redirects forçados
  na Netlify; **nenhum arquivo desta etapa foi enviado à produção**. Antes de
  publicar, obter aprovação jurídica e remover os redirects conforme
  `PRIVACY-ACTIVATION.md`; caso contrário os links legais seguirão redirecionando.
- No momento da auditoria, `https://eventi.ildescopadova.com/` apresentava
  uma página provisória com `noindex, nofollow`. Não confundir esse HTML remoto
  com o projeto local. Não há como verificar indexação da nova landing sem deploy.

## Pendências antes e depois de publicação autorizada

1. Confirmar com o cliente o domínio final, nome oficial, relação com o site
   institucional, dados locais verificáveis e se a oferta de Natal 2026 continua
   atual. Após a campanha, atualizar ou retirar conteúdo sazonal, social e sitemap.
2. Aprovar políticas e disponibilizar páginas jurídicas finais antes de abrir
   a landing ao público. A Etapa 09 continua separada e pendente.
3. Configurar HTTPS, redirecionamentos host/protocolo e domínio na Netlify;
   validar que a resposta final da home é 200, indexável, com canonical correto.
4. Verificar em produção `robots.txt`, `sitemap.xml`, imagem OG, favicon,
   renderização sem JS, Rich Results Test e compartilhamento social (depende de
   crawlers externos; não é garantido pela validação local).
5. Submeter propriedade e sitemap ao Google Search Console após autorização;
   monitorar relatório de indexação e Core Web Vitals reais. Revisar perfil
   comercial local apenas com dados confirmados. Não presumir posicionamento,
   presença em AI Overviews ou recursos especiais de rich results.

## Verificação local

`npm run build`, `node tests/seo.mjs`, `node tests/privacy.mjs`.
O teste de SEO usa navegador com JavaScript desativado, valida head e JSON-LD,
confere fotos, sete seções, CTAs, ausência de chamadas externas, páginas
jurídicas noindex e recursos locais HTTP 200. Não substitui testes de indexação
nem validadores públicos depois do deploy.