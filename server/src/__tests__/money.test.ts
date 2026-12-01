import { describe, it, expect } from "vitest";
import {
  sarToHalalas,
  halalasToSar,
  formatHalalas,
  computeRentalQuote,
  computeOwnerPayout,
} from "../utils/money.js";

describe("sarToHalalas / halalasToSar", () => {
  it("converts SAR to halalas correctly", () => {
    expect(sarToHalalas(1)).toBe(100);
    expect(sarToHalalas(99.99)).toBe(9999);
    expect(sarToHalalas(0)).toBe(0);
  });

  it("converts halalas to SAR correctly", () => {
    expect(halalasToSar(100)).toBe(1);
    expect(halalasToSar(9999)).toBe(99.99);
    expect(halalasToSar(0)).toBe(0);
  });

  it("roundtrips without drift", () => {
    expect(halalasToSar(sarToHalalas(123.45))).toBe(123.45);
  });
});

describe("formatHalalas", () => {
  it("formats amounts in SAR", () => {
    const result = formatHalalas(150000);
    expect(result).toContain("1,500.00");
    expect(result).toContain("SAR");
  });
});

describe("computeRentalQuote", () => {
  it("calculates correct totals with default 20% platform fee and 15% VAT", () => {
    const q = computeRentalQuote({ dailyPriceHalalas: 10000, durationDays: 7 });
    expect(q.rentalSubtotalHalalas).toBe(70000);
    expect(q.platformFeeHalalas).toBe(14000);
    expect(q.vatHalalas).toBe(12600);
    expect(q.totalPayableHalalas).toBe(96600);
  });

  it("handles single-day rental", () => {
    const q = computeRentalQuote({ dailyPriceHalalas: 50000, durationDays: 1 });
    expect(q.rentalSubtotalHalalas).toBe(50000);
    expect(q.platformFeeHalalas).toBe(10000);
    const preVat = 50000 + 10000;
    expect(q.vatHalalas).toBe(Math.round(preVat * 0.15));
    expect(q.totalPayableHalalas).toBe(preVat + q.vatHalalas);
  });

  it("supports custom platform fee", () => {
    const q = computeRentalQuote({
      dailyPriceHalalas: 10000,
      durationDays: 10,
      platformFeePct: 10,
    });
    expect(q.platformFeeHalalas).toBe(10000);
  });

  it("produces zero total for zero-price items", () => {
    const q = computeRentalQuote({ dailyPriceHalalas: 0, durationDays: 5 });
    expect(q.totalPayableHalalas).toBe(0);
  });
});

describe("computeOwnerPayout", () => {
  it("calculates correct payout with commission", () => {
    const p = computeOwnerPayout({
      rentalSubtotalHalalas: 100000,
      commissionPct: 20,
    });
    expect(p.grossHalalas).toBe(100000);
    expect(p.commissionHalalas).toBe(20000);
    expect(p.netHalalas).toBe(80000);
  });

  it("handles zero commission", () => {
    const p = computeOwnerPayout({
      rentalSubtotalHalalas: 50000,
      commissionPct: 0,
    });
    expect(p.netHalalas).toBe(50000);
    expect(p.commissionHalalas).toBe(0);
  });
});
