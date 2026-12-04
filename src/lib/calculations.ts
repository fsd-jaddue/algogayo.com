export type ProductInput = { price: number; quantity: number; usedPercent: number };

export function unitCost({ price, quantity, usedPercent }: ProductInput) {
  if (![price, quantity, usedPercent].every(Number.isFinite) || price < 0 || quantity <= 0 || usedPercent <= 0 || usedPercent > 100) return null;
  const cost = price / (quantity * usedPercent / 100);
  return Number.isFinite(cost) ? cost : null;
}

export function switchingCost(current: number, next: number, extras: number, upfront: number, months: number) {
  if (![current, next, extras, upfront, months].every(Number.isFinite) || [current, next, extras, upfront].some((n) => n < 0) || !Number.isInteger(months) || months < 1 || months > 120) return null;
  const monthly = current - next - extras;
  const total = monthly * months - upfront;
  if (!Number.isFinite(total)) return null;
  return { monthly, total, breakEven: monthly > 0 ? Math.ceil(upfront / monthly) : null };
}

export function annualPlanCost(monthlyPrice: number, annualPrice: number, monthsUsed: number) {
  if (![monthlyPrice, annualPrice, monthsUsed].every(Number.isFinite) || monthlyPrice <= 0 || annualPrice < 0 || !Number.isInteger(monthsUsed) || monthsUsed < 1 || monthsUsed > 12) return null;
  const monthlyTotal = monthlyPrice * monthsUsed;
  const breakEvenMonths = annualPrice / monthlyPrice;
  return {
    monthlyTotal,
    annualTotal: annualPrice,
    difference: monthlyTotal - annualPrice,
    breakEvenMonths,
    discountPercent: (1 - annualPrice / (monthlyPrice * 12)) * 100,
  };
}

export function overseasCardCost(amount: number, rate: number, brandPercent: number, servicePercent: number, dccPercent: number) {
  const percents = [brandPercent, servicePercent, dccPercent];
  if (![amount, rate, ...percents].every(Number.isFinite) || amount <= 0 || rate <= 0 || percents.some((n) => n < 0 || n > 20)) return null;
  const base = amount * rate;
  const feeRate = (brandPercent + servicePercent) / 100;
  const local = base * (1 + feeRate);
  const dcc = base * (1 + dccPercent / 100) * (1 + feeRate);
  return { base, local, dcc, difference: dcc - local };
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
}

/** 월말에서 더할 때는 그 달의 마지막 날로 맞춘다(8월 31일 + 6개월 = 2월 말일). */
function addMonths(date: Date, months: number) {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return target;
}

const toDateString = (date: Date) => date.toISOString().slice(0, 10);

export function passportValidity(expiry: string, departure: string, returnDate: string, requiredMonths = 6, leadDays = 21) {
  const [exp, dep, ret] = [expiry, departure, returnDate].map(parseDate);
  if (!exp || !dep || !ret || ret < dep) return null;
  const requiredUntil = addMonths(ret, requiredMonths);
  return {
    sufficient: exp >= requiredUntil,
    requiredUntil: toDateString(requiredUntil),
    daysShort: exp >= requiredUntil ? 0 : Math.round((requiredUntil.getTime() - exp.getTime()) / DAY_MS),
    applyBy: toDateString(new Date(dep.getTime() - leadDays * DAY_MS)),
  };
}

/** 24시간마다 일 최대 요금이 다시 적용된다고 가정하고, 남는 시간은 시간 단위로 올려 계산한다. */
export function parkingVsTransit(hours: number, hourlyRate: number, dailyMax: number, roadCost: number, travelers: number, fareOneWay: number) {
  const values = [hours, hourlyRate, dailyMax, roadCost, travelers, fareOneWay];
  if (!values.every(Number.isFinite) || hours <= 0 || values.slice(1).some((n) => n < 0) || !Number.isInteger(travelers) || travelers < 1) return null;
  const fullDays = Math.floor(hours / 24);
  const rest = Math.ceil(hours - fullDays * 24);
  const parking = fullDays * dailyMax + Math.min(rest * hourlyRate, dailyMax);
  const drive = parking + roadCost;
  const transit = travelers * fareOneWay * 2;
  return { parking, drive, transit, difference: transit - drive };
}

export type TierTable = { bounds: [number, number]; energyRates: [number, number, number]; baseFees: [number, number, number] };

/** 누진 구간별 전력량요금과, 전체 사용량이 속한 구간의 기본요금만 계산한다(기후환경·연료비조정요금, 부가세, 기금 제외). */
export function tieredElectricity(usage: number, { bounds: [b1, b2], energyRates: [r1, r2, r3], baseFees }: TierTable) {
  const values = [usage, b1, b2, r1, r2, r3, ...baseFees];
  if (!values.every(Number.isFinite) || usage < 0 || values.slice(1).some((n) => n < 0) || b1 <= 0 || b2 <= b1) return null;
  const energy = r1 * Math.min(usage, b1) + r2 * Math.min(Math.max(usage - b1, 0), b2 - b1) + r3 * Math.max(usage - b2, 0);
  const tier = usage <= b1 ? 0 : usage <= b2 ? 1 : 2;
  const toNextTier = tier === 2 ? null : (tier === 0 ? b1 : b2) - usage;
  return { energy, baseFee: baseFees[tier], total: energy + baseFees[tier], tier: tier + 1, toNextTier };
}
