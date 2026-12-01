import { services } from './privacy-config.js';

export const deniedGoogleConsent = Object.freeze({
  analytics_storage: 'denied', ad_storage: 'denied',
  ad_user_data: 'denied', ad_personalization: 'denied'
});

// Personalization is NOT inferred from the marketing switch. It needs a separate,
// explicitly described purpose and control before a future Google Ads activation.
export function googleConsentState(preferences) {
  return {
    analytics_storage: preferences.analytics ? 'granted' : 'denied',
    ad_storage: preferences.marketing ? 'granted' : 'denied',
    // No user data is sent to advertising services in this phase.
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  };
}

// An adapter is trusted application code, never a URL or user-supplied script.
// No adapters exist in this phase: even enabling a flag cannot load a vendor.
export function createScriptManager(registry = services, adapters = {}) {
  const initialized = new Set();
  let preferences = { necessary: true, analytics: false, marketing: false };
  let interacted = false;
  let googleState = { ...deniedGoogleConsent };

  function canRun(name) {
    const service = registry[name];
    return Boolean(interacted && service?.enabled === true &&
      typeof service.id === 'string' && service.id.trim() &&
      (service.category === 'analytics' || service.category === 'marketing') &&
      preferences[service.category] === true && typeof adapters[name]?.start === 'function');
  }

  function reconcile() {
    for (const name of Object.keys(registry)) {
      if (!canRun(name) || initialized.has(name)) continue;
      try {
        adapters[name].start({
          id: registry[name].id,
          canSend: () => canRun(name),
          consent: () => ({ ...googleState })
        });
        initialized.add(name);
      } catch (error) {
        console.error('Inizializzazione del servizio non riuscita:', name, error);
      }
    }
  }

  function update(next) {
    const previous = preferences;
    preferences = { ...next };
    googleState = googleConsentState(preferences);
    let reloadRequired = false;
    for (const name of initialized) {
      const service = registry[name];
      if (service?.category && previous[service.category] && !preferences[service.category]) {
        try {
          // Future adapters must stop dispatch and clean only first-party data they own.
          // If they cannot guarantee shutdown, caller performs a controlled reload.
          if (adapters[name]?.stop?.() !== true) reloadRequired = true;
        } catch (error) {
          console.error('Arresto del servizio non riuscito:', name, error);
          reloadRequired = true;
        }
        initialized.delete(name);
      } else if (canRun(name)) {
        try { adapters[name]?.updateConsent?.({ ...googleState }); }
        catch (error) { console.error('Aggiornamento del consenso non riuscito:', name, error); reloadRequired = true; }
      }
    }
    reconcile();
    return reloadRequired;
  }

  function firstInteraction() { interacted = true; reconcile(); }
  return { update, firstInteraction, canRun, getConsentState: () => ({ ...googleState }), isInitialized: name => initialized.has(name) };
}