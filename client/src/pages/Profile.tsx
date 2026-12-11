import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi, type User } from "@/lib/api";
import { saveSession, getCurrentUser } from "@/lib/auth";
// Layout is provided by ProtectedRoute
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  Save,
  Calendar,
} from "lucide-react";

function roleLabel(role: User["role"]): string {
  return {
    renter: "Renter",
    owner: "Asset Owner",
    inspector: "Inspector",
    operations: "Operations",
    admin: "Admin",
    super_admin: "Super Admin",
  }[role];
}

function trustColor(score: number): string {
  if (score >= 80) return "bg-green-500";
  if (score >= 60) return "bg-amber-500";
  if (score >= 25) return "bg-orange-500";
  return "bg-red-500";
}

function riskBadgeVariant(cat: string) {
  if (cat === "low") return "success" as const;
  if (cat === "medium") return "warning" as const;
  return "error" as const;
}

export default function Profile() {
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: authApi.me,
  });

  const [fullName, setFullName] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [nafathMsg, setNafathMsg] = useState("");

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhoneE164(user.phoneE164 ?? "");
    }
  }, [user]);

  const nafathMutation = useMutation({
    mutationFn: () => authApi.nafathVerify(nationalId),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      const token = localStorage.getItem("auth_token");
      if (token && user) {
        saveSession(token, { ...user, nafathVerified: true, kycStatus: "verified" });
      }
      setNafathMsg(`Verification ${result.status}. Transaction: ${result.transactionId}`);
      setTimeout(() => setNafathMsg(""), 5000);
    },
    onError: (err: Error) => {
      setNafathMsg(err.message || "Verification failed.");
      setTimeout(() => setNafathMsg(""), 4000);
    },
  });

  const profileMutation = useMutation({
    mutationFn: () => authApi.updateProfile({ fullName, phoneE164 }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      setProfileMsg("Profile updated successfully.");
      setTimeout(() => setProfileMsg(""), 3000);
    },
    onError: (err: Error) => {
      setProfileMsg(err.message || "Failed to update profile.");
      setTimeout(() => setProfileMsg(""), 4000);
    },
  });

  const passwordMutation = useMutation({
    mutationFn: () =>
      authApi.updateProfile({ currentPassword, newPassword }),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMsg("Password changed successfully.");
      setTimeout(() => setPasswordMsg(""), 3000);
    },
    onError: (err: Error) => {
      setPasswordMsg(err.message || "Failed to change password.");
      setTimeout(() => setPasswordMsg(""), 4000);
    },
  });

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-neutral-200 rounded" />
          <div className="h-64 bg-neutral-200 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 text-center text-neutral-500">Unable to load profile.</div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">My Profile</h1>

        {/* Identity & Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-amber-500" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-neutral-500 mb-1">Email</p>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Mail className="w-4 h-4 text-neutral-400" />
                  {user.email}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-1">Role</p>
                <Badge variant="outline" className="font-medium">
                  {roleLabel(user.role)}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-1">Phone</p>
                <p className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-neutral-400" />
                  {user.phoneE164 || "Not set"}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-1">Member since</p>
                <p className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-neutral-400" />
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-SA", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "N/A"}
                </p>
              </div>
            </div>

            <div className="border-t pt-4">
              <p className="text-xs text-neutral-500 mb-2">Verification Status</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant={user.nafathVerified ? "success" : "secondary"}>
                  {user.nafathVerified ? (
                    <ShieldCheck className="w-3 h-3 mr-1" />
                  ) : (
                    <XCircle className="w-3 h-3 mr-1" />
                  )}
                  Nafath {user.nafathVerified ? "Verified" : "Unverified"}
                </Badge>
                <Badge
                  variant={
                    user.kycStatus === "verified"
                      ? "success"
                      : user.kycStatus === "pending"
                        ? "warning"
                        : "secondary"
                  }
                >
                  KYC: {user.kycStatus}
                </Badge>
                <Badge variant={user.phoneVerified ? "success" : "secondary"}>
                  {user.phoneVerified ? (
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                  ) : (
                    <XCircle className="w-3 h-3 mr-1" />
                  )}
                  Phone
                </Badge>
                <Badge variant={user.emailVerified ? "success" : "secondary"}>
                  {user.emailVerified ? (
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                  ) : (
                    <XCircle className="w-3 h-3 mr-1" />
                  )}
                  Email
                </Badge>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-neutral-500">Trust Score</p>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{user.trustScore}/100</span>
                  <Badge variant={riskBadgeVariant(user.riskCategory)}>
                    {user.riskCategory}
                  </Badge>
                </div>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-neutral-200">
                <div
                  className={`h-full rounded-full transition-all ${trustColor(user.trustScore)}`}
                  style={{ width: `${user.trustScore}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Nafath Verification */}
        {!user.nafathVerified && (
          <Card className="border-amber-200 bg-amber-50/30">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-500" />
                Nafath Identity Verification
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-neutral-600 mb-4">
                Verify your identity through Nafath (Saudi Digital Identity) to unlock rentals and
                legal signing. Enter your Saudi National ID or Iqama number below.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  nafathMutation.mutate();
                }}
                className="flex gap-3 items-end"
              >
                <div className="flex-1 space-y-2">
                  <Label htmlFor="nationalId">National ID / Iqama</Label>
                  <Input
                    id="nationalId"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    placeholder="10 digits starting with 1 or 2"
                    pattern="^[12]\d{9}$"
                    required
                  />
                </div>
                <Button type="submit" disabled={nafathMutation.isPending}>
                  {nafathMutation.isPending ? "Verifying..." : "Verify via Nafath"}
                </Button>
              </form>
              {nafathMsg && (
                <p
                  className={`text-sm mt-3 ${
                    nafathMsg.includes("verified") ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {nafathMsg}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Edit Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Save className="w-5 h-5 text-amber-500" />
              Edit Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                profileMutation.mutate();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    minLength={2}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone (E.164)</Label>
                  <Input
                    id="phone"
                    value={phoneE164}
                    onChange={(e) => setPhoneE164(e.target.value)}
                    placeholder="+9665XXXXXXXX"
                  />
                </div>
              </div>
              {profileMsg && (
                <p
                  className={`text-sm ${
                    profileMsg.includes("success") ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {profileMsg}
                </p>
              )}
              <Button type="submit" disabled={profileMutation.isPending}>
                {profileMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Lock className="w-5 h-5 text-amber-500" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                passwordMutation.mutate();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    minLength={1}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Min 8 characters"
                  />
                </div>
              </div>
              {passwordMsg && (
                <p
                  className={`text-sm ${
                    passwordMsg.includes("success") ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {passwordMsg}
                </p>
              )}
              <Button
                type="submit"
                variant="outline"
                disabled={passwordMutation.isPending}
              >
                {passwordMutation.isPending ? "Changing..." : "Change Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
  );
}
