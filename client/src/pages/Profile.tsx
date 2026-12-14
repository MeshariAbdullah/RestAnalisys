import React, { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { authApi, profileApi, type User } from "@/lib/api";
import { getCurrentUser, setCurrentUser } from "@/lib/auth";
import { UserCircle, Shield, Lock } from "lucide-react";

export default function ProfilePage() {
  const cached = getCurrentUser();
  const [user, setUser] = useState<User | null>(cached);
  const [fullName, setFullName] = useState(cached?.fullName ?? "");
  const [phone, setPhone] = useState(cached?.phoneE164 ?? "");
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    authApi.me().then((u) => {
      setUser(u);
      setFullName(u.fullName);
      setPhone(u.phoneE164 ?? "");
    }).catch(() => {});
  }, []);

  async function handleProfileSave() {
    setSaving(true);
    setProfileMsg("");
    try {
      const updated = await profileApi.update({ fullName, phone: phone || undefined });
      if (updated.fullName && user) {
        const newUser = { ...user, fullName: updated.fullName };
        setUser(newUser);
        setCurrentUser(newUser);
      }
      setProfileMsg("Profile updated.");
    } catch (err: any) {
      setProfileMsg(err.message ?? "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange() {
    setPwSaving(true);
    setPwMsg("");
    try {
      const result = await profileApi.changePassword(currentPassword, newPassword);
      setPwMsg(result.message);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err: any) {
      setPwMsg(err.message ?? "Failed to change password.");
    } finally {
      setPwSaving(false);
    }
  }

  if (!user) return null;

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <UserCircle className="w-8 h-8" />
          <h1 className="text-2xl font-bold">My Profile</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Account Info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-neutral-500">Email</span>
                <p className="font-medium">{user.email}</p>
              </div>
              <div>
                <span className="text-neutral-500">Role</span>
                <p><Badge variant="secondary">{user.role}</Badge></p>
              </div>
              <div>
                <span className="text-neutral-500">KYC Status</span>
                <p><Badge variant={user.kycStatus === "verified" ? "default" : "destructive"}>{user.kycStatus}</Badge></p>
              </div>
              <div>
                <span className="text-neutral-500">Nafath</span>
                <p><Badge variant={user.nafathVerified ? "default" : "secondary"}>{user.nafathVerified ? "Verified" : "Not verified"}</Badge></p>
              </div>
              <div>
                <span className="text-neutral-500">Trust Score</span>
                <p className="font-medium">{user.trustScore}/100</p>
              </div>
              <div>
                <span className="text-neutral-500">Risk Category</span>
                <p><Badge variant="outline">{user.riskCategory}</Badge></p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Edit Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone (Saudi)</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+9665XXXXXXXX"
              />
            </div>
            {profileMsg && (
              <p className="text-sm text-green-600">{profileMsg}</p>
            )}
            <Button onClick={handleProfileSave} disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="currentPw">Current Password</Label>
              <Input
                id="currentPw"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="newPw">New Password</Label>
              <Input
                id="newPw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars"
              />
            </div>
            {pwMsg && (
              <p className={`text-sm ${pwMsg.includes("success") || pwMsg.includes("updated") ? "text-green-600" : "text-red-600"}`}>
                {pwMsg}
              </p>
            )}
            <Button onClick={handlePasswordChange} disabled={pwSaving || !currentPassword || !newPassword}>
              {pwSaving ? "Changing…" : "Change Password"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
