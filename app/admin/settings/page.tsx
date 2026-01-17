"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Settings, DollarSign, Clock, Users, Save, RefreshCw, Loader2 } from "lucide-react";
import { toast } from "sonner";

const defaultSettings = {
  kitchen_only_fee: "10.00",
  fridge_slot_fee: "10.00",
  semester_fee: "100.00",
  grace_period_days: "5",
  renewal_warning_days: "7",
  max_slots_per_fridge: "4",
  max_fridges_per_student: "1",
  max_students_per_cooking_slot: "20",
  tng_account_name: "STUDENT AFFAIRS AIU",
};

export default function AdminSettingsPage() {
  const { data: session, status } = useSession();
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cleaningUp, setCleaningUp] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setSettings({ ...defaultSettings, ...data });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      fetchSettings();
    }
  }, [status, fetchSettings]);

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        toast.success("Settings saved successfully");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(defaultSettings);
    toast.info("Settings reset to defaults (not saved yet)");
  };

  const handleCleanup = async () => {
    if (!confirm("Are you sure you want to expire all memberships beyond the grace period?")) return;

    setCleaningUp(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "cleanup_expired" }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(data.message);
      } else {
        toast.error("Failed to run cleanup");
      }
    } catch (error) {
      console.error("Error running cleanup:", error);
      toast.error("Failed to run cleanup");
    } finally {
      setCleaningUp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-muted-foreground">Configure system settings</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pricing Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              <CardTitle>Pricing Configuration</CardTitle>
            </div>
            <CardDescription>Set membership and fridge fees</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="kitchenFee">Kitchen Only Fee (RM)</Label>
              <Input
                id="kitchenFee"
                type="number"
                step="0.01"
                value={settings.kitchen_only_fee}
                onChange={(e) => setSettings({ ...settings, kitchen_only_fee: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Monthly fee for kitchen access only</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fridgeFee">Fridge Slot Fee (RM per slot)</Label>
              <Input
                id="fridgeFee"
                type="number"
                step="0.01"
                value={settings.fridge_slot_fee}
                onChange={(e) => setSettings({ ...settings, fridge_slot_fee: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Additional fee per fridge slot</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="semesterFee">Semester Package Fee (RM)</Label>
              <Input
                id="semesterFee"
                type="number"
                step="0.01"
                value={settings.semester_fee}
                onChange={(e) => setSettings({ ...settings, semester_fee: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">4-month semester package</p>
            </div>
          </CardContent>
        </Card>

        {/* Timing Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <CardTitle>Timing Configuration</CardTitle>
            </div>
            <CardDescription>Set grace periods and warnings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="gracePeriod">Grace Period (days)</Label>
              <Input
                id="gracePeriod"
                type="number"
                value={settings.grace_period_days}
                onChange={(e) => setSettings({ ...settings, grace_period_days: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Days after expiry before auto-deletion</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="renewalWarning">Renewal Warning (days)</Label>
              <Input
                id="renewalWarning"
                type="number"
                value={settings.renewal_warning_days}
                onChange={(e) => setSettings({ ...settings, renewal_warning_days: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Days before expiry to show warning</p>
            </div>
          </CardContent>
        </Card>

        {/* Capacity Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-600" />
              <CardTitle>Capacity Configuration</CardTitle>
            </div>
            <CardDescription>Set capacity limits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="maxSlots">Max Slots Per Fridge</Label>
              <Input
                id="maxSlots"
                type="number"
                value={settings.max_slots_per_fridge}
                onChange={(e) => setSettings({ ...settings, max_slots_per_fridge: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxFridges">Max Fridges Per Student</Label>
              <Input
                id="maxFridges"
                type="number"
                value={settings.max_fridges_per_student}
                onChange={(e) => setSettings({ ...settings, max_fridges_per_student: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxCooking">Max Students Per Cooking Slot</Label>
              <Input
                id="maxCooking"
                type="number"
                value={settings.max_students_per_cooking_slot}
                onChange={(e) => setSettings({ ...settings, max_students_per_cooking_slot: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Payment Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-amber-600" />
              <CardTitle>Payment Configuration</CardTitle>
            </div>
            <CardDescription>Configure payment details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tngName">TNG Account Name</Label>
              <Input
                id="tngName"
                value={settings.tng_account_name}
                onChange={(e) => setSettings({ ...settings, tng_account_name: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Display name shown to students for TNG payment</p>
            </div>
            <Separator />
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <span className="font-medium">Note:</span> QR code image must be manually updated in the public/images folder.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-red-600">Danger Zone</CardTitle>
          <CardDescription>Irreversible actions - use with caution</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
            <div>
              <p className="font-medium">Clear Expired Records</p>
              <p className="text-sm text-muted-foreground">Mark all memberships beyond grace period as expired</p>
            </div>
            <Button
              variant="outline"
              className="text-red-600 hover:bg-red-50"
              onClick={handleCleanup}
              disabled={cleaningUp}
            >
              {cleaningUp && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Run Cleanup
            </Button>
          </div>
          <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
            <div>
              <p className="font-medium">Reset Demo Data</p>
              <p className="text-sm text-muted-foreground">Reset database to initial demo state</p>
            </div>
            <Button variant="outline" className="text-red-600 hover:bg-red-50" disabled>
              Reset Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
