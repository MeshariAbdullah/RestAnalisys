import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User,
  Shield,
  Phone,
  Mail,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Save,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { authApi } from "@/lib/api";
import { toast } from "@/hooks/useToast";
import { saveSession, getCurrentUser } from "@/lib/auth";

function VerificationBadge({ verified, label }: { verified: boolean; label: string }) {
  return verified ? (
    <Badge className="bg-green-100 text-green-700 border-0">
      <CheckCircle className="w-3 h-3 mr-1" /> {label} verified
    </Badge>
  ) : (
    <Badge className="bg-amber-100 text-amber-800 border-0">
      <XCircle className="w-3 h-3 mr-1" /> {label} unverified
    </Badge>
  );
}

function RiskBadge({ category }: { category: string }) {
  const colors: Record<string, string> = {
    low: "bg-green-100 text-green-700",
    medium: "bg-amber-100 text-amber-800",
    high: "bg-red-100 text-red-700",
    ultra_high: "bg-red-200 text-red-900",
  };
  return (
    <Badge className={`${colors[category] ?? "bg-neutral-100 text-neutral-700"} border-0 capitalize`}>
      {category.replace(/_/g, " ")} risk
    </Badge>
  );
}

export default function Profile() {
  const qc = useQueryClient();
  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(),
  });

  const [fullName, setFullName] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [editing, setEditing] = useState(false);

  React.useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhoneE164(user.phoneE164 ?? "");
    }
  }, [user]);

  const updateProfile = useMutation({
    mutationFn: (data: { fullName?: string; phoneE164?: string }) =>
      fetch(
        (import.meta.env.VITE_API_URL ?? "") + "/api/auth/profile",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          },
          body: JSON.stringify(data),
        }
      ).then(async (r) => {
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          throw new Error(e.error ?? "Update failed");
        }
        return r.json();
      }),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["me"] });
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      toast({ title: "Profile updated", variant: "success" });
      setEditing(false);
    },
    onError: (err: Error) => {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  const nafathMutation = useMutation({
    mutationFn: () => authApi.nafathVerify(nationalId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["me"] });
      toast({ title: "Identity verified via Nafath", variant: "success" });
    },
    onError: (err: Error) => {
      toast({ title: "Nafath verification failed", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading || !user) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">My Profile</h1>
      <p className="text-neutral-500 mb-8">Manage your account and verification status.</p>

      <div className="space-y-6">
        {/* Account info */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold uppercase text-neutral-500 flex items-center gap-2">
                <User className="w-4 h-4" /> Account information
              </h2>
              {!editing && (
                <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                  Edit
                </Button>
              )}
            </div>

            {editing ? (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone (E.164 format)</Label>
                  <Input
                    id="phone"
                    value={phoneE164}
                    onChange={(e) => setPhoneE164(e.target.value)}
                    placeholder="+966XXXXXXXXX"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() =>
                      updateProfile.mutate({ fullName, phoneE164 })
                    }
                    disabled={updateProfile.isPending}
                    className="bg-neutral-900 hover:bg-neutral-800"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {updateProfile.isPending ? "Saving…" : "Save changes"}
                  </Button>
                  <Button variant="outline" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-neutral-500">Full name</p>
                  <p className="font-medium">{user.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Email</p>
                  <p className="font-medium flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-neutral-400" />
                    {user.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Phone</p>
                  <p className="font-medium flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-neutral-400" />
                    {user.phoneE164 ?? "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Role</p>
                  <Badge className="bg-neutral-100 text-neutral-700 border-0 capitalize">
                    {user.role.replace(/_/g, " ")}
                  </Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Identity verification */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-sm font-semibold uppercase text-neutral-500 flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4" /> Identity & verification
            </h2>
            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-neutral-500 mb-1">Nafath identity</p>
                <VerificationBadge verified={user.nafathVerified} label="Nafath" />
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-1">KYC status</p>
                <Badge
                  className={`border-0 capitalize ${
                    user.kycStatus === "verified"
                      ? "bg-green-100 text-green-700"
                      : user.kycStatus === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {user.kycStatus}
                </Badge>
              </div>
              {user.nationalId && (
                <div>
                  <p className="text-xs text-neutral-500">National ID</p>
                  <p className="font-mono text-sm">
                    {"●".repeat(Math.max(0, user.nationalId.length - 4))}
                    {user.nationalId.slice(-4)}
                  </p>
                </div>
              )}
            </div>

            {!user.nafathVerified && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium text-amber-900 mb-1">
                      Verify your identity
                    </p>
                    <p className="text-sm text-amber-700 mb-3">
                      You need Nafath verification to sign contracts and rent luxury items.
                      Enter your national ID or Iqama number to begin.
                    </p>
                    <div className="flex gap-2">
                      <Input
                        placeholder="National ID / Iqama"
                        value={nationalId}
                        onChange={(e) => setNationalId(e.target.value)}
                        className="max-w-xs"
                      />
                      <Button
                        onClick={() => nafathMutation.mutate()}
                        disabled={nationalId.length < 10 || nafathMutation.isPending}
                        className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                      >
                        {nafathMutation.isPending ? "Verifying…" : "Verify"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trust & risk */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-sm font-semibold uppercase text-neutral-500 mb-4">
              Trust & risk profile
            </h2>
            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-neutral-500 mb-2">Trust score</p>
                <div className="flex items-center gap-3">
                  <Progress value={user.trustScore} className="flex-1 h-3" />
                  <span className="font-bold text-lg">{user.trustScore}</span>
                </div>
                <p className="text-xs text-neutral-400 mt-1">
                  Higher scores unlock lower commitment percentages.
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-2">Risk category</p>
                <RiskBadge category={user.riskCategory} />
                <p className="text-xs text-neutral-400 mt-2">
                  {user.riskCategory === "low"
                    ? "You enjoy reduced commitment rates."
                    : user.riskCategory === "medium"
                    ? "Standard commitment rates apply."
                    : "Higher commitment rates apply due to risk profile."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
