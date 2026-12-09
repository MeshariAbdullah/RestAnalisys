import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authApi, type User } from "@/lib/api";
import { saveSession, getCurrentUser } from "@/lib/auth";
import {
  Shield,
  Phone,
  CheckCircle,
  XCircle,
  Lock,
  User as UserIcon,
} from "lucide-react";

type ProfileData = User & {
  createdAt: string;
  lastLoginAt?: string;
  nationalAddressJson?: Record<string, string>;
  phoneVerified?: boolean;
  emailVerified?: boolean;
};

function riskColor(cat: string) {
  switch (cat) {
    case "low":
      return "bg-green-100 text-green-800 border-green-200";
    case "medium":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "high":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "ultra_high":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-neutral-100 text-neutral-700";
  }
}

function trustScoreColor(score: number) {
  if (score >= 70) return "bg-green-500";
  if (score >= 50) return "bg-yellow-500";
  if (score >= 25) return "bg-orange-500";
  return "bg-red-500";
}

function VerificationBadge({ verified, label }: { verified: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {verified ? (
        <CheckCircle className="w-4 h-4 text-green-600" />
      ) : (
        <XCircle className="w-4 h-4 text-neutral-400" />
      )}
      <span className={verified ? "text-green-700" : "text-neutral-500"}>{label}</span>
    </div>
  );
}

export default function Profile() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    authApi.profile().then((p) => {
      setProfile(p);
      setFullName(p.fullName);
      setPhone(p.phoneE164 ?? "");
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg("");
    setProfileError("");
    try {
      const data: Record<string, string> = {};
      if (fullName !== profile?.fullName) data.fullName = fullName;
      if (phone !== (profile?.phoneE164 ?? "")) data.phoneE164 = phone;
      if (Object.keys(data).length === 0) {
        setProfileMsg("No changes to save");
        setProfileSaving(false);
        return;
      }
      const updated = await authApi.updateProfile(data);
      setProfile((prev) => prev ? { ...prev, ...updated } : prev);
      const currentUser = getCurrentUser();
      if (currentUser) {
        saveSession(localStorage.getItem("auth_token")!, { ...currentUser, ...updated });
      }
      setProfileMsg("Profile updated successfully");
    } catch (err) {
      setProfileError((err as Error).message ?? "Failed to update profile");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg("");
    setPwError("");
    if (newPassword !== confirmPassword) {
      setPwError("Passwords do not match");
      return;
    }
    setPwSaving(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      setPwMsg(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError((err as Error).message ?? "Failed to change password");
    } finally {
      setPwSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-neutral-500">
        Loading profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-full text-red-500">
        Failed to load profile
      </div>
    );
  }

  const roleLabel: Record<string, string> = {
    renter: "Renter",
    owner: "Asset Owner",
    inspector: "Inspector",
    operations: "Operations",
    admin: "Admin",
    super_admin: "Super Admin",
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center">
          <UserIcon className="w-6 h-6 text-neutral-950" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{profile.fullName}</h1>
          <p className="text-sm text-neutral-500">{profile.email}</p>
        </div>
      </div>

      {/* Account Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Account Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-neutral-500 uppercase tracking-wide">Role</p>
              <Badge variant="outline" className="mt-1">
                {roleLabel[profile.role] ?? profile.role}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-neutral-500 uppercase tracking-wide">KYC Status</p>
              <Badge
                variant="outline"
                className={`mt-1 ${
                  profile.kycStatus === "verified"
                    ? "border-green-300 text-green-700"
                    : profile.kycStatus === "rejected"
                    ? "border-red-300 text-red-700"
                    : "border-neutral-300 text-neutral-600"
                }`}
              >
                {profile.kycStatus}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-neutral-500 uppercase tracking-wide">Member Since</p>
              <p className="text-sm mt-1">
                {new Date(profile.createdAt).toLocaleDateString("en-SA", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            {profile.lastLoginAt && (
              <div>
                <p className="text-xs text-neutral-500 uppercase tracking-wide">Last Login</p>
                <p className="text-sm mt-1">
                  {new Date(profile.lastLoginAt).toLocaleString("en-SA")}
                </p>
              </div>
            )}
          </div>

          <div className="border-t pt-4 space-y-2">
            <p className="text-xs text-neutral-500 uppercase tracking-wide">Verification Status</p>
            <div className="flex flex-wrap gap-4">
              <VerificationBadge verified={profile.nafathVerified} label="Nafath ID" />
              <VerificationBadge verified={profile.phoneVerified ?? false} label="Phone" />
              <VerificationBadge verified={profile.emailVerified ?? false} label="Email" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trust Score */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Trust Score
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-1">
                <span>Score</span>
                <span className="font-semibold">{profile.trustScore}/100</span>
              </div>
              <div className="w-full bg-neutral-200 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all ${trustScoreColor(profile.trustScore)}`}
                  style={{ width: `${profile.trustScore}%` }}
                />
              </div>
            </div>
            <Badge variant="outline" className={riskColor(profile.riskCategory)}>
              {profile.riskCategory.replace("_", " ")}
            </Badge>
          </div>
          <p className="text-xs text-neutral-500">
            {profile.trustScore >= 70
              ? "Trusted user — 100% legal commitment on rentals"
              : "New or building trust — 150% legal commitment on rentals. Complete more rentals and verify your identity to improve your score."}
          </p>
        </CardContent>
      </Card>

      {/* Edit Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <UserIcon className="w-5 h-5" />
            Edit Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1"
                required
                minLength={2}
              />
            </div>
            <div>
              <Label className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" /> Phone (Saudi)
              </Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+9665XXXXXXXX"
                className="mt-1"
              />
            </div>

            {profileMsg && (
              <p className="text-green-600 text-sm bg-green-50 border border-green-200 rounded-md p-2">
                {profileMsg}
              </p>
            )}
            {profileError && (
              <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-md p-2">
                {profileError}
              </p>
            )}

            <Button type="submit" disabled={profileSaving}>
              {profileSaving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Change Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <Label>Current Password</Label>
              <Input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label>New Password</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1"
                required
                minLength={8}
              />
            </div>
            <div>
              <Label>Confirm New Password</Label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1"
                required
                minLength={8}
              />
            </div>

            {pwMsg && (
              <p className="text-green-600 text-sm bg-green-50 border border-green-200 rounded-md p-2">
                {pwMsg}
              </p>
            )}
            {pwError && (
              <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-md p-2">
                {pwError}
              </p>
            )}

            <Button type="submit" disabled={pwSaving} variant="outline">
              {pwSaving ? "Changing..." : "Change Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
