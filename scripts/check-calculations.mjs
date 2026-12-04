import assert from "node:assert/strict";
import { annualPlanCost, overseasCardCost, parkingVsTransit, passportValidity, tieredElectricity, unitCost, switchingCost } from "../src/lib/calculations.ts";

assert.equal(unitCost({ price: 10900, quantity: 1000, usedPercent: 80 }), 13.625);
assert.equal(unitCost({ price: 0, quantity: 100, usedPercent: 100 }), 0);
for (const input of [
  { price: -1, quantity: 100, usedPercent: 100 },
  { price: 100, quantity: 0, usedPercent: 100 },
  { price: 100, quantity: 100, usedPercent: 0 },
  { price: 100, quantity: 100, usedPercent: 101 },
  { price: Infinity, quantity: 100, usedPercent: 100 },
]) assert.equal(unitCost(input), null);
assert.deepEqual(switchingCost(45000, 30000, 8000, 80000, 12), { monthly: 7000, total: 4000, breakEven: 12 });
assert.equal(switchingCost(45000, 30000, 8000, 80000, 6).total, -38000);
assert.equal(switchingCost(100, 100, 0, 100, 12).breakEven, null);
assert.equal(switchingCost(100, 110, 0, 0, 12).total, -120);
assert.equal(switchingCost(100, 90, 0, 0, 12).breakEven, 0);
assert.equal(switchingCost(100, 90, 0, 0, 0), null);
assert.equal(switchingCost(100, 90, 0, 0, 1.5), null);
assert.equal(switchingCost(100, NaN, 0, 0, 12), null);
assert.deepEqual(annualPlanCost(10900, 109000, 12), { monthlyTotal: 130800, annualTotal: 109000, difference: 21800, breakEvenMonths: 10, discountPercent: 1 / 6 * 100 });
assert.equal(annualPlanCost(10900, 109000, 10).difference, 0);
assert.equal(annualPlanCost(10900, 109000, 6).difference, -43600);
assert.equal(annualPlanCost(10000, 96000, 12).breakEvenMonths, 9.6);
assert.ok(Math.abs(annualPlanCost(10000, 96000, 12).discountPercent - 20) < 1e-9);
assert.equal(annualPlanCost(10000, 130000, 12).difference, -10000);
assert.equal(annualPlanCost(10000, 0, 1).difference, 10000);
for (const args of [[0, 100, 12], [-1, 100, 12], [100, -1, 12], [100, 100, 0], [100, 100, 13], [100, 100, 2.5], [NaN, 100, 12]]) assert.equal(annualPlanCost(...args), null);
const card = overseasCardCost(200, 1400, 1, 0.25, 5);
assert.equal(card.base, 280000);
assert.ok(Math.abs(card.local - 283500) < 1e-6);
assert.ok(Math.abs(card.dcc - 297675) < 1e-6);
assert.ok(Math.abs(card.difference - 14175) < 1e-6);
assert.equal(overseasCardCost(100, 1000, 0, 0, 0).difference, 0);
for (const args of [[0, 1400, 1, 0.25, 5], [100, 0, 1, 0.25, 5], [100, 1400, -1, 0.25, 5], [100, 1400, 1, 21, 5], [100, 1400, 1, 0.25, NaN]]) assert.equal(overseasCardCost(...args), null);
assert.deepEqual(passportValidity("2027-08-01", "2027-01-10", "2027-01-15"), { sufficient: true, requiredUntil: "2027-07-15", daysShort: 0, applyBy: "2026-12-20" });
assert.deepEqual(passportValidity("2027-06-30", "2027-01-10", "2027-01-15"), { sufficient: false, requiredUntil: "2027-07-15", daysShort: 15, applyBy: "2026-12-20" });
assert.equal(passportValidity("2027-07-15", "2027-01-10", "2027-01-15").sufficient, true);
assert.equal(passportValidity("2028-01-01", "2027-08-25", "2027-08-31").requiredUntil, "2028-02-29");
assert.equal(passportValidity("2028-01-01", "2026-08-25", "2026-08-31").requiredUntil, "2027-02-28");
for (const args of [["2027-02-30", "2027-01-10", "2027-01-15"], ["2027-08-01", "2027-01-15", "2027-01-10"], ["", "2027-01-10", "2027-01-15"], ["2027/08/01", "2027-01-10", "2027-01-15"]]) assert.equal(passportValidity(...args), null);
assert.deepEqual(parkingVsTransit(100, 1000, 9000, 30000, 2, 17000), { parking: 40000, drive: 70000, transit: 68000, difference: -2000 });
assert.equal(parkingVsTransit(96, 1000, 9000, 0, 1, 0).parking, 36000);
assert.equal(parkingVsTransit(3.2, 1000, 9000, 0, 1, 0).parking, 4000);
assert.equal(parkingVsTransit(30, 2400, 24000, 0, 1, 0).parking, 38400);
assert.equal(parkingVsTransit(100, 1000, 9000, 30000, 4, 17000).difference, 66000);
for (const args of [[0, 1000, 9000, 0, 1, 0], [10, -1, 9000, 0, 1, 0], [10, 1000, 9000, 0, 0, 0], [10, 1000, 9000, 0, 1.5, 0], [NaN, 1000, 9000, 0, 1, 0]]) assert.equal(parkingVsTransit(...args), null);
const other = { bounds: [200, 400], energyRates: [120, 214.6, 307.3], baseFees: [910, 1600, 7300] };
const summer = { bounds: [300, 450], energyRates: [120, 214.6, 307.3], baseFees: [910, 1600, 7300] };
const near = (a, b) => Math.abs(a - b) < 1e-6;
let e = tieredElectricity(300, other); assert.ok(near(e.energy, 45460)); assert.equal(e.baseFee, 1600); assert.equal(e.tier, 2); assert.equal(e.toNextTier, 100);
e = tieredElectricity(300, summer); assert.ok(near(e.total, 36910)); assert.equal(e.tier, 1); assert.equal(e.toNextTier, 0);
e = tieredElectricity(450, other); assert.ok(near(e.total, 89585)); assert.equal(e.tier, 3); assert.equal(e.toNextTier, null);
e = tieredElectricity(450, summer); assert.ok(near(e.total, 69790));
e = tieredElectricity(200, other); assert.ok(near(e.total, 24910)); assert.equal(e.tier, 1);
assert.equal(tieredElectricity(0, other).total, 910);
for (const args of [[-1, other], [100, { ...other, bounds: [400, 200] }], [NaN, other], [100, { ...other, energyRates: [-1, 1, 1] }]]) assert.equal(tieredElectricity(...args), null);
console.log("Calculation checks passed: waste, zero/invalid input, switching costs, recovery periods, annual plans, overseas card fees, passport validity, airport parking and tiered electricity.");
