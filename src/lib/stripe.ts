import Stripe from "stripe";

export const PLANS = {
  brand_starter: { name: "Brand Starter", amount: 2900, audience: "brand", env: "STRIPE_PRICE_BRAND_STARTER" },
  brand_studio: { name: "Brand Studio", amount: 7900, audience: "brand", env: "STRIPE_PRICE_BRAND_STUDIO" },
  supply_pro: { name: "Supply Pro", amount: 4900, audience: "supplier", env: "STRIPE_PRICE_SUPPLY_PRO" },
  verified_factory: { name: "Verified Factory", amount: 14900, audience: "supplier", env: "STRIPE_PRICE_VERIFIED_FACTORY" },
  connects_20: { name: "20 Proposal Connects", amount: 900, audience: "supplier", env: "STRIPE_PRICE_CONNECTS_20" },
  connects_50: { name: "50 Proposal Connects", amount: 1900, audience: "supplier", env: "STRIPE_PRICE_CONNECTS_50" },
} as const;

export type PlanId = keyof typeof PLANS;

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

export function priceIdFor(plan: PlanId) {
  return process.env[PLANS[plan].env]?.trim() || "";
}

export function missingStripeSetup() {
  const missing: string[] = [];
  if (!process.env.STRIPE_SECRET_KEY?.trim()) missing.push("STRIPE_SECRET_KEY");
  if (!process.env.STRIPE_WEBHOOK_SECRET?.trim()) missing.push("STRIPE_WEBHOOK_SECRET");
  for (const plan of Object.values(PLANS)) {
    if (!process.env[plan.env]?.trim()) missing.push(plan.env);
  }
  return missing;
}
