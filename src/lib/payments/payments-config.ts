// E-com.casa — XPAY Expert payment configuration (SERVER ONLY)
// Exact names for the XPAY Expert Stripe-compatible LIVE S2S contract.
// Secrets are server-only and are never returned to the browser.
// Pending orders are also reconciled by authenticated server-to-server
// PaymentIntent retrieval when webhooks are delayed.

import 'server-only';

export type PaymentEnvironment = 'test' | 'live';

export interface PaymentConfig {
  environment: PaymentEnvironment;
  apiBaseUrl: string;
  secretKey: string | null;
  webhookSecret: string | null;
  storeId: string | null;
  publishableKey: string | null;
  stripeApiVersion: string | null;
}

export function getPaymentConfig(): PaymentConfig {
  const rawEnv = (process.env.PAYMENT_ENVIRONMENT ?? 'live').toLowerCase();
  const environment: PaymentEnvironment = rawEnv === 'test' ? 'test' : 'live';

  return {
    environment,
    apiBaseUrl:
      process.env.XPAYMENTS_STRIPE_BASE_URL?.trim() ||
      'https://api.xpay.expert/api/stripe/v1',
    secretKey: process.env.XPAYMENTS_API_KEY?.trim() || null,
    webhookSecret: process.env.XPAYMENTS_WEBHOOK_SECRET?.trim() || null,
    storeId: process.env.XPAYMENTS_STORE_ID?.trim() || null,
    publishableKey:
      process.env.NEXT_PUBLIC_XPAYMENTS_STRIPE_PUBLISHABLE_KEY?.trim() || null,
    stripeApiVersion: process.env.STRIPE_API_VERSION?.trim() || null,
  };
}

export function isPaymentConfigured(): boolean {
  const cfg = getPaymentConfig();
  return Boolean(cfg.secretKey && cfg.publishableKey);
}

export function isMerchantWebhookConfigured(): boolean {
  return Boolean(getPaymentConfig().webhookSecret);
}

export interface PaymentConfigIssue {
  field: string;
  problem: string;
}

export function validatePaymentConfig(): PaymentConfigIssue[] {
  const cfg = getPaymentConfig();
  const issues: PaymentConfigIssue[] = [];

  if (!cfg.secretKey) {
    issues.push({ field: 'XPAYMENTS_API_KEY', problem: 'missing' });
  } else {
    const expected = cfg.environment === 'live' ? 'xp_live_' : 'xp_test_';
    if (!cfg.secretKey.startsWith(expected)) {
      issues.push({ field: 'XPAYMENTS_API_KEY', problem: `expected ${expected} credential for PAYMENT_ENVIRONMENT=${cfg.environment}` });
    }
  }

  if (!cfg.publishableKey) {
    issues.push({ field: 'NEXT_PUBLIC_XPAYMENTS_STRIPE_PUBLISHABLE_KEY', problem: 'missing' });
  } else if (cfg.environment === 'live' && !cfg.publishableKey.startsWith('pk_live_')) {
    issues.push({ field: 'NEXT_PUBLIC_XPAYMENTS_STRIPE_PUBLISHABLE_KEY', problem: 'expected pk_live_ for LIVE environment' });
  }

  // XPAYMENTS_WEBHOOK_SECRET is required for push webhooks (/api/payments/webhook
  // and /api/webhooks/xpayments); /api/payments/status also reconciles S2S with XPAY.
  return issues;
}
