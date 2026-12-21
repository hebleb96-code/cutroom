# CutRoom

Garment manufacturing marketplace and production workspace.

## Local run

```bash
npm install
env -u DATABASE_URL npm run dev
```

## Environment

- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and Stripe price IDs flip billing from Preview Mode to live checkout.
- Price IDs: `STRIPE_PRICE_BRAND_STARTER`, `STRIPE_PRICE_BRAND_STUDIO`, `STRIPE_PRICE_SUPPLY_PRO`, `STRIPE_PRICE_VERIFIED_FACTORY`, `STRIPE_PRICE_CONNECTS_20`, `STRIPE_PRICE_CONNECTS_50`.
- Optional: `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` to enhance studio construction notes.
- `DATABASE_URL` is provided by the published app host.

Missing Stripe keys do not block startup. Checkout runs in Preview Mode and updates the browser session.
