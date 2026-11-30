import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi, formatSar, type User } from "@/lib/api";
import { getCurrentUser, saveSession } from "@/lib/auth";
import { useToast } from "@/components/ui/toast";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  User as UserIcon,
  Phone,
  Mail,
  CreditCard,
  Star,
  Loader2,
} from "lucide-react";

function trustLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Low";
}

function trustColor(score: number): string {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-blue-600";
  if (score >= 40) return "text-amber-600";
  return "text-red-600";
}

function riskBadge(category: string) {
  const map: Record<string, string> = {
    low: "bg-green-100 text-green-800",
    medium: "bg-amber-100 text-amber-800",
    high: "bg-red-100 text-red-800",
    ultra_high: "bg-red-200 text-red-900",
  };
  return map[category] ?? "bg-neutral-100 text-neutral-800";
}

function kycBadge(status: string) {
  const map: Record<string, { className: string; label: string }> = {
    unverified: { className: "bg-neutral-100 text-neutral-700", label: "Unverified" },
    pending: { className: "bg-amber-100 text-amber-800", label: "Pending" },
    verified: { className: "bg-green-100 text-green-800", label: "Verified" },
    rejected: { className: "bg-red-100 text-red-800", label: "Rejected" },
  };
  return map[status] ?? { className: "bg-neutral-100 text-neutral-700", label: status };
}

export default function Profile() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const cached = getCurrentUser();
  const [nationalId, setNationalId] = useState("");

  const { data: user } = useQuery<User>({
    queryKey: ["me"],
    queryFn: authApi.me,
    initialData: cached ?? undefined,
  });

  const nafathMutation = useMutation({
    mutationFn: (nid: string) => authApi.nafathVerify(nid),
    onSuccess: (data) => {
      toast({
        type: "success",
        title: "Nafath Verification Initiated",
        description: `Transaction ${data.transactionId} — please confirm in the Nafath app.`,
      });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      authApi.me().then((u) => {
        saveSession(localStorage.getItem("auth_token")!, u);
      });
    },
    onError: (err: Error) => {
      toast({
        type: "error",
        title: "Verification Failed",
        description: err.message,
      });
    },
  });

  if (!user) return null;

  const kyc = kycBadge(user.kycStatus);

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Profile</h1>
        <p className="text-neutral-500 mt-1">Manage your identity and view your trust score</p>
      </div>

      {/* Identity Card */}
      <div className="bg-white rounded-xl border p-6 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center">
            <UserIcon className="w-7 h-7 text-amber-700" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">{user.fullName}</h2>
            <p className="text-sm text-neutral-500 capitalize">{user.role.replace("_", " ")}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div className="flex items-center gap-3 text-sm">
            <Mail className="w-4 h-4 text-neutral-400" />
            <span>{user.email}</span>
          </div>
          {user.phoneE164 && (
            <div className="flex items-center gap-3 text-sm">
              <Phone className="w-4 h-4 text-neutral-400" />
              <span>{user.phoneE164}</span>
            </div>
          )}
          {user.nationalId && (
            <div className="flex items-center gap-3 text-sm">
              <CreditCard className="w-4 h-4 text-neutral-400" />
              <span>ID: {user.nationalId}</span>
            </div>
          )}
        </div>
      </div>

      {/* Nafath Verification */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {user.nafathVerified ? (
              <ShieldCheck className="w-6 h-6 text-green-600" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-amber-500" />
            )}
            <div>
              <h3 className="font-semibold">Nafath Digital Identity</h3>
              <p className="text-sm text-neutral-500">
                Saudi National Single Sign-On verification
              </p>
            </div>
          </div>
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${kyc.className}`}>
            {kyc.label}
          </span>
        </div>

        {user.nafathVerified ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-sm text-green-800">
              Your identity has been verified via Nafath. You have full access to the platform
              and benefit from a reduced legal commitment rate (100% vs 150%).
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-sm text-amber-800">
                Verifying your identity through Nafath unlocks lower commitment rates and builds
                your trust score. You&apos;ll need your Iqama or National ID number.
              </p>
            </div>
            <div className="flex gap-3">
              <input
                type="text"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="National ID / Iqama number"
                className="flex-1 rounded-lg border border-neutral-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                maxLength={10}
              />
              <button
                onClick={() => {
                  if (nationalId.length < 10) {
                    toast({ type: "warning", title: "Please enter a valid 10-digit ID" });
                    return;
                  }
                  nafathMutation.mutate(nationalId);
                }}
                disabled={nafathMutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-medium text-neutral-950 hover:bg-amber-400 disabled:opacity-50 transition-colors"
              >
                {nafathMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Shield className="w-4 h-4" />
                )}
                Verify
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Trust Score */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center gap-3 mb-4">
          <Star className="w-6 h-6 text-amber-500" />
          <h3 className="font-semibold">Trust Score</h3>
        </div>

        <div className="flex items-center gap-6">
          <div className="relative w-24 h-24">
            <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="3"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray={`${user.trustScore}, 100`}
                className={trustColor(user.trustScore)}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-xl font-bold ${trustColor(user.trustScore)}`}>
                {user.trustScore}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm">
              Rating: <span className={`font-semibold ${trustColor(user.trustScore)}`}>{trustLabel(user.trustScore)}</span>
            </p>
            <p className="text-sm">
              Risk Category:{" "}
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${riskBadge(user.riskCategory)}`}>
                {user.riskCategory.replace("_", " ")}
              </span>
            </p>
            <p className="text-xs text-neutral-500 mt-2">
              {user.nafathVerified
                ? "Legal commitment: 100% of asset value"
                : "Legal commitment: 150% of asset value (verify Nafath to reduce to 100%)"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
