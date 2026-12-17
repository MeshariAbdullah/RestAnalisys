import { describe, it, expect } from "vitest";
import {
  sarToHalalas,
  halalasToSar,
  formatHalalas,
  computeRentalQuote,
  computeOwnerPayout,
  VAT_RATE,
} from "../utils/money.js";

describe("sarToHalalas / halalasToSar", () => {
  it("converts SAR to halalas correctly", () => {
    expect(sarToHalalas(100)).toBe(10000);
    expect(sarToHalalas(1.5)).toBe(150);
    expect(sarToHalalas(0)).toBe(0);
  });

  it("rounds fractional halalas", () => {
    expect(sarToHalalas(1.999)).toBe(200);
    expect(sarToHalalas(1.004)).toBe(100);
  });

  it("converts halalas back to SAR", () => {
    expect(halalasToSar(10000)).toBe(100);
    expect(halalasToSar(150)).toBe(1.5);
    expect(halalasToSar(0)).toBe(0);
  });

  it("roundtrips cleanly for whole SAR", () => {
    expect(halalasToSar(sarToHalalas(1800))).toBe(1800);
  });
});

describe("formatHalalas", () => {
  it("formats with 2 decimal places and SAR suffix", () => {
    const result = formatHalalas(180000);
    expect(result).toContain("1,800.00");
    expect(result).toContain("SAR");
  });

  it("handles zero", () => {
    expect(formatHalalas(0)).toContain("0.00");
  });
});

describe("computeRentalQuote", () => {
  it("computes correct subtotal, fees, VAT and total", () => {
    const q = computeRentalQuote({
      dailyPriceHalalas: 50000,
      durationDays: 7,
    });
    expect(q.rentalSubtotalHalalas).toBe(350000);
    expect(q.platformFeeHalalas).toBe(70000);
    const preVat = 350000 + 70000;
    expect(q.vatHalalas).toBe(Math.round(preVat * VAT_RATE));
    expect(q.totalPayableHalalas).toBe(preVat + q.vatHalalas);
  });

  it("supports custom platform fee percentage", () => {
    const q = computeRentalQuote({
      dailyPriceHalalas: 100000,
      durationDays: 1,
      platformFeePct: 10,
    });
    expect(q.platformFeeHalalas).toBe(10000);
  });

  it("handles single-day rental", () => {
    const q = computeRentalQuote({
      dailyPriceHalalas: 25000,
      durationDays: 1,
    });
    expect(q.rentalSubtotalHalalas).toBe(25000);
    expect(q.durationDays).toBe(1);
  });

  it("produces integer amounts only (no floating point drift)", () => {
    const q = computeRentalQuote({
      dailyPriceHalalas: 33333,
      durationDays: 3,
    });
    expect(Number.isInteger(q.rentalSubtotalHalalas)).toBe(true);
    expect(Number.isInteger(q.platformFeeHalalas)).toBe(true);
    expect(Number.isInteger(q.vatHalalas)).toBe(true);
    expect(Number.isInteger(q.totalPayableHalalas)).toBe(true);
  });
});

describe("computeOwnerPayout", () => {
  it("computes commission and net correctly", () => {
    const p = computeOwnerPayout({
      rentalSubtotalHalalas: 350000,
      commissionPct: 20,
    });
    expect(p.grossHalalas).toBe(350000);
    expect(p.commissionHalalas).toBe(70000);
    expect(p.netHalalas).toBe(280000);
  });

  it("handles zero commission", () => {
    const p = computeOwnerPayout({
      rentalSubtotalHalalas: 100000,
      commissionPct: 0,
    });
    expect(p.commissionHalalas).toBe(0);
    expect(p.netHalalas).toBe(100000);
  });
});
