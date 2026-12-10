import { policyVersion } from './privacy-config.js';
import { createScriptManager } from './tracking.js';

export const storageKey = 'il-desco-consent-v1';
export const restricted = Object.freeze({ necessary: true, analytics: false, marketing: false });
const schemaVersion = 1;
const actions = ['accept_all', 'reject_all', 'custom'];

export function validateRecord(value, now = new Date()) {
  const exact = (object, keys) => object && !Array.isArray(object) &&
    Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object, key));
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !exact(value, ['schemaVersion', 'policyVersion', 'preferences', 'action', 'createdAt', 'updatedAt']) ||
      !exact(value.preferences, ['necessary', 'analytics', 'marketing']) ||
      value.schemaVersion !== schemaVersion || value.policyVersion !== policyVersion ||
      !actions.includes(value.action) || !value.preferences ||
      value.preferences.necessary !== true || typeof value.preferences.analytics !== 'boolean' ||
      typeof value.preferences.marketing !== 'boolean' ||
      typeof value.createdAt !== 'string' || typeof value.updatedAt !== 'string') return null;
  const created = new Date(value.createdAt);
  const updated = new Date(value.updatedAt);
  if (!Number.isFinite(created.valueOf()) || !Number.isFinite(updated.valueOf()) ||
      created.toISOString() !== value.createdAt || updated.toISOString() !== value.updatedAt ||
      created > updated || updated > now || created > now ||
      (value.action === 'reject_all' && (value.preferences.analytics || value.preferences.marketing)) ||
      (value.action === 'accept_all' && (!value.preferences.analytics || !value.preferences.marketing))) return null;
  // Six calendar months, not a fixed 180-day approximation.
  const expires = new Date(updated);
  const day = expires.getUTCDate();
  expires.setUTCDate(1);
  expires.setUTCMonth(expires.getUTCMonth() + 6);
  const lastDay = new Date(Date.UTC(expires.getUTCFullYear(), expires.getUTCMonth() + 1, 0)).getUTCDate();
  expires.setUTCDate(Math.min(day, lastDay));
  if (now >= expires) return null;
  return { ...value, preferences: { ...value.preferences } };
}

export function createConsentManager(storage, scripts = createScriptManager(), now = () => new Date()) {
  let record = null;
  const subscribers = new Set();
  function read() {
    try {
      const raw = storage.getItem(storageKey);
      return raw ? validateRecord(JSON.parse(raw), now()) : null;
    } catch { return null; }
  }
  record = read();
  scripts.update(record?.preferences || restricted);

  function getState() {
    // Expiry is checked again on access, including long-lived tabs.
    if (record && !validateRecord(record, now())) {
      record = null;
      scripts.update(restricted);
    }
    return { preferences: { ...(record?.preferences || restricted) }, action: record?.action || null,
      valid: Boolean(record), record: record ? { ...record, preferences: { ...record.preferences } } : null };
  }
  function notify(reload) {
    for (const listener of subscribers) listener(getState(), reload);
  }
  function save(preferences, action) {
    if (preferences?.necessary !== true || typeof preferences.analytics !== 'boolean' ||
        typeof preferences.marketing !== 'boolean' || !actions.includes(action) ||
        (action === 'accept_all' && (!preferences.analytics || !preferences.marketing)) ||
        (action === 'reject_all' && (preferences.analytics || preferences.marketing))) return false;
    const timestamp = now().toISOString();
    const next = { schemaVersion, policyVersion, preferences: { ...preferences }, action,
      createdAt: record?.createdAt && record.createdAt <= timestamp ? record.createdAt : timestamp, updatedAt: timestamp };
    try {
      storage.setItem(storageKey, JSON.stringify(next));
      if (storage.getItem(storageKey) !== JSON.stringify(next)) throw new Error('Storage unavailable');
    } catch {
      record = null;
      notify(scripts.update(restricted));
      return false;
    }
    record = next;
    // A click on an explicit choice also satisfies the first-interaction gate.
    // On reload, consent alone does not satisfy that gate.
    const reload = scripts.update(next.preferences);
    scripts.firstInteraction();
    notify(reload);
    return true;
  }
  function sync() {
    record = read();
    const reload = scripts.update(record?.preferences || restricted);
    notify(reload);
  }
  return {
    getState, save, sync, subscribe: listener => { subscribers.add(listener); return () => subscribers.delete(listener); },
    acceptAll: () => save({ necessary: true, analytics: true, marketing: true }, 'accept_all'),
    rejectAll: () => save({ ...restricted }, 'reject_all'),
    revoke: () => save({ ...restricted }, 'reject_all'),
    scripts
  };
}

