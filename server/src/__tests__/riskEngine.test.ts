import { describe, it, expect } from "vitest";
import {
  computeRiskDecision,
  trustScoreToCategory,
  RiskFeatures,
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
    const d = computeRiskDecision(baseFeatures({ requestedAssetValueHalalas: 500_000 }));
    expect(d.approved).toBe(true);
    expect(d.legalCommitmentPct).toBe(100);
    expect(d.legalCommitmentHalalas).toBe(500_000);
    expect(["low", "medium"]).toContain(d.riskCategory);
  });

  it("requires 150% commitment for new users", () => {
    const d = computeRiskDecision(
      baseFeatures({ accountAgeDays: 10, completedRentals: 0 })
    );
    expect(d.approved).toBe(true);
    expect(d.legalCommitmentPct).toBe(150);
    expect(d.legalCommitmentHalalas).toBe(1_500_000);
  });

  it("hard rejects blocked users", () => {
    const d = computeRiskDecision(baseFeatures({ priorBlock: true }));
    expect(d.approved).toBe(false);
    expect(d.rejectionReason).toContain("blocked");
    expect(d.riskCategory).toBe("ultra_high");
  });

  it("hard rejects users without Nafath verification", () => {
    const d = computeRiskDecision(baseFeatures({ nafathVerified: false }));
    expect(d.approved).toBe(false);
    expect(d.rejectionReason).toContain("Nafath");
  });

  it("hard rejects users without KYC", () => {
    const d = computeRiskDecision(baseFeatures({ kycVerified: false }));
    expect(d.approved).toBe(false);
    expect(d.rejectionReason).toContain("KYC");
  });

  it("penalizes users with disputes", () => {
    const clean = computeRiskDecision(baseFeatures());
    const disputed = computeRiskDecision(baseFeatures({ disputedRentals: 2 }));
    expect(disputed.finalScore).toBeLessThan(clean.finalScore);
  });

  it("penalizes users with late returns", () => {
    const clean = computeRiskDecision(baseFeatures());
    const late = computeRiskDecision(baseFeatures({ lateReturns: 3 }));
    expect(late.finalScore).toBeLessThan(clean.finalScore);
  });

  it("penalizes excessive cancellations", () => {
    const clean = computeRiskDecision(baseFeatures());
    const cancelled = computeRiskDecision(baseFeatures({ cancelledRentals: 4 }));
    expect(cancelled.finalScore).toBeLessThan(clean.finalScore);
  });

  it("increases risk for ultra-high-value assets", () => {
    const normal = computeRiskDecision(baseFeatures({ requestedAssetValueHalalas: 500_000 }));
    const ultra = computeRiskDecision(baseFeatures({ requestedAssetValueHalalas: 15_000_000 }));
    expect(ultra.finalScore).toBeLessThan(normal.finalScore);
  });

  it("penalizes non-KSA users", () => {
    const ksa = computeRiskDecision(baseFeatures());
    const nonKsa = computeRiskDecision(baseFeatures({ countryIsSaudi: false }));
    expect(nonKsa.finalScore).toBeLessThan(ksa.finalScore);
  });

  it("rewards account age over 365 days", () => {
    const young = computeRiskDecision(baseFeatures({ accountAgeDays: 100 }));
    const old = computeRiskDecision(baseFeatures({ accountAgeDays: 400 }));
    expect(old.finalScore).toBeGreaterThan(young.finalScore);
  });

  it("flags manual review for borderline scores", () => {
    const d = computeRiskDecision(
      baseFeatures({
        accountAgeDays: 20,
        completedRentals: 0,
        cancelledRentals: 3,
        requestedAssetValueHalalas: 5_000_000,
      })
    );
    if (d.approved && d.finalScore < 40) {
      expect(d.requiresReview).toBe(true);
    }
  });

  it("auto-rejects when score is below threshold", () => {
    const d = computeRiskDecision(
      baseFeatures({
        accountAgeDays: 5,
        completedRentals: 0,
        disputedRentals: 3,
        cancelledRentals: 5,
        lateReturns: 2,
        countryIsSaudi: false,
        requestedAssetValueHalalas: 15_000_000,
      })
    );
    expect(d.approved).toBe(false);
    expect(d.finalScore).toBeLessThan(25);
  });

  it("clamps score between 0 and 100", () => {
    const perfect = computeRiskDecision(
      baseFeatures({
        accountAgeDays: 500,
        completedRentals: 20,
      })
    );
    expect(perfect.finalScore).toBeLessThanOrEqual(100);
    expect(perfect.finalScore).toBeGreaterThanOrEqual(0);
  });
});

describe("trustScoreToCategory", () => {
  it("returns low for scores >= 80", () => {
    expect(trustScoreToCategory(80)).toBe("low");
    expect(trustScoreToCategory(100)).toBe("low");
  });

  it("returns medium for scores 60-79", () => {
    expect(trustScoreToCategory(60)).toBe("medium");
    expect(trustScoreToCategory(79)).toBe("medium");
  });

  it("returns high for scores 25-59", () => {
    expect(trustScoreToCategory(25)).toBe("high");
    expect(trustScoreToCategory(59)).toBe("high");
  });

  it("returns ultra_high for scores below 25", () => {
    expect(trustScoreToCategory(0)).toBe("ultra_high");
    expect(trustScoreToCategory(24)).toBe("ultra_high");
  });
});
