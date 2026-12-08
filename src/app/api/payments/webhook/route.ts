// Canonical XPAY Expert merchant webhook endpoint (/api/payments/webhook).
// Shares the exact same signed HMAC-SHA256 verification and idempotent
// reconciliation handler as /api/webhooks/xpayments.

export const dynamic = 'force-dynamic';
export { POST } from '@/app/api/webhooks/xpayments/route';
