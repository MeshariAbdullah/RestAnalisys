import React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  BadgeCheck,
  AlertCircle,
  Clock,
  Fingerprint,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { authApi, type User } from "@/lib/api";

const RISK_COLORS: Record<User["riskCategory"], { bg: string; text: string; label: string }> = {
  low: { bg: "bg-green-100", text: "text-green-800", label: "Low" },
  medium: { bg: "bg-amber-100", text: "text-amber-800", label: "Medium" },
  high: { bg: "bg-orange-100", text: "text-orange-800", label: "High" },
  ultra_high: { bg: "bg-red-100", text: "text-red-800", label: "Ultra High" },
};

const KYC_CONFIG: Record<User["kycStatus"], { variant: "success" | "warning" | "error" | "secondary"; label: string }> = {
  verified: { variant: "success", label: "Verified" },
  pending: { variant: "warning", label: "Pending" },
  rejected: { variant: "error", label: "Rejected" },
  unverified: { variant: "secondary", label: "Unverified" },
};

const ROLE_LABELS: Record<User["role"], string> = {
  renter: "Renter",
  owner: "Asset Owner",
  inspector: "Inspector",
  operations: "Operations",
  admin: "Admin",
  super_admin: "Super Admin",
};

function trustScoreColor(score: number): string {
  if (score >= 70) return "bg-green-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-red-500";
}

export default function Profile() {
  const { data: user, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: () => authApi.me(),
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 animate-pulse rounded mb-8" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 bg-neutral-100 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) return null;

  const risk = RISK_COLORS[user.riskCategory];
  const kyc = KYC_CONFIG[user.kycStatus];

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">My Profile</h1>
      <p className="text-neutral-500 mb-8">Account details and verification status.</p>

      {/* Basic info */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-amber-500 rounded-full flex items-center justify-center shrink-0">
              <UserIcon className="w-7 h-7 text-neutral-950" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold">{user.fullName}</h2>
              <Badge className={`mt-1 ${risk.bg} ${risk.text} border-0`}>
                {ROLE_LABELS[user.role]}
              </Badge>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-neutral-600">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{user.email}</span>
                </div>
                {user.phoneE164 && (
                  <div className="flex items-center gap-2 text-neutral-600">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{user.phoneE164}</span>
                  </div>
                )}
                {user.nationalId && (
                  <div className="flex items-center gap-2 text-neutral-600">
                    <Fingerprint className="w-4 h-4 shrink-0" />
                    <span>National ID: {user.nationalId}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trust score & risk */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-4">
            Trust & Risk
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Trust Score</span>
                <span className="text-2xl font-bold">{user.trustScore}</span>
              </div>
              <div className="relative">
                <Progress
                  value={user.trustScore}
                  className="h-3"
                />
                <div
                  className={`absolute inset-0 h-3 rounded-full ${trustScoreColor(user.trustScore)} opacity-80`}
                  style={{ width: `${user.trustScore}%`, transition: "width 0.5s" }}
                />
              </div>
              <p className="text-xs text-neutral-400 mt-1">0 = highest risk, 100 = most trusted</p>
            </div>
            <div>
              <span className="text-sm font-medium block mb-2">Risk Category</span>
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg ${risk.bg}`}>
                <Shield className={`w-5 h-5 ${risk.text}`} />
                <span className={`text-lg font-semibold ${risk.text}`}>{risk.label}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verification status */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-4">
            Verification
          </h3>
          <div className="space-y-4">
            {/* Nafath */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {user.nafathVerified ? (
                  <BadgeCheck className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-neutral-400" />
                )}
                <div>
                  <p className="text-sm font-medium">Nafath Identity</p>
                  <p className="text-xs text-neutral-500">Saudi national digital identity</p>
                </div>
              </div>
              {user.nafathVerified ? (
                <Badge variant="success">Verified</Badge>
              ) : (
                <Button
                  size="sm"
                  className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                  onClick={() => {
                    window.location.href = "/browse";
                  }}
                >
                  Verify now
                </Button>
              )}
            </div>

            {/* KYC */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {user.kycStatus === "verified" ? (
                  <BadgeCheck className="w-5 h-5 text-green-600" />
                ) : user.kycStatus === "pending" ? (
                  <Clock className="w-5 h-5 text-amber-500" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-neutral-400" />
                )}
                <div>
                  <p className="text-sm font-medium">KYC Status</p>
                  <p className="text-xs text-neutral-500">Know Your Customer verification</p>
                </div>
              </div>
              <Badge variant={kyc.variant}>{kyc.label}</Badge>
            </div>

            {/* Phone */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {user.phoneE164 ? (
                  <BadgeCheck className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-neutral-400" />
                )}
                <div>
                  <p className="text-sm font-medium">Phone Number</p>
                  <p className="text-xs text-neutral-500">
                    {user.phoneE164 ? user.phoneE164 : "No phone linked"}
                  </p>
                </div>
              </div>
              {user.phoneE164 ? (
                <Badge variant="success">Linked</Badge>
              ) : (
                <Badge variant="secondary">Not linked</Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account info */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-4">
            Account
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-neutral-500">Account ID</p>
              <p className="font-mono font-medium">{user.id}</p>
            </div>
            <div>
              <p className="text-neutral-500">Role</p>
              <p className="font-medium">{ROLE_LABELS[user.role]}</p>
            </div>
            <div>
              <p className="text-neutral-500">Status</p>
              <p className="font-medium">
                {user.isBlocked ? (
                  <span className="text-red-600">Blocked</span>
                ) : (
                  <span className="text-green-600">Active</span>
                )}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
