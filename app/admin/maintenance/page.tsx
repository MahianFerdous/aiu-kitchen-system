"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GenderToggle } from "@/components/admin/gender-toggle";
import { Gender } from "@/types";
import { Wrench, Refrigerator, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Fridge {
  fridge_id: string;
  fridge_number: string;
  fridge_location: string;
  fridge_status: string;
  fridge_capacity: number;
  gender: string;
  usedSlots: number;
  availableSlots: number;
}

export default function AdminMaintenancePage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [fridges, setFridges] = useState<Fridge[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchFridges = useCallback(async () => {
    try {
      const res = await fetch(`/api/fridges?gender=${selectedGender}`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setFridges(data);
      }
    } catch (error) {
      console.error("Error fetching fridges:", error);
      toast.error("Failed to load fridges");
    } finally {
      setLoading(false);
    }
  }, [selectedGender]);

  useEffect(() => {
    const saved = localStorage.getItem("adminGenderPreference") as Gender;
    if (saved) setSelectedGender(saved);
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      setLoading(true);
      fetchFridges();
    }
  }, [status, selectedGender, fetchFridges]);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const maintenanceCount = fridges.filter((f) => f.fridge_status === "MAINTENANCE").length;

  const toggleMaintenance = async (fridge: Fridge) => {
    setUpdating(fridge.fridge_id);
    try {
      const newStatus = fridge.fridge_status === "MAINTENANCE" ? "AVAILABLE" : "MAINTENANCE";

      const res = await fetch(`/api/fridges/${fridge.fridge_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ fridge_status: newStatus }),
      });

      if (res.ok) {
        toast.success(
          `${fridge.fridge_number} ${newStatus === "MAINTENANCE" ? "set to maintenance mode" : "returned to service"}`
        );
        fetchFridges();
      } else {
        toast.error("Failed to update fridge status");
      }
    } catch (error) {
      console.error("Error updating fridge:", error);
      toast.error("Failed to update fridge status");
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Maintenance</h1>
          <p className="text-muted-foreground">
            Manage {selectedGender === "MALE" ? "Male" : "Female"} MPH fridge maintenance
          </p>
        </div>
        <GenderToggle selectedGender={selectedGender} onGenderChange={handleGenderChange} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Refrigerator className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{fridges.length}</p>
                <p className="text-sm text-muted-foreground">Total Fridges</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-green-50 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{fridges.length - maintenanceCount}</p>
                <p className="text-sm text-muted-foreground">In Service</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-amber-50 rounded-lg">
                <Wrench className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{maintenanceCount}</p>
                <p className="text-sm text-muted-foreground">Under Maintenance</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {maintenanceCount > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <p className="text-amber-800">
              <span className="font-medium">{maintenanceCount} fridge(s)</span> currently under maintenance and unavailable for allocation
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Fridge Maintenance Toggle</CardTitle>
          <CardDescription>
            Toggle maintenance mode for individual fridges. Fridges under maintenance are unavailable for new allocations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : fridges.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No fridges found for this MPH.
            </div>
          ) : (
            <div className="space-y-4">
              {fridges.map((fridge) => {
                const inMaintenance = fridge.fridge_status === "MAINTENANCE";
                return (
                  <div
                    key={fridge.fridge_id}
                    className={`flex items-center justify-between p-4 rounded-lg border ${
                      inMaintenance ? "bg-amber-50 border-amber-200" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-lg ${inMaintenance ? "bg-amber-100" : "bg-gray-100"}`}>
                        {inMaintenance ? (
                          <Wrench className="h-5 w-5 text-amber-600" />
                        ) : (
                          <Refrigerator className="h-5 w-5 text-gray-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{fridge.fridge_number}</p>
                        <p className="text-sm text-muted-foreground">{fridge.fridge_location}</p>
                        <p className="text-xs text-muted-foreground">
                          {fridge.usedSlots}/{fridge.fridge_capacity} slots used
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`text-sm font-medium ${inMaintenance ? "text-amber-600" : "text-green-600"}`}>
                        {inMaintenance ? "Under Maintenance" : "In Service"}
                      </span>
                      <Switch
                        checked={inMaintenance}
                        onCheckedChange={() => toggleMaintenance(fridge)}
                        disabled={updating === fridge.fridge_id}
                      />
                      {updating === fridge.fridge_id && (
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
