import React, { useEffect, useState } from "react";
import { authApi, type User } from "@/lib/api";
import { getCurrentUser, saveSession } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Shield,
  BadgeCheck,
  Phone,
  Mail,
  UserCircle,
  Save,
  Loader2,
} from "lucide-react";

function trustColor(score: number): string {
  if (score < 40) return "bg-red-500";
  if (score <= 70) return "bg-yellow-500";
  return "bg-emerald-500";
}

function trustLabel(score: number): string {
  if (score < 40) return "Low";
  if (score <= 70) return "Moderate";
  return "Good";
}

function roleBadgeColor(role: string): string {
  const map: Record<string, string> = {
    renter: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    owner: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    inspector: "bg-teal-500/20 text-teal-300 border-teal-500/30",
    operations: "bg-orange-500/20 text-orange-300 border-orange-500/30",
    admin: "bg-red-500/20 text-red-300 border-red-500/30",
    super_admin: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  };
  return map[role] ?? "bg-neutral-500/20 text-neutral-300 border-neutral-500/30";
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
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [nafathLoading, setNafathLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [nationalId, setNationalId] = useState("");

  useEffect(() => {
    authApi
      .me()
      .then((u) => {
        setUser(u);
        setFullName(u.fullName);
        setPhone(u.phoneE164 ?? "");
      })
      .catch(() => {
        const cached = getCurrentUser();
        if (cached) {
          setUser(cached);
          setFullName(cached.fullName);
          setPhone(cached.phoneE164 ?? "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const updated = await authApi.updateProfile({
        fullName: fullName || undefined,
        phone: phone || undefined,
      });
      setUser(updated);
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      setMessage({ type: "success", text: "Profile updated" });
    } catch (e: any) {
      setMessage({ type: "error", text: e.message ?? "Update failed" });
    } finally {
      setSaving(false);
    }
  }

  async function handleNafathVerify() {
    if (!nationalId) return;
    setNafathLoading(true);
    setMessage(null);
    try {
      const result = await authApi.nafathVerify(nationalId);
      if (result.status === "verified") {
        const updated = await authApi.me();
        setUser(updated);
        const token = localStorage.getItem("auth_token");
        if (token) saveSession(token, updated);
        setMessage({ type: "success", text: "Nafath verification successful" });
      } else {
        setMessage({ type: "error", text: `Verification status: ${result.status}` });
      }
    } catch (e: any) {
      setMessage({ type: "error", text: e.message ?? "Verification failed" });
    } finally {
      setNafathLoading(false);
    }
  }

  if (loading) {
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

  const hasChanges = fullName !== user.fullName || phone !== (user.phoneE164 ?? "");

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-2">
        <div className="w-14 h-14 bg-amber-500 rounded-full flex items-center justify-center">
          <UserCircle className="w-8 h-8 text-neutral-950" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{user.fullName}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge className={`text-xs border ${roleBadgeColor(user.role)}`}>
              {roleLabel(user.role)}
            </Badge>
            {user.nafathVerified && (
              <Badge className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Nafath Verified
              </Badge>
            )}
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
              : "bg-red-500/10 text-red-400 border border-red-500/30"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Trust Score */}
      <Card className="bg-neutral-900 border-neutral-800">
        <CardContent className="p-6">
          <h2 className="text-sm font-medium text-neutral-400 mb-3">Trust Score</h2>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="relative">
                <Progress value={user.trustScore} className="h-3" />
                <div
                  className={`absolute top-0 left-0 h-3 rounded-full transition-all ${trustColor(user.trustScore)}`}
                  style={{ width: `${user.trustScore}%` }}
                />
              </div>
            </div>
            <span className="text-2xl font-bold tabular-nums">{user.trustScore}</span>
          </div>
          <div className="flex items-center justify-between mt-2 text-xs text-neutral-500">
            <span>{trustLabel(user.trustScore)}</span>
            <span>Risk: {user.riskCategory}</span>
          </div>
        </CardContent>
      </Card>

      {/* Verification Status */}
      <Card className="bg-neutral-900 border-neutral-800">
        <CardContent className="p-6">
          <h2 className="text-sm font-medium text-neutral-400 mb-4">Verification Status</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <BadgeCheck
                className={`w-5 h-5 ${user.nafathVerified ? "text-emerald-400" : "text-neutral-600"}`}
              />
              <div>
                <p className="text-sm font-medium">Nafath ID</p>
                <p className="text-xs text-neutral-500">
                  {user.nafathVerified ? "Verified" : "Not verified"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Shield
                className={`w-5 h-5 ${user.kycStatus === "verified" ? "text-emerald-400" : "text-neutral-600"}`}
              />
              <div>
                <p className="text-sm font-medium">KYC</p>
                <p className="text-xs text-neutral-500 capitalize">{user.kycStatus}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone
                className={`w-5 h-5 ${user.phoneE164 ? "text-emerald-400" : "text-neutral-600"}`}
              />
              <div>
                <p className="text-sm font-medium">Phone</p>
                <p className="text-xs text-neutral-500">
                  {user.phoneE164 ? "On file" : "Not provided"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-xs text-neutral-500">{user.email}</p>
              </div>
            </div>
          </div>

          {!user.nafathVerified && (
            <div className="mt-5 pt-5 border-t border-neutral-800">
              <p className="text-sm text-neutral-400 mb-3">
                Verify your identity with Nafath to unlock rentals and legal signing.
              </p>
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <Label className="text-xs text-neutral-500">National ID</Label>
                  <Input
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    placeholder="10-digit National ID"
                    className="bg-neutral-950 border-neutral-800 text-white mt-1"
                  />
                </div>
                <Button
                  onClick={handleNafathVerify}
                  disabled={nafathLoading || !nationalId}
                  className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                >
                  {nafathLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <BadgeCheck className="w-4 h-4 mr-2" />
                  )}
                  Verify with Nafath
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Profile */}
      <Card className="bg-neutral-900 border-neutral-800">
        <CardContent className="p-6">
          <h2 className="text-sm font-medium text-neutral-400 mb-4">Edit Profile</h2>
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-neutral-500">Full Name</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="bg-neutral-950 border-neutral-800 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-neutral-500">Phone (Saudi +9665XXXXXXXX)</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+9665XXXXXXXX"
                className="bg-neutral-950 border-neutral-800 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-neutral-500">Email</Label>
              <Input
                value={user.email}
                disabled
                className="bg-neutral-950 border-neutral-800 text-neutral-500 mt-1"
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={saving || !hasChanges}
              className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
