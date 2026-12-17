import { describe, it, expect } from "vitest";
import {
  computeRiskDecision,
  trustScoreToCategory,
  type RiskFeatures,
} from "../services/riskEngine.js";

function baseFeatures(overrides: Partial<RiskFeatures> = {}): RiskFeatures {
  return {
    accountAgeDays: 120,
    completedRentals: 5,
    disputedRentals: 0,
    cancelledRentals: 0,
    lateReturns: 0,
    nafathVerified: true,
    kycVerified: true,
    phoneVerified: true,
    emailVerified: true,
    priorBlock: false,
    requestedAssetValueHalalas: 1_000_000,
    userRole: "renter",
    countryIsSaudi: true,
    ...overrides,
  };
}

describe("computeRiskDecision", () => {
  it("approves a trusted user with 100% commitment", () => {
    const d = computeRiskDecision(baseFeatures());
    expect(d.approved).toBe(true);
    expect(d.legalCommitmentPct).toBe(100);
    expect(d.legalCommitmentHalalas).toBe(1_000_000);
    expect(["low", "medium"]).toContain(d.riskCategory);
  });

  it("gives low risk to a highly trusted user", () => {
    const d = computeRiskDecision(
      baseFeatures({
        accountAgeDays: 400,
        completedRentals: 12,
        requestedAssetValueHalalas: 500_000,
      })
    );
    expect(d.approved).toBe(true);
    expect(d.riskCategory).toBe("low");
    expect(d.legalCommitmentPct).toBe(100);
  });

  it("hard rejects a blocked user", () => {
    const d = computeRiskDecision(baseFeatures({ priorBlock: true }));
    expect(d.approved).toBe(false);
    expect(d.rejectionReason).toMatch(/blocked/i);
    expect(d.riskCategory).toBe("ultra_high");
  });

  it("hard rejects without Nafath verification", () => {
    const d = computeRiskDecision(baseFeatures({ nafathVerified: false }));
    expect(d.approved).toBe(false);
    expect(d.rejectionReason).toMatch(/nafath/i);
  });

  it("hard rejects without KYC", () => {
    const d = computeRiskDecision(baseFeatures({ kycVerified: false }));
    expect(d.approved).toBe(false);
    expect(d.rejectionReason).toMatch(/kyc/i);
  });

  it("assigns 150% commitment to new users", () => {
    const d = computeRiskDecision(
      baseFeatures({ accountAgeDays: 10, completedRentals: 0 })
    );
    expect(d.approved).toBe(true);
    expect(d.legalCommitmentPct).toBe(150);
    expect(d.legalCommitmentHalalas).toBe(1_500_000);
  });

  it("penalizes disputed rentals", () => {
    const clean = computeRiskDecision(baseFeatures());
    const disputed = computeRiskDecision(baseFeatures({ disputedRentals: 2 }));
    expect(disputed.finalScore).toBeLessThan(clean.finalScore);
  });

  it("penalizes late returns", () => {
    const clean = computeRiskDecision(baseFeatures());
    const late = computeRiskDecision(baseFeatures({ lateReturns: 3 }));
    expect(late.finalScore).toBeLessThan(clean.finalScore);
  });

  it("penalizes excessive cancellations", () => {
    const clean = computeRiskDecision(baseFeatures());
    const cancelled = computeRiskDecision(baseFeatures({ cancelledRentals: 5 }));
    expect(cancelled.finalScore).toBeLessThan(clean.finalScore);
  });

  it("penalizes high-value assets", () => {
    const low = computeRiskDecision(
      baseFeatures({ requestedAssetValueHalalas: 500_000 })
    );
    const ultra = computeRiskDecision(
      baseFeatures({ requestedAssetValueHalalas: 15_000_000 })
    );
    expect(ultra.finalScore).toBeLessThan(low.finalScore);
  });

  it("penalizes non-Saudi identity", () => {
    const ksa = computeRiskDecision(baseFeatures());
    const intl = computeRiskDecision(baseFeatures({ countryIsSaudi: false }));
    expect(intl.finalScore).toBeLessThan(ksa.finalScore);
  });

  it("clamps score between 0 and 100", () => {
    const worst = computeRiskDecision(
      baseFeatures({
        accountAgeDays: 1,
        completedRentals: 0,
        disputedRentals: 10,
        lateReturns: 10,
        cancelledRentals: 10,
        countryIsSaudi: false,
        requestedAssetValueHalalas: 15_000_000,
      })
    );
    expect(worst.finalScore).toBeGreaterThanOrEqual(0);
    expect(worst.finalScore).toBeLessThanOrEqual(100);
  });

  it("flags manual review for borderline scores", () => {
    const d = computeRiskDecision(
      baseFeatures({
        accountAgeDays: 10,
        completedRentals: 0,
        disputedRentals: 1,
        lateReturns: 1,
        countryIsSaudi: false,
      })
    );
    if (d.approved && d.finalScore < 40) {
      expect(d.requiresReview).toBe(true);
    }
  });
});

describe("trustScoreToCategory", () => {
  it("maps scores to correct categories", () => {
    expect(trustScoreToCategory(90)).toBe("low");
    expect(trustScoreToCategory(80)).toBe("low");
    expect(trustScoreToCategory(70)).toBe("medium");
    expect(trustScoreToCategory(60)).toBe("medium");
    expect(trustScoreToCategory(50)).toBe("high");
    expect(trustScoreToCategory(25)).toBe("high");
    expect(trustScoreToCategory(24)).toBe("ultra_high");
    expect(trustScoreToCategory(0)).toBe("ultra_high");
  });
});
