// Activation requires approved policies, vendor contracts and a separate deployment review.
// This file is the only place for future service IDs and enable flags.
export const policyVersion = '1.0-draft';
export const services = Object.freeze({
  googleTagManager: Object.freeze({ enabled: false, id: null, category: null }),
  googleAnalytics: Object.freeze({ enabled: false, id: null, category: 'analytics' }),
  microsoftClarity: Object.freeze({ enabled: false, id: null, category: 'analytics' }),
  googleAds: Object.freeze({ enabled: false, id: null, conversionLabel: null, category: 'marketing' }),
  metaPixel: Object.freeze({ enabled: false, id: null, category: 'marketing' })
});