const markup = `
<aside class="privacy-banner" aria-labelledby="privacy-banner-title" data-consent-banner hidden>
  <button class="privacy-close" type="button" aria-label="Chiudi senza autorizzare cookie facoltativi" data-consent-action="close"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" stroke="currentColor" stroke-width="1.5"/></svg></button>
  <p class="privacy-banner-title" id="privacy-banner-title">Le tue preferenze contano.</p>
  <p class="privacy-banner-copy">Utilizziamo strumenti tecnici e, solo con il tuo consenso, potremo attivare strumenti di analisi e marketing. Puoi accettare, rifiutare o personalizzare le tue preferenze. Chiudendo, resteranno disattivati.</p>
  <div class="privacy-banner-actions"><button type="button" class="privacy-choice" data-consent-action="reject">Rifiuta tutti</button><button type="button" class="privacy-choice" data-consent-action="accept">Accetta tutti</button></div>
  <button type="button" class="privacy-text-button" data-consent-action="customize">Personalizza le preferenze</button>
  <nav aria-label="Informative sulla privacy" class="privacy-banner-links"><a href="/privacy-policy.html">Informativa sulla privacy</a><a href="/cookie-policy.html">Informativa sui cookie</a></nav>
  <p class="privacy-feedback" role="status" aria-live="polite" data-consent-feedback></p>
</aside>
<dialog class="privacy-dialog" aria-labelledby="privacy-dialog-title" aria-describedby="privacy-dialog-description" data-consent-dialog>
  <div class="privacy-dialog-inner">
    <button type="button" class="privacy-close" aria-label="Chiudi senza salvare modifiche" data-consent-action="dismiss"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" stroke="currentColor" stroke-width="1.5"/></svg></button>
    <p class="privacy-eyebrow">IL DESCO · PADOVA</p>
    <h2 id="privacy-dialog-title">Preferenze sulla privacy</h2>
    <p class="privacy-dialog-intro" id="privacy-dialog-description">Scegli quali strumenti desideri autorizzare per misurare l'utilizzo del sito e le campagne. Attualmente gli strumenti facoltativi non sono attivi. Puoi modificare le tue preferenze in qualsiasi momento.</p>
    <form method="dialog" data-consent-form>
      <div class="privacy-category"><div><h3>Cookie necessari</h3><p>Essenziali per il corretto funzionamento del sito e la memorizzazione delle preferenze.</p></div><span class="privacy-always">Sempre attivi</span></div>
      <label class="privacy-category privacy-toggle-row"><span><strong>Analisi e statistiche</strong><span>Ci aiutano a comprendere come viene utilizzato il sito e a migliorare l'esperienza di navigazione.</span><small>Servizi: Google Analytics 4 · Microsoft Clarity</small></span><input type="checkbox" name="analytics" aria-label="Autorizza analisi e statistiche" class="privacy-toggle"></label>
      <label class="privacy-category privacy-toggle-row"><span><strong>Marketing</strong><span>Consentono di misurare le campagne pubblicitarie. La personalizzazione degli annunci non è inclusa in questa scelta.</span><small>Servizi: Google Ads · Meta Pixel</small></span><input type="checkbox" name="marketing" aria-label="Autorizza marketing" class="privacy-toggle"></label>
      <div class="privacy-modal-links"><a href="/privacy-policy.html">Informativa sulla privacy</a><a href="/cookie-policy.html">Informativa sui cookie</a></div>
      <div class="privacy-modal-actions"><button type="button" class="privacy-choice" data-consent-action="reject">Rifiuta tutti</button><button type="button" class="privacy-choice" data-consent-action="accept">Accetta tutti</button><button type="submit" class="privacy-save">Salva le preferenze</button></div>
      <p class="privacy-feedback" role="status" aria-live="polite" data-consent-feedback></p>
    </form>
  </div>
</dialog>`;

// Basic consent mode: load GTM only after consent and real interaction.
function connectTagManager(manager) {
  const layer = window.dataLayer = window.dataLayer || [];
  function gtag() { layer.push(arguments); }
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied' });
  let interacted = false;
  let loaded = false;
  let previous = { analytics: false, marketing: false };
  function reconcile() {
    const { preferences } = manager.getState();
    gtag('consent', 'update', manager.scripts.getConsentState());
    if (loaded && ((previous.analytics && !preferences.analytics) ||
        (previous.marketing && !preferences.marketing))) {
      window.location.reload();
      return;
    }
    previous = { ...preferences };
    if (!interacted || !(preferences.analytics || preferences.marketing)) return;
    if (!loaded) {
      loaded = true;
      layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-53DFBXCV';
      document.head.append(script);
    }
    layer.push({ event: 'il_desco_consent_update', analytics_consent: preferences.analytics,
      marketing_consent: preferences.marketing });
  }
  manager.subscribe(reconcile);
  function interact() {
    interacted = true;
    reconcile();
    window.removeEventListener('pointerdown', interact);
    window.removeEventListener('keydown', interact);
  }
  window.addEventListener('pointerdown', interact, { passive: true });
  window.addEventListener('keydown', interact, { passive: true });
}

function mount() {
  const scripts = createScriptManager();
  let storage;
  try { storage = window.localStorage; } catch { storage = null; }
  const manager = createConsentManager(storage, scripts);
  document.body.insertAdjacentHTML('beforeend', markup);
  const banner = document.querySelector('[data-consent-banner]');
  const dialog = document.querySelector('[data-consent-dialog]');
  const form = dialog.querySelector('form');
  let opener = null;
  const feedback = message => document.querySelectorAll('[data-consent-feedback]').forEach(node => { node.textContent = message; });
  const render = state => { banner.hidden = state.valid; };
  const close = () => { if (dialog.open) dialog.close(); };
  function commit(choice) {
    const ok = choice === 'accept' ? manager.acceptAll() : choice === 'reject' || choice === 'close' ? manager.rejectAll() :
      manager.save({ necessary: true, analytics: form.elements.analytics.checked, marketing: form.elements.marketing.checked }, 'custom');
    if (!ok) { feedback('Impossibile salvare le preferenze in questo browser. Gli strumenti facoltativi restano disattivati.'); return; }
    feedback('Preferenze salvate.');
    close();
  }
  document.addEventListener('click', event => {
    const openButton = event.target.closest('[data-open-privacy]');
    if (openButton) {
      opener = openButton;
      const { preferences } = manager.getState();
      form.elements.analytics.checked = preferences.analytics;
      form.elements.marketing.checked = preferences.marketing;
      feedback('');
      dialog.showModal();
      return;
    }
    const button = event.target.closest('[data-consent-action]');
    if (!button) return;
    const action = button.dataset.consentAction;
    if (action === 'customize') {
      opener = button;
      const { preferences } = manager.getState();
      form.elements.analytics.checked = preferences.analytics;
      form.elements.marketing.checked = preferences.marketing;
      feedback('');
      dialog.showModal();
    } else if (action === 'dismiss') close();
    else commit(action);
  });
  form.addEventListener('submit', event => { event.preventDefault(); commit('custom'); });
  dialog.addEventListener('close', () => { if (opener?.isConnected) opener.focus(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  manager.subscribe((state, reload) => { render(state); if (reload) window.location.reload(); });
  window.addEventListener('storage', event => { if (event.key === storageKey || event.key === null) manager.sync(); });
  // Actual input, not scroll, inactivity or passive navigation; never grants consent.
  const interacted = () => {
    scripts.firstInteraction();
    for (const type of ['pointerdown', 'keydown']) window.removeEventListener(type, interacted);
  };
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, interacted, { passive: true });
  connectTagManager(manager);
  render(manager.getState());
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
}