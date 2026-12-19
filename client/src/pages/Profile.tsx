import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi, type User } from "@/lib/api";
import { getCurrentUser, saveSession } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  ShieldCheck,
  ShieldX,
  User as UserIcon,
  Phone,
  Mail,
  Lock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

function kycBadge(status: string) {
  switch (status) {
    case "verified":
      return <Badge className="bg-green-100 text-green-800">Verified</Badge>;
    case "pending":
      return <Badge className="bg-amber-100 text-amber-800">Pending</Badge>;
    case "rejected":
      return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
    default:
      return <Badge className="bg-neutral-100 text-neutral-800">Unverified</Badge>;
  }
}

function riskBadge(category: string) {
  switch (category) {
    case "low":
      return <Badge className="bg-green-100 text-green-800">Low</Badge>;
    case "medium":
      return <Badge className="bg-amber-100 text-amber-800">Medium</Badge>;
    case "high":
      return <Badge className="bg-orange-100 text-orange-800">High</Badge>;
    case "ultra_high":
      return <Badge className="bg-red-100 text-red-800">Ultra High</Badge>;
    default:
      return <Badge className="bg-neutral-100 text-neutral-800">{category}</Badge>;
  }
}

export default function Profile() {
  const qc = useQueryClient();
  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(),
  });

  const [fullName, setFullName] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  React.useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhoneE164(user.phoneE164 ?? "");
    }
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: (data: { fullName?: string; phoneE164?: string }) =>
      authApi.updateProfile(data),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["me"] });
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      setProfileMsg({ type: "success", text: "Profile updated successfully" });
    },
    onError: (err: Error) => {
      setProfileMsg({ type: "error", text: err.message });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      authApi.changePassword(data),
    onSuccess: () => {
      setPwMsg({ type: "success", text: "Password changed successfully" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (err: Error) => {
      setPwMsg({ type: "error", text: err.message });
    },
  });

  function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const data: { fullName?: string; phoneE164?: string } = {};
    if (fullName !== user?.fullName) data.fullName = fullName;
    if (phoneE164 !== (user?.phoneE164 ?? "")) data.phoneE164 = phoneE164 || undefined;
    if (Object.keys(data).length === 0) {
      setProfileMsg({ type: "error", text: "No changes to save" });
      return;
    }
    profileMutation.mutate(data);
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: "error", text: "Passwords do not match" });
      return;
    }
    if (newPassword.length < 8) {
      setPwMsg({ type: "error", text: "Password must be at least 8 characters" });
      return;
    }
    passwordMutation.mutate({ currentPassword, newPassword });
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-500">Loading profile...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">My Profile</h1>

      {/* Info card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserIcon className="w-5 h-5" />
            Account Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-neutral-500">Email</span>
              <p className="font-medium flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-neutral-400" />
                {user.email}
              </p>
            </div>
            <div>
              <span className="text-neutral-500">Role</span>
              <p className="font-medium capitalize">{user.role.replace("_", " ")}</p>
            </div>
            <div>
              <span className="text-neutral-500">Trust Score</span>
              <p className="font-medium">{user.trustScore}/100</p>
            </div>
            <div>
              <span className="text-neutral-500">Risk Category</span>
              <p>{riskBadge(user.riskCategory)}</p>
            </div>
            <div>
              <span className="text-neutral-500">KYC Status</span>
              <p>{kycBadge(user.kycStatus)}</p>
            </div>
            <div>
              <span className="text-neutral-500">Nafath Verified</span>
              <p>
                {user.nafathVerified ? (
                  <span className="flex items-center gap-1 text-green-700">
                    <ShieldCheck className="w-4 h-4" /> Verified
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-neutral-500">
                    <ShieldX className="w-4 h-4" /> Not verified
                  </span>
                )}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit profile */}
      <Card>
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                minLength={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone (Saudi)</Label>
              <Input
                id="phone"
                value={phoneE164}
                onChange={(e) => setPhoneE164(e.target.value)}
                placeholder="+9665XXXXXXXX"
              />
            </div>
            {profileMsg && (
              <div
                className={`flex items-center gap-2 text-sm ${
                  profileMsg.type === "success" ? "text-green-700" : "text-red-600"
                }`}
              >
                {profileMsg.type === "success" ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                {profileMsg.text}
              </div>
            )}
            <Button type="submit" disabled={profileMutation.isPending}>
              {profileMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Change Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 characters"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            {pwMsg && (
              <div
                className={`flex items-center gap-2 text-sm ${
                  pwMsg.type === "success" ? "text-green-700" : "text-red-600"
                }`}
              >
                {pwMsg.type === "success" ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                {pwMsg.text}
              </div>
            )}
            <Button type="submit" disabled={passwordMutation.isPending}>
              {passwordMutation.isPending ? "Changing..." : "Change Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
