/**
 * payments.js — typed wrappers for all payment gateway endpoints.
 *
 * Chapa contribution flow:
 *   1. initiateChapa(contribution_id)
 *      → { checkout_url, tx_ref, payment_id }
 *   2. Open checkout_url in expo-web-browser
 *   3. Poll verifyPayment({ tx_ref }) every 5 s until status === 'verified'
 *
 * M-Pesa contribution flow:
 *   1. initiateMpesa(contribution_id, phone_number)
 *      → { payment_id, checkout_request_id }
 *   2. Show "Check your phone" UI
 *   3. Poll verifyPayment({ payment_id }) every 5 s until status === 'verified'
 *
 * Chapa payout flow (treasurer):
 *   1. listBanks()  → [{ id, name, ... }]
 *   2. initiateChapaPayout({ payout_id, account_number, bank_code })
 *      → { detail, reference }
 */
import api from './api';

/** Initiate a Chapa checkout for a contribution.
 *  Returns { checkout_url, tx_ref, payment_id } */
export const initiateChapa = (contribution_id) =>
  api.post('/payments/chapa/initiate/', { contribution_id })
     .then(r => r.data);

/** Initiate an M-Pesa STK Push for a contribution.
 *  Returns { payment_id, checkout_request_id } */
export const initiateMpesa = (contribution_id, phone_number) =>
  api.post('/payments/mpesa/stk-push/', { contribution_id, phone_number })
     .then(r => r.data);

/**
 * Poll payment status after initiating a gateway payment.
 *
 * Pass EITHER:
 *   { tx_ref }    for Chapa  (returned by initiateChapa)
 *   { payment_id} for M-Pesa (returned by initiateMpesa)
 *
 * Returns { status }  where status is one of:
 *   'verified' | 'already_verified' | 'pending' | 'failed'
 */
export const verifyPayment = (params) =>
  api.post('/payments/verify/', params)
     .then(r => r.data);

/** List Chapa-supported banks for payout disbursement.
 *  Returns array of bank objects */
export const listBanks = () =>
  api.get('/payments/chapa/banks/')
     .then(r => r.data);

/** Initiate a Chapa bank transfer for a processed payout (treasurer only).
 *  Returns { detail, reference } */
export const initiateChapaPayout = ({ payout_id, account_number, bank_code }) =>
  api.post('/payments/chapa/payout/', { payout_id, account_number, bank_code })
     .then(r => r.data);

/**
 * Helper: poll verifyPayment on an interval until the status is terminal
 * or the max attempts are exhausted.
 *
 * @param {object}   params        - { tx_ref } or { payment_id }
 * @param {function} onStatus      - called with current status string on each poll
 * @param {function} onDone        - called with final status when terminal
 * @param {number}   intervalMs    - polling interval (default 5000)
 * @param {number}   maxAttempts   - give up after this many polls (default 18 = 90 s)
 * @returns {function}             - call to cancel polling early
 */
export function startPolling(params, onStatus, onDone, intervalMs = 5000, maxAttempts = 18) {
  let attempts = 0;
  let cancelled = false;

  const TERMINAL = new Set(['verified', 'already_verified', 'failed']);

  const tick = async () => {
    if (cancelled) return;
    attempts += 1;
    try {
      const result = await verifyPayment(params);
      const status = result?.status || 'pending';
      onStatus(status, attempts);
      if (TERMINAL.has(status)) {
        onDone(status);
        return;
      }
    } catch {
      // Network blip — keep polling
    }
    if (attempts >= maxAttempts) {
      onDone('timeout');
      return;
    }
    if (!cancelled) setTimeout(tick, intervalMs);
  };

  setTimeout(tick, intervalMs);

  return () => { cancelled = true; };
}
