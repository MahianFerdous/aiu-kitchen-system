"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GenderToggle } from "@/components/admin/gender-toggle";
import { Gender } from "@/types";
import { Wrench, Refrigerator, AlertTriangle, CheckCircle } from "lucide-react";
import { toast } from "sonner";

const initialFridges = [
  { id: "F-M01", number: "F-M01", location: "Male MPH - Row 1", inMaintenance: false, gender: "MALE" },
  { id: "F-M02", number: "F-M02", location: "Male MPH - Row 1", inMaintenance: false, gender: "MALE" },
  { id: "F-M03", number: "F-M03", location: "Male MPH - Row 1", inMaintenance: true, gender: "MALE" },
  { id: "F-M04", number: "F-M04", location: "Male MPH - Row 2", inMaintenance: false, gender: "MALE" },
  { id: "F-M05", number: "F-M05", location: "Male MPH - Row 2", inMaintenance: false, gender: "MALE" },
  { id: "F-F01", number: "F-F01", location: "Female MPH - Row 1", inMaintenance: false, gender: "FEMALE" },
  { id: "F-F02", number: "F-F02", location: "Female MPH - Row 1", inMaintenance: false, gender: "FEMALE" },
  { id: "F-F03", number: "F-F03", location: "Female MPH - Row 1", inMaintenance: true, gender: "FEMALE" },
  { id: "F-F04", number: "F-F04", location: "Female MPH - Row 2", inMaintenance: false, gender: "FEMALE" },
];

export default function AdminMaintenancePage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [fridges, setFridges] = useState(initialFridges);

  useEffect(() => {
    const saved = localStorage.getItem("adminGenderPreference") as Gender;
    if (saved) setSelectedGender(saved);
  }, []);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const filtered = fridges.filter((f) => f.gender === selectedGender);
  const maintenanceCount = filtered.filter((f) => f.inMaintenance).length;

  const toggleMaintenance = (fridgeId: string) => {
    setFridges(fridges.map(f => {
      if (f.id === fridgeId) {
        const newStatus = !f.inMaintenance;
        toast.success(`${f.number} ${newStatus ? "set to maintenance mode" : "returned to service"}`);
        return { ...f, inMaintenance: newStatus };
      }
      return f;
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Maintenance</h1>
          <p className="text-muted-foreground">Manage {selectedGender === "MALE" ? "Male" : "Female"} MPH fridge maintenance</p>
        </div>
        <GenderToggle selectedGender={selectedGender} onGenderChange={handleGenderChange} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-blue-50 rounded-lg"><Refrigerator className="h-5 w-5 text-blue-600" /></div><div><p className="text-2xl font-bold">{filtered.length}</p><p className="text-sm text-muted-foreground">Total Fridges</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-green-50 rounded-lg"><CheckCircle className="h-5 w-5 text-green-600" /></div><div><p className="text-2xl font-bold">{filtered.length - maintenanceCount}</p><p className="text-sm text-muted-foreground">In Service</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-amber-50 rounded-lg"><Wrench className="h-5 w-5 text-amber-600" /></div><div><p className="text-2xl font-bold">{maintenanceCount}</p><p className="text-sm text-muted-foreground">Under Maintenance</p></div></div></CardContent></Card>
      </div>

      {maintenanceCount > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <p className="text-amber-800"><span className="font-medium">{maintenanceCount} fridge(s)</span> currently under maintenance and unavailable for allocation</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Fridge Maintenance Toggle</CardTitle>
          <CardDescription>Toggle maintenance mode for individual fridges. Fridges under maintenance are unavailable for new allocations.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filtered.map((fridge) => (
              <div key={fridge.id} className={`flex items-center justify-between p-4 rounded-lg border ${fridge.inMaintenance ? "bg-amber-50 border-amber-200" : "bg-white"}`}>
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${fridge.inMaintenance ? "bg-amber-100" : "bg-gray-100"}`}>
                    {fridge.inMaintenance ? <Wrench className="h-5 w-5 text-amber-600" /> : <Refrigerator className="h-5 w-5 text-gray-600" />}
                  </div>
                  <div>
                    <p className="font-medium">{fridge.number}</p>
                    <p className="text-sm text-muted-foreground">{fridge.location}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-sm font-medium ${fridge.inMaintenance ? "text-amber-600" : "text-green-600"}`}>
                    {fridge.inMaintenance ? "Under Maintenance" : "In Service"}
                  </span>
                  <Switch checked={fridge.inMaintenance} onCheckedChange={() => toggleMaintenance(fridge.id)} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
