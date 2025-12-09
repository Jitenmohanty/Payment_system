# User Journey

A concise flow of the prepaid top-up experience (frontend → backend → Stripe → webhook → DB → frontend).

## 1. Dashboard

- User clicks **Top Up Balance**

## 2. Amount Entry Screen

- User enters amount (e.g. ₹500)
- User clicks **Continue to Payment**
- Frontend: POST `/payments/topup-prepaid` → backend

## 3. Backend: Create PaymentIntent

- Backend calls Stripe to create a PaymentIntent
- Stripe returns `client_secret` (and PaymentIntent metadata should include `organisationId`)

## 4. Payment Screen Loads

- Frontend renders Stripe `PaymentElement` (card / wallet options)
- User enters card details (e.g. `4242 4242 4242 4242`)
- Frontend calls `stripe.confirmPayment()` with the `client_secret`

## 5. Stripe Processing

- Stripe validates card and performs 3DS if required
- PaymentIntent status becomes `succeeded`
- Stripe sends webhook event: `payment_intent.succeeded`

## 6. Your Backend: Webhook Handler

- Verify webhook signature
- Log the transaction in `wallet_transactions`

## 7. Frontend: Success Screen

- Show success confirmation
- Display updated balance
- Update transaction history

---

Notes:

- Ensure idempotency in webhook handling (avoid double-updating balances).
- Store relevant Stripe IDs and metadata for reconciliation and audit.
