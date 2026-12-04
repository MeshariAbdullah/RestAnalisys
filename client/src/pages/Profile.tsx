import React, { useEffect, useState } from "react";
import { authApi, type User } from "@/lib/api";
import { saveSession } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Shield,
  CheckCircle2,
  XCircle,
  Loader2,
  Save,
  Fingerprint,
} from "lucide-react";

function trustScoreColor(score: number) {
  if (score >= 80) return "bg-green-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-red-500";
}

function riskBadgeVariant(cat: string) {
  switch (cat) {
    case "low":
      return "success" as const;
    case "medium":
      return "warning" as const;
    case "high":
    case "ultra_high":
      return "error" as const;
    default:
      return "secondary" as const;
  }
}

function VerificationRow({
  label,
  verified,
}: {
  label: string;
  verified: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-neutral-600">{label}</span>
      {verified ? (
        <span className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4" /> Verified
        </span>
      ) : (
        <span className="flex items-center gap-1.5 text-neutral-400 text-sm">
          <XCircle className="w-4 h-4" /> Not verified
        </span>
      )}
    </div>
  );
}

export default function Profile() {
  const [user, setUser] = useState<(User & { phoneVerified?: boolean; emailVerified?: boolean }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [nationalIdInput, setNationalIdInput] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    authApi.me().then((u) => {
      setUser(u);
      setFullName(u.fullName);
      setPhone(u.phoneE164 ?? "");
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await authApi.updateProfile({ fullName, phoneE164: phone || undefined });
      setUser(updated);
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      setMessage({ type: "success", text: "Profile updated" });
    } catch (err: unknown) {
      setMessage({ type: "error", text: (err as Error).message || "Update failed" });
    } finally {
      setSaving(false);
    }
  }

  async function handleNafath() {
    if (!nationalIdInput.trim()) return;
    setVerifying(true);
    setMessage(null);
    try {
      const res = await authApi.nafathVerify(nationalIdInput.trim());
      if (res.status === "verified") {
        const refreshed = await authApi.me();
        setUser(refreshed);
        const token = localStorage.getItem("auth_token");
        if (token) saveSession(token, refreshed);
        setMessage({ type: "success", text: "Identity verified successfully" });
      } else {
        setMessage({ type: "success", text: `Verification initiated (${res.status})` });
      }
    } catch (err: unknown) {
      setMessage({ type: "error", text: (err as Error).message || "Verification failed" });
    } finally {
      setVerifying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6 text-center text-neutral-500">Unable to load profile.</div>
    );
  }

  const initials = user.fullName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const hasUnsavedChanges = fullName !== user.fullName || phone !== (user.phoneE164 ?? "");

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Profile & Settings</h1>

      {message && (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            message.type === "success"
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {message.text}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 bg-amber-500 rounded-full flex items-center justify-center shrink-0">
              <span className="text-lg font-bold text-neutral-950">{initials}</span>
            </div>
            <div>
              <p className="font-semibold text-lg">{user.fullName}</p>
              <Badge variant="outline" className="mt-1 capitalize">
                {user.role.replace("_", " ")}
              </Badge>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user.email} disabled className="bg-neutral-100" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone (E.164)</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+966500000000"
              />
            </div>
            <div className="space-y-2">
              <Label>National ID</Label>
              <Input value={user.nationalId ?? "Not linked"} disabled className="bg-neutral-100" />
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving || !hasUnsavedChanges}>
              {saving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Trust & Risk</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-neutral-600">Trust Score</span>
              <span className="text-sm font-semibold">{user.trustScore}/100</span>
            </div>
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-neutral-200">
              <div
                className={`h-full rounded-full transition-all ${trustScoreColor(user.trustScore)}`}
                style={{ width: `${user.trustScore}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-neutral-600">Risk Category</span>
            <Badge variant={riskBadgeVariant(user.riskCategory)} className="capitalize">
              {user.riskCategory.replace("_", " ")}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Verification Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <VerificationRow label="Nafath (National ID)" verified={user.nafathVerified} />
          <VerificationRow
            label="KYC"
            verified={user.kycStatus === "verified"}
          />
          <VerificationRow label="Phone" verified={user.phoneVerified ?? false} />
          <VerificationRow label="Email" verified={user.emailVerified ?? false} />

          {!user.nafathVerified && (
            <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3">
              <div className="flex items-center gap-2 text-amber-800">
                <Fingerprint className="w-5 h-5" />
                <span className="text-sm font-medium">Verify your identity with Nafath</span>
              </div>
              <p className="text-xs text-amber-700">
                Identity verification is required to rent luxury items. Enter your
                National ID / Iqama number to begin.
              </p>
              <div className="flex gap-2">
                <Input
                  value={nationalIdInput}
                  onChange={(e) => setNationalIdInput(e.target.value)}
                  placeholder="National ID or Iqama"
                  className="max-w-xs"
                />
                <Button
                  onClick={handleNafath}
                  disabled={verifying || !nationalIdInput.trim()}
                  variant="default"
                  size="sm"
                >
                  {verifying ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Shield className="w-4 h-4 mr-2" />
                  )}
                  Verify
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
