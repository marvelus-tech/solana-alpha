import { Decimal } from "@prisma/client/runtime/library";

const USDC_DECIMALS = 6;

export function usdcToBaseUnits(amount: Decimal | string | number): bigint {
  const d = new Decimal(amount);
  const scaled = d.mul(new Decimal(10).pow(USDC_DECIMALS));
  return BigInt(scaled.toFixed(0));
}

export function baseUnitsToUsdc(amount: bigint): Decimal {
  const asNumber = Number(amount) / 10 ** USDC_DECIMALS;
  return new Decimal(asNumber.toFixed(USDC_DECIMALS));
}

export function computeRequiredDepositUsdc(
  totalSlots: number,
  payoutUsdcPerTester: Decimal,
): Decimal {
  return payoutUsdcPerTester.mul(totalSlots);
}

export { USDC_DECIMALS };