import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User as UserIcon,
  Shield,
  BadgeCheck,
  Phone,
  Mail,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { authApi } from "@/lib/api";
import { saveSession, getCurrentUser } from "@/lib/auth";
import Layout from "@/components/Layout";

const riskColors: Record<string, string> = {
  low: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-orange-100 text-orange-700",
  ultra_high: "bg-red-100 text-red-700",
};

const kycLabels: Record<string, { label: string; color: string }> = {
  unverified: { label: "Unverified", color: "bg-neutral-100 text-neutral-600" },
  pending: { label: "Pending", color: "bg-amber-100 text-amber-700" },
  verified: { label: "Verified", color: "bg-green-100 text-green-700" },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-700" },
};

export default function Profile() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(),
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [nafathMsg, setNafathMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phoneE164 ?? "");
    }
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: (data: { fullName?: string; phoneE164?: string }) =>
      authApi.updateMe(data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
    },
  });

  const nafathMutation = useMutation({
    mutationFn: (nid: string) => authApi.nafathVerify(nid),
    onSuccess: (result) => {
      setNafathMsg(
        result.status === "verified"
          ? "Nafath verification successful!"
          : `Verification status: ${result.status}`
      );
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (err: Error) => {
      setNafathMsg(`Verification failed: ${err.message}`);
    },
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="p-8 text-center text-neutral-500">Loading profile…</div>
      </Layout>
    );
  }
  if (!user) {
    return (
      <Layout>
        <div className="p-8 text-center text-neutral-500">Unable to load profile.</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-14 h-14 bg-amber-500 rounded-full flex items-center justify-center">
            <UserIcon className="w-7 h-7 text-neutral-950" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{user.fullName}</h1>
            <p className="text-sm text-neutral-500">{user.email}</p>
          </div>
          <Badge className="ml-auto text-xs capitalize bg-neutral-900 text-white">
            {user.role.replace(/_/g, " ")}
          </Badge>
        </div>

        {/* Trust & verification status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
                <Shield className="w-4 h-4" />
                Trust score
              </div>
              <p className="text-3xl font-bold mb-2">{user.trustScore}</p>
              <Progress value={user.trustScore} className="h-2" />
              <Badge className={`mt-2 ${riskColors[user.riskCategory] ?? ""}`}>
                {user.riskCategory.replace(/_/g, " ")} risk
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
                <BadgeCheck className="w-4 h-4" />
                KYC status
              </div>
              <Badge
                className={`text-sm ${kycLabels[user.kycStatus]?.color ?? ""}`}
              >
                {kycLabels[user.kycStatus]?.label ?? user.kycStatus}
              </Badge>
              <div className="mt-3 space-y-1.5 text-xs">
                <VerifyRow
                  label="Nafath"
                  verified={user.nafathVerified}
                />
                <VerifyRow label="Phone" verified={!!user.phoneE164} />
                <VerifyRow label="Email" verified={true} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
                <AlertTriangle className="w-4 h-4" />
                Account status
              </div>
              {user.isBlocked ? (
                <Badge className="bg-red-100 text-red-700">Blocked</Badge>
              ) : (
                <Badge className="bg-green-100 text-green-700">Active</Badge>
              )}
              <p className="text-xs text-neutral-400 mt-2">
                ID: #{user.id}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Nafath verification */}
        {!user.nafathVerified && (
          <Card className="mb-6 border-amber-200 bg-amber-50/30">
            <CardContent className="p-5">
              <h2 className="font-semibold mb-2 flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-amber-500" />
                Verify your identity via Nafath
              </h2>
              <p className="text-sm text-neutral-600 mb-4">
                Nafath verification is required to rent items or sign legal contracts on the platform.
              </p>
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <Label className="text-xs">National ID / Iqama</Label>
                  <Input
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    placeholder="10-digit ID number"
                  />
                </div>
                <Button
                  onClick={() => nafathMutation.mutate(nationalId)}
                  disabled={!nationalId || nafathMutation.isPending}
                  className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                >
                  {nafathMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Verify"
                  )}
                </Button>
              </div>
              {nafathMsg && (
                <p className="text-sm mt-3 text-amber-700">{nafathMsg}</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Edit profile */}
        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4">Profile details</h2>
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Full name</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-xs">Phone (Saudi mobile)</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+9665XXXXXXXX"
                />
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input value={user.email} disabled className="bg-neutral-50" />
              </div>
              <Button
                onClick={() =>
                  updateMutation.mutate({
                    fullName: fullName !== user.fullName ? fullName : undefined,
                    phoneE164: phone !== (user.phoneE164 ?? "") ? phone : undefined,
                  })
                }
                disabled={updateMutation.isPending}
                className="bg-neutral-900 text-white hover:bg-neutral-800"
              >
                {updateMutation.isPending ? "Saving…" : "Save changes"}
              </Button>
              {updateMutation.isSuccess && (
                <p className="text-sm text-green-600">Profile updated successfully.</p>
              )}
              {updateMutation.isError && (
                <p className="text-sm text-red-600">
                  {(updateMutation.error as Error).message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function VerifyRow({
  label,
  verified,
}: {
  label: string;
  verified: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      {verified ? (
        <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
      ) : (
        <XCircle className="w-3.5 h-3.5 text-neutral-300" />
      )}
      <span className={verified ? "text-neutral-700" : "text-neutral-400"}>
        {label}
      </span>
    </div>
  );
}
