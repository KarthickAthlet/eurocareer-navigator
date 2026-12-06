export function monthlyBudget(input: {
  gross: number; incomeTax: number; socialInsurance: number; otherDeductions: number; costs: number;
}) {
  const values = Object.values(input);
  if (values.some((amount) => !Number.isFinite(amount) || amount < 0 || amount > 10_000_000)) return null;
  const cents = (amount: number) => Math.round(amount * 100);
  const takeHome = cents(input.gross) - cents(input.incomeTax) - cents(input.socialInsurance) - cents(input.otherDeductions);
  if (takeHome < 0 || input.gross === 0) return null;
  return { takeHome: takeHome / 100, afterCosts: (takeHome - cents(input.costs)) / 100 };
}
