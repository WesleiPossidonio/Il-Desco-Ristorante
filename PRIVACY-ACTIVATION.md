# Etapa 08 — homologação, não publicar como solução jurídica final

As páginas `/privacy-policy.html` e `/cookie-policy.html` são minutas `noindex`;
`netlify.toml` força seu redirecionamento em produção enquanto não aprovadas.
Isso significa que os links jurídicos no rodapé não levam às minutas em Netlify;
**não fazer deploy desta etapa como se fosse uma política publicada**. Revisar
e aprovar ambas as páginas antes de remover os redirecionamentos e publicar.

## Aprovações necessárias

- Confirmar controlador, endereço, Partita IVA, e-mail de privacidade e DPO (se aplicável).
- Definir bases jurídicas por finalidade, retenção de logs, mensagens e solicitações.
- Confirmar contratos/papéis de Netlify e WhatsApp e eventuais transferências.
- Validar fornecedores de análise/marketing, finalidades autorizadas,
  transferências, inventário de cookies e eventual personalização publicitária.
- Confirmar GTM, GA4, Ads + conversion label, Meta Pixel, Clarity IDs.
- Aprovar textos e período de validade da escolha; somente então substituir
  `policyVersion = '1.0-draft'` por versão da política efetivamente aprovada.

## Ativação técnica futura (requer nova implementação e testes)

`public/assets/privacy-config.js` centraliza flags e IDs; **apenas preencher IDs
e ativar flags NÃO carrega scripts**. Isso é intencional. Criar adapters de código
próprio, um por serviço, com `start({id, canSend, consent})` e `stop()`; registrar
os adapters em `createScriptManager`. `start` só é chamado após consentimento
válido, interação real e configuração habilitada. Todas as chamadas/eventos
devem consultar `canSend()` imediatamente antes de disparar; `stop()` deve
interromper envios futuros e limpar somente dados first-party pertencentes ao
adapter quando possível. Se `stop()` não garantir desligamento, retorna false
para recarregar a página; remover elemento script não basta. Jamais enviar
eventos pendentes pré-consentimento. GTM precisa de bloqueio interno de cada tag
e não deve contornar o gate; não carregar GTM por padrão. Para Google Basic
Consent Mode v2, enviar estado negado como default **antes** de iniciar tags
autorizadas e atualizar estados após alterações, sem pings no estado negado;
`ad_user_data` e `ad_personalization` permanecem negados até existirem
finalidades e escolhas explícitas apropriadas. Adapters devem implementar
`updateConsent(state)` para atualizar tags já inicializadas.
Auditar cookies, rede, revogação e funcionamento sem JS antes de liberar.

## Evidência de consentimento

O localStorage contém apenas a preferência neste navegador e pode ser apagado
ou adulterado; **não prova isoladamente** a obtenção válida do consentimento.
Antes de ativar rastreadores, o controlador deve definir estratégia proporcional
de comprovação: texto/versionamento da interface e política, data e decisão por
finalidade, evidência de apresentação e retirada, retenção e controles de acesso
do eventual registro; avaliar base legal, minimização e necessidade de registro
servidor com assessoria jurídica. Nenhum log remoto foi implementado.

## Reutilização

Adaptar marca/textos na camada HTML/CSS; revisar `policyVersion`, inventário,
registro técnico e contratos por projeto. A lógica central de `consent.js`
continua independente dos fornecedores; `tracking.js` só autoriza adapters
explícitos. Revisar legalmente antes de reutilizar.