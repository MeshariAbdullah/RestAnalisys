import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi, formatSar } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Shield,
  BadgeCheck,
  Phone,
  Mail,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Loader2,
  User as UserIcon,
} from "lucide-react";

function roleName(role: string): string {
  const map: Record<string, string> = {
    renter: "Renter",
    owner: "Asset Owner",
    inspector: "Inspector",
    operations: "Operations",
    admin: "Admin",
    super_admin: "Super Admin",
  };
  return map[role] ?? role;
}

function riskColor(cat: string): string {
  switch (cat) {
    case "low":
      return "bg-green-100 text-green-800";
    case "medium":
      return "bg-amber-100 text-amber-800";
    case "high":
      return "bg-orange-100 text-orange-800";
    case "ultra_high":
      return "bg-red-100 text-red-800";
    default:
      return "bg-neutral-100 text-neutral-800";
  }
}

function kycColor(status: string): string {
  switch (status) {
    case "verified":
      return "bg-green-100 text-green-800";
    case "pending":
      return "bg-amber-100 text-amber-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    default:
      return "bg-neutral-100 text-neutral-800";
  }
}

export default function Profile() {
  const qc = useQueryClient();
  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(),
  });

  const [nationalId, setNationalId] = useState("");
  const [nafathError, setNafathError] = useState<string | null>(null);

  const nafathMutation = useMutation({
    mutationFn: (nid: string) => authApi.nafathVerify(nid),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["me"] });
      setNafathError(null);
    },
    onError: (err: Error) => {
      setNafathError(err.message);
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 text-center text-neutral-500">
        Unable to load profile.
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">My Profile</h1>

      {/* Basic Info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start gap-5">
            <div className="w-14 h-14 bg-amber-500 rounded-full flex items-center justify-center shrink-0">
              <UserIcon className="w-7 h-7 text-neutral-950" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <h2 className="text-lg font-semibold">{user.fullName}</h2>
              <p className="text-sm text-neutral-500">{user.email}</p>
              {user.phoneE164 && (
                <p className="text-sm text-neutral-500">{user.phoneE164}</p>
              )}
              <Badge variant="outline" className="mt-2">
                {roleName(user.role)}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verification Status */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <h3 className="text-base font-semibold mb-2">Verification Status</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-lg border">
              {user.nafathVerified ? (
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-neutral-400 shrink-0" />
              )}
              <div>
                <p className="text-sm font-medium">Nafath Identity</p>
                <p className="text-xs text-neutral-500">
                  {user.nafathVerified ? "Verified" : "Not verified"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg border">
              <BadgeCheck
                className={`w-5 h-5 shrink-0 ${
                  user.kycStatus === "verified"
                    ? "text-green-600"
                    : "text-neutral-400"
                }`}
              />
              <div>
                <p className="text-sm font-medium">KYC</p>
                <Badge className={kycColor(user.kycStatus)} variant="secondary">
                  {user.kycStatus}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg border">
              <Phone
                className={`w-5 h-5 shrink-0 ${
                  user.phoneVerified
                    ? "text-green-600"
                    : "text-neutral-400"
                }`}
              />
              <div>
                <p className="text-sm font-medium">Phone</p>
                <p className="text-xs text-neutral-500">
                  {user.phoneVerified ? "Verified" : "Not verified"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg border">
              <Mail
                className={`w-5 h-5 shrink-0 ${
                  user.emailVerified
                    ? "text-green-600"
                    : "text-neutral-400"
                }`}
              />
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-xs text-neutral-500">
                  {user.emailVerified ? "Verified" : "Not verified"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trust & Risk */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-base font-semibold mb-4">Trust & Risk Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-neutral-500 mb-1">Trust Score</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-neutral-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all"
                    style={{ width: `${user.trustScore}%` }}
                  />
                </div>
                <span className="text-sm font-semibold w-10 text-right">
                  {user.trustScore}
                </span>
              </div>
            </div>
            <div>
              <p className="text-sm text-neutral-500 mb-1">Risk Category</p>
              <Badge className={riskColor(user.riskCategory)} variant="secondary">
                {user.riskCategory.replace("_", " ")}
              </Badge>
            </div>
          </div>
          {user.isBlocked && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <p className="text-sm text-red-700">
                Your account is currently blocked. Please contact support.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nafath Verification */}
      {!user.nafathVerified && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-semibold">
                Verify your identity with Nafath
              </h3>
            </div>
            <p className="text-sm text-neutral-500">
              Nafath verification is required to sign rental contracts and access
              high-trust features. Enter your national ID or Iqama number below.
            </p>
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <Label htmlFor="nationalId" className="text-sm">
                  National ID / Iqama
                </Label>
                <Input
                  id="nationalId"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder="10-digit ID"
                  maxLength={10}
                />
              </div>
              <Button
                onClick={() => nafathMutation.mutate(nationalId)}
                disabled={
                  nationalId.length < 10 || nafathMutation.isPending
                }
                className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
              >
                {nafathMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Verify
              </Button>
            </div>
            {nafathError && (
              <p className="text-sm text-red-600">{nafathError}</p>
            )}
            {nafathMutation.isSuccess && (
              <p className="text-sm text-green-600">
                Nafath verification completed successfully.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
