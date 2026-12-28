export const DEFAULT_SPLIT = { deposit: 30, sample: 40, bulk: 30 } as const;
export const PROTECTION_FEE_RATE = 0.025;

export const MILESTONE_TITLES = [
  "Deposit",
  "Sample Approval",
  "Bulk QC & Ship",
] as const;

export function moneyFromQuote(value: string | null | undefined) {
  const match = value?.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return match ? Math.round(Number(match[1]) * 100) : 0;
}

export function splitOk(deposit: number, sample: number, bulk: number) {
  return [deposit, sample, bulk].every((n) => Number.isInteger(n) && n > 0) && deposit + sample + bulk === 100;
}

export function milestoneAmounts(amountCents: number, deposit: number, sample: number, bulk: number, protectedPay: boolean) {
  const percents = [deposit, sample, bulk];
  return percents.map((percent, index) => {
    const amount = Math.round(amountCents * percent / 100);
    const fee = protectedPay ? Math.round(amount * PROTECTION_FEE_RATE) : 0;
    return { stage: index + 1, title: MILESTONE_TITLES[index], percent, amount_cents: amount, fee_cents: fee };
  });
}
