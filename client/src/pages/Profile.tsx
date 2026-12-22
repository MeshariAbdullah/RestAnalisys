import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User as UserIcon,
  Shield,
  Phone,
  Mail,
  Lock,
  BadgeCheck,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { authApi, type User } from "@/lib/api";
import { useToast } from "@/components/ui/toaster";
import { saveSession, getCurrentUser } from "@/lib/auth";

function TrustBadge({ score, category }: { score: number; category: string }) {
  const color =
    category === "low"
      ? "bg-green-100 text-green-700 border-green-200"
      : category === "medium"
      ? "bg-amber-100 text-amber-700 border-amber-200"
      : "bg-red-100 text-red-700 border-red-200";
  return (
    <Badge className={`${color} border`}>
      Trust: {score}/100 ({category} risk)
    </Badge>
  );
}

export default function Profile() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(),
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [nameInit, setNameInit] = useState(false);

  if (user && !nameInit) {
    setFullName(user.fullName);
    setPhone(user.phoneE164 ?? "");
    setNameInit(true);
  }

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const profileMut = useMutation({
    mutationFn: () =>
      authApi.updateProfile({
        fullName: fullName || undefined,
        phoneE164: phone || undefined,
      }),
    onSuccess: (updated) => {
      toast("Profile updated");
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const pwMut = useMutation({
    mutationFn: () => authApi.changePassword(currentPw, newPw),
    onSuccess: () => {
      toast("Password changed");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="h-64 rounded-xl bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Profile</h1>
      <p className="text-neutral-500 mb-8">Manage your account settings.</p>

      {/* Overview card */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 bg-amber-500 rounded-full flex items-center justify-center">
              <UserIcon className="w-7 h-7 text-neutral-950" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold">{user.fullName}</h2>
              <p className="text-sm text-neutral-500">{user.email}</p>
            </div>
            <TrustBadge score={user.trustScore} category={user.riskCategory} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-neutral-400" />
              <span className="capitalize">{user.role.replace("_", " ")}</span>
            </div>
            <div className="flex items-center gap-2">
              {user.nafathVerified ? (
                <BadgeCheck className="w-4 h-4 text-green-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              )}
              <span>Nafath {user.nafathVerified ? "verified" : "pending"}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-neutral-400" />
              <span>KYC: {user.kycStatus}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-neutral-400" />
              <span>{user.phoneE164 ?? "No phone"}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit profile */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h2 className="font-semibold mb-4">Edit Profile</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMut.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone (Saudi mobile)</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+9665XXXXXXXX"
                className="mt-1"
              />
            </div>
            <Button
              type="submit"
              disabled={profileMut.isPending}
              className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
            >
              {profileMut.isPending ? "Saving..." : "Save changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardContent className="p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Lock className="w-4 h-4" /> Change Password
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newPw !== confirmPw) {
                toast("Passwords do not match", "error");
                return;
              }
              if (newPw.length < 8) {
                toast("Password must be at least 8 characters", "error");
                return;
              }
              pwMut.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="currentPw">Current password</Label>
              <Input
                id="currentPw"
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="newPw">New password</Label>
              <Input
                id="newPw"
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="confirmPw">Confirm new password</Label>
              <Input
                id="confirmPw"
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button
              type="submit"
              disabled={pwMut.isPending}
              variant="outline"
            >
              {pwMut.isPending ? "Changing..." : "Change password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
