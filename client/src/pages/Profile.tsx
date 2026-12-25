import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  User,
  Shield,
  BadgeCheck,
  Phone,
  Mail,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { authApi } from "@/lib/api";

const KYC_COLORS: Record<string, string> = {
  verified: "bg-green-100 text-green-700",
  pending: "bg-amber-100 text-amber-700",
  rejected: "bg-red-100 text-red-700",
  unverified: "bg-neutral-200 text-neutral-600",
};

const RISK_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
  ultra_high: "bg-red-200 text-red-800",
};

export default function Profile() {
  const queryClient = useQueryClient();
  const [nationalId, setNationalId] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState(false);

  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(),
  });

  async function handleNafathVerify() {
    if (!nationalId.trim()) return;
    setVerifying(true);
    setVerifyError(null);
    setVerifySuccess(false);
    try {
      const result = await authApi.nafathVerify(nationalId);
      if (result.status === "verified") {
        setVerifySuccess(true);
        queryClient.invalidateQueries({ queryKey: ["me"] });
      } else {
        setVerifyError(`Verification status: ${result.status}`);
      }
    } catch (err) {
      setVerifyError((err as Error).message ?? "Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (!user) return <div className="p-8">Could not load profile.</div>;

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">My profile</h1>
      <p className="text-neutral-500 mb-8">
        Account details, verification status, and trust score.
      </p>

      <div className="grid gap-6">
        {/* Basic info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="w-4 h-4" /> Account information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Full name" value={user.fullName} />
            <Row label="Email" value={user.email} />
            {user.phoneE164 && <Row label="Phone" value={user.phoneE164} />}
            <Row label="Role" value={user.role.replace(/_/g, " ")} />
            {user.nationalId && <Row label="National ID" value={user.nationalId} />}
          </CardContent>
        </Card>

        {/* Verification */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4" /> Verification status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <VerificationBadge
                label="KYC"
                status={user.kycStatus}
                verified={user.kycStatus === "verified"}
              />
              <VerificationBadge
                label="Nafath"
                status={user.nafathVerified ? "verified" : "unverified"}
                verified={user.nafathVerified}
              />
              <VerificationBadge
                label="Phone"
                status={user.phoneVerified ? "verified" : "unverified"}
                verified={user.phoneVerified ?? false}
              />
              <VerificationBadge
                label="Email"
                status={user.emailVerified ? "verified" : "unverified"}
                verified={user.emailVerified ?? false}
              />
            </div>

            {!user.nafathVerified && (
              <div className="border rounded-lg p-4 bg-amber-50/50">
                <p className="text-sm font-semibold mb-1 flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 text-amber-600" />
                  Verify with Nafath
                </p>
                <p className="text-xs text-neutral-500 mb-3">
                  Required to rent luxury items. Enter your National ID or Iqama number.
                </p>
                <div className="flex gap-2">
                  <Input
                    placeholder="10-digit National ID"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    maxLength={10}
                    className="max-w-xs"
                  />
                  <Button
                    onClick={handleNafathVerify}
                    disabled={verifying || !nationalId.trim()}
                    className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                  >
                    {verifying ? "Verifying..." : "Verify"}
                  </Button>
                </div>
                {verifyError && (
                  <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> {verifyError}
                  </p>
                )}
                {verifySuccess && (
                  <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Identity verified successfully!
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trust score */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4" /> Trust score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 mb-3">
              <div className="text-4xl font-bold">{user.trustScore}</div>
              <div className="flex-1">
                <Progress value={user.trustScore} className="h-3" />
              </div>
              <Badge className={RISK_COLORS[user.riskCategory] ?? "bg-neutral-200"}>
                {user.riskCategory.replace(/_/g, " ")}
              </Badge>
            </div>
            <p className="text-xs text-neutral-500">
              {user.trustScore >= 70
                ? "Trusted status: 100% legal commitment on rentals."
                : "New/untrusted: 150% legal commitment on rentals. Complete more rentals and maintain good standing to reach trusted status."}
            </p>
          </CardContent>
        </Card>

        {user.isBlocked && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-800">Account blocked</p>
                <p className="text-sm text-red-700 mt-1">
                  Your account is currently blocked. Please contact support for assistance.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-neutral-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function VerificationBadge({
  label,
  status,
  verified,
}: {
  label: string;
  status: string;
  verified: boolean;
}) {
  return (
    <div className={`rounded-lg p-3 text-center ${verified ? "bg-green-50" : "bg-neutral-50"}`}>
      {verified ? (
        <CheckCircle className="w-5 h-5 mx-auto text-green-600 mb-1" />
      ) : (
        <XCircle className="w-5 h-5 mx-auto text-neutral-400 mb-1" />
      )}
      <p className="text-xs font-semibold">{label}</p>
      <p className="text-[10px] text-neutral-500 capitalize">{status}</p>
    </div>
  );
}
