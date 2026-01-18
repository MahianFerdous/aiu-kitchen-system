"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Settings, DollarSign, Clock, Users, Save, RefreshCw, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface SettingsData {
  kitchen_only_fee: string;
  fridge_slot_fee: string;
  semester_fee: string;
  grace_period_days: string;
  renewal_warning_days: string;
  max_slots_per_fridge: string;
  max_fridges_per_student: string;
  max_students_per_cooking_slot: string;
  tng_account_name: string;
}

const DEFAULT_SETTINGS: SettingsData = {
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
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isCleaningExpired, setIsCleaningExpired] = useState(false);
  const [isCleaningLogs, setIsCleaningLogs] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "admin") {
      fetchSettings();
    }
  }, [status, session]);

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/settings", {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setSettings({
          kitchen_only_fee: data.kitchen_only_fee || DEFAULT_SETTINGS.kitchen_only_fee,
          fridge_slot_fee: data.fridge_slot_fee || DEFAULT_SETTINGS.fridge_slot_fee,
          semester_fee: data.semester_fee || DEFAULT_SETTINGS.semester_fee,
          grace_period_days: data.grace_period_days || DEFAULT_SETTINGS.grace_period_days,
          renewal_warning_days: data.renewal_warning_days || DEFAULT_SETTINGS.renewal_warning_days,
          max_slots_per_fridge: data.max_slots_per_fridge || DEFAULT_SETTINGS.max_slots_per_fridge,
          max_fridges_per_student: data.max_fridges_per_student || DEFAULT_SETTINGS.max_fridges_per_student,
          max_students_per_cooking_slot: data.max_students_per_cooking_slot || DEFAULT_SETTINGS.max_students_per_cooking_slot,
          tng_account_name: data.tng_account_name || DEFAULT_SETTINGS.tng_account_name,
        });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
      toast.error("Failed to load settings");
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.user.role !== "admin") {
    redirect("/login");
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        toast.success("Settings saved successfully");
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to save settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    toast.info("Settings reset to defaults (not saved yet)");
  };

  const handleCleanupExpired = async () => {
    if (!confirm("This will permanently delete all expired memberships beyond the grace period. Are you sure?")) {
      return;
    }

    setIsCleaningExpired(true);
    try {
      const response = await fetch("/api/admin/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "clear_expired" }),
      });

      const data = await response.json();
      if (response.ok) {
        toast.success(`Cleanup complete. Deleted ${data.deleted} expired records.`);
      } else {
        toast.error(data.error || "Cleanup failed");
      }
    } catch (error) {
      console.error("Error during cleanup:", error);
      toast.error("Cleanup failed");
    } finally {
      setIsCleaningExpired(false);
    }
  };

  const handleClearOldLogs = async () => {
    if (!confirm("This will permanently delete system logs older than 90 days. Are you sure?")) {
      return;
    }

    setIsCleaningLogs(true);
    try {
      const response = await fetch("/api/admin/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "clear_old_logs" }),
      });

      const data = await response.json();
      if (response.ok) {
        toast.success(`Cleared ${data.deleted} old log entries.`);
      } else {
        toast.error(data.error || "Failed to clear logs");
      }
    } catch (error) {
      console.error("Error clearing logs:", error);
      toast.error("Failed to clear logs");
    } finally {
      setIsCleaningLogs(false);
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
          <Button variant="outline" onClick={handleReset} disabled={isSaving}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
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
              <p className="text-sm text-muted-foreground">Delete all expired memberships beyond grace period</p>
            </div>
            <Button
              variant="outline"
              className="text-red-600 hover:bg-red-50"
              onClick={handleCleanupExpired}
              disabled={isCleaningExpired}
            >
              {isCleaningExpired ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Run Cleanup
            </Button>
          </div>
          <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
            <div>
              <p className="font-medium">Clear Old Logs</p>
              <p className="text-sm text-muted-foreground">Delete system logs older than 90 days</p>
            </div>
            <Button
              variant="outline"
              className="text-red-600 hover:bg-red-50"
              onClick={handleClearOldLogs}
              disabled={isCleaningLogs}
            >
              {isCleaningLogs ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Clear Logs
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
