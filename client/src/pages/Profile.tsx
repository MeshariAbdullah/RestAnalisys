import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User as UserIcon,
  Shield,
  BadgeCheck,
  Phone,
  Mail,
  Fingerprint,
  Save,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { authApi } from "@/lib/api";
import { saveSession } from "@/lib/auth";

function riskColor(cat: string): string {
  switch (cat) {
    case "low":
      return "bg-green-100 text-green-800";
    case "medium":
      return "bg-amber-100 text-amber-800";
    case "high":
      return "bg-red-100 text-red-700";
    case "ultra_high":
      return "bg-red-200 text-red-900";
    default:
      return "bg-neutral-200 text-neutral-700";
  }
}

function trustColor(score: number): string {
  if (score >= 70) return "bg-green-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-red-500";
}

function roleLabel(role: string): string {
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

export default function Profile() {
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => authApi.me(),
  });

  const [fullName, setFullName] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [nafathMsg, setNafathMsg] = useState<string | null>(null);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhoneE164(user.phoneE164 ?? "");
      setNationalId(user.nationalId ?? "");
    }
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: (data: { fullName?: string; phoneE164?: string }) =>
      authApi.updateProfile(data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      setProfileMsg("Profile updated successfully.");
      setTimeout(() => setProfileMsg(null), 3000);
    },
  });

  const nafathMutation = useMutation({
    mutationFn: (nid: string) => authApi.nafathVerify(nid),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      if (result.status === "verified") {
        setNafathMsg("Identity verified successfully.");
      } else {
        setNafathMsg(`Verification ${result.status}. Transaction: ${result.transactionId}`);
      }
      setTimeout(() => setNafathMsg(null), 5000);
    },
    onError: (err: Error) => {
      setNafathMsg(err.message ?? "Verification failed.");
      setTimeout(() => setNafathMsg(null), 5000);
    },
  });

  if (isLoading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!user) {
    return <div className="p-8 text-neutral-500">Unable to load profile.</div>;
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Profile & settings</h1>
        <p className="text-neutral-500 mb-8">
          Manage your account information and verification status.
        </p>

        {/* Personal Info */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-amber-500 rounded-full flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-neutral-950" />
              </div>
              <div>
                <p className="font-semibold">{user.fullName}</p>
                <p className="text-sm text-neutral-500">{roleLabel(user.role)}</p>
              </div>
              <Badge className={`ml-auto ${riskColor(user.riskCategory)} border-0`}>
                {user.riskCategory} risk
              </Badge>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMutation.mutate({ fullName, phoneE164: phoneE164 || undefined });
              }}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="email" className="text-xs">Email</Label>
                <Input id="email" value={user.email} disabled className="bg-neutral-50" />
              </div>
              <div>
                <Label htmlFor="fullName" className="text-xs">Full name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="phone" className="text-xs">Phone (E.164)</Label>
                <Input
                  id="phone"
                  value={phoneE164}
                  onChange={(e) => setPhoneE164(e.target.value)}
                  placeholder="+966500000000"
                />
              </div>

              {profileMsg && (
                <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded p-2">
                  {profileMsg}
                </p>
              )}

              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
              >
                {updateMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-1.5" />
                )}
                Save changes
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Trust Score */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-500" />
              Trust score
            </h2>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Progress
                  value={user.trustScore}
                  className="h-3"
                />
              </div>
              <span className="font-bold text-lg w-12 text-right">{user.trustScore}</span>
            </div>
            <p className="text-xs text-neutral-500 mt-2">
              Score ranges from 0 to 100. Higher scores unlock lower commitment
              percentages and faster approvals.
            </p>
          </CardContent>
        </Card>

        {/* Verification Status */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <BadgeCheck className="w-4 h-4 text-amber-500" />
              Verification status
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <VerificationRow
                icon={Fingerprint}
                label="Nafath identity"
                verified={user.nafathVerified}
              />
              <VerificationRow
                icon={Shield}
                label="KYC"
                verified={user.kycStatus === "verified"}
                detail={user.kycStatus}
              />
              <VerificationRow
                icon={Phone}
                label="Phone"
                verified={user.phoneVerified ?? false}
              />
              <VerificationRow
                icon={Mail}
                label="Email"
                verified={user.emailVerified ?? false}
              />
            </div>
          </CardContent>
        </Card>

        {/* Nafath Verification */}
        {!user.nafathVerified && (
          <Card>
            <CardContent className="p-6">
              <h2 className="font-semibold mb-2 flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-amber-500" />
                Verify via Nafath
              </h2>
              <p className="text-sm text-neutral-500 mb-4">
                Enter your National ID or Iqama number to start Nafath
                identity verification. This is required before booking luxury
                items.
              </p>
              <div className="flex gap-3">
                <Input
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder="National ID / Iqama"
                  className="max-w-xs"
                />
                <Button
                  onClick={() => nafathMutation.mutate(nationalId)}
                  disabled={!nationalId.trim() || nafathMutation.isPending}
                  className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                >
                  {nafathMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  ) : (
                    <Fingerprint className="w-4 h-4 mr-1.5" />
                  )}
                  Verify
                </Button>
              </div>
              {nafathMsg && (
                <p className="mt-3 text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded p-2">
                  {nafathMsg}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
  );
}

function VerificationRow({
  icon: Icon,
  label,
  verified,
  detail,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  verified: boolean;
  detail?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <Icon className="w-4 h-4 text-neutral-500 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {detail && (
          <p className="text-[11px] text-neutral-500">{detail}</p>
        )}
      </div>
      {verified ? (
        <Badge className="bg-green-100 text-green-800 border-0">Verified</Badge>
      ) : (
        <Badge className="bg-neutral-100 text-neutral-500 border-0">Pending</Badge>
      )}
    </div>
  );
}
