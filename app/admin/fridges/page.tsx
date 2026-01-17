"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GenderToggle } from "@/components/admin/gender-toggle";
import { Gender } from "@/types";
import { Refrigerator, Wrench, CheckCircle, Users, RefreshCw, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";

interface FridgeMember {
  fridge_member_id: string;
  slots_taken: number;
  student: {
    student_id: string;
    student_name: string;
  };
}

interface FridgeGroup {
  fridge_group_id: string;
  fridgeMembers: FridgeMember[];
}

interface Fridge {
  fridge_id: string;
  fridge_number: string;
  fridge_location: string;
  fridge_capacity: number;
  fridge_status: string;
  gender: string;
  usedSlots: number;
  availableSlots: number;
  fridgeGroups: FridgeGroup[];
}

export default function AdminFridgesPage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [fridges, setFridges] = useState<Fridge[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFridge, setSelectedFridge] = useState<Fridge | null>(null);

  const fetchFridges = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/fridges?gender=${selectedGender}`);
      if (response.ok) {
        const data = await response.json();
        setFridges(data);
      } else {
        toast.error("Failed to fetch fridges");
      }
    } catch (error) {
      console.error("Error fetching fridges:", error);
      toast.error("Failed to fetch fridges");
    } finally {
      setLoading(false);
    }
  }, [selectedGender]);

  useEffect(() => {
    const saved = localStorage.getItem("adminGenderPreference") as Gender;
    if (saved) setSelectedGender(saved);
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "admin") {
      fetchFridges();
    }
  }, [status, session, selectedGender, fetchFridges]);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const getFridgeStatus = (fridge: Fridge) => {
    if (fridge.fridge_status === "MAINTENANCE") return "MAINTENANCE";
    if (fridge.usedSlots >= fridge.fridge_capacity) return "FULL";
    return "AVAILABLE";
  };

  const stats = {
    total: fridges.length,
    available: fridges.filter((f) => getFridgeStatus(f) === "AVAILABLE").length,
    full: fridges.filter((f) => getFridgeStatus(f) === "FULL").length,
    maintenance: fridges.filter((f) => f.fridge_status === "MAINTENANCE").length,
    totalSlots: fridges.reduce((sum, f) => sum + f.fridge_capacity, 0),
    occupiedSlots: fridges.reduce((sum, f) => sum + f.usedSlots, 0),
  };

  const getStatusColor = (s: string) => {
    switch (s) {
      case "AVAILABLE": return "bg-green-100 text-green-800 border-green-200";
      case "FULL": return "bg-red-100 text-red-800 border-red-200";
      case "MAINTENANCE": return "bg-gray-100 text-gray-800 border-gray-200";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getAllMembers = (fridge: Fridge) => {
    const members: FridgeMember[] = [];
    fridge.fridgeGroups.forEach((group) => {
      group.fridgeMembers.forEach((member) => {
        members.push(member);
      });
    });
    return members;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fridges</h1>
          <p className="text-muted-foreground">Manage {selectedGender === "MALE" ? "Male" : "Female"} MPH fridges</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchFridges} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <GenderToggle selectedGender={selectedGender} onGenderChange={handleGenderChange} />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-blue-50 rounded-lg"><Refrigerator className="h-5 w-5 text-blue-600" /></div><div><p className="text-2xl font-bold">{stats.total}</p><p className="text-sm text-muted-foreground">Total Fridges</p></div></div></CardContent></Card>
            <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-green-50 rounded-lg"><CheckCircle className="h-5 w-5 text-green-600" /></div><div><p className="text-2xl font-bold">{stats.available}</p><p className="text-sm text-muted-foreground">Available</p></div></div></CardContent></Card>
            <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-red-50 rounded-lg"><Users className="h-5 w-5 text-red-600" /></div><div><p className="text-2xl font-bold">{stats.full}</p><p className="text-sm text-muted-foreground">Full</p></div></div></CardContent></Card>
            <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-gray-100 rounded-lg"><Wrench className="h-5 w-5 text-gray-600" /></div><div><p className="text-2xl font-bold">{stats.maintenance}</p><p className="text-sm text-muted-foreground">Maintenance</p></div></div></CardContent></Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Fridge Capacity</CardTitle>
              <CardDescription>{stats.occupiedSlots} / {stats.totalSlots} slots occupied ({stats.totalSlots > 0 ? Math.round((stats.occupiedSlots / stats.totalSlots) * 100) : 0}%)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div className="bg-blue-600 h-4 rounded-full transition-all" style={{ width: `${stats.totalSlots > 0 ? (stats.occupiedSlots / stats.totalSlots) * 100 : 0}%` }} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Fridge Overview</CardTitle><CardDescription>Visual overview of all fridges ({fridges.length > 0 ? fridges[0].fridge_capacity : 4} slots each)</CardDescription></CardHeader>
            <CardContent>
              {fridges.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No fridges found</div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {fridges.map((fridge) => {
                    const fridgeStatus = getFridgeStatus(fridge);
                    return (
                      <div key={fridge.fridge_id} className={`p-4 rounded-lg border-2 ${getStatusColor(fridgeStatus)}`}>
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-bold text-lg">{fridge.fridge_number}</span>
                          <span className="text-xs px-2 py-1 rounded-full bg-white/50">{fridgeStatus}</span>
                        </div>
                        <p className="text-xs mb-3 opacity-75">{fridge.fridge_location}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {Array.from({ length: fridge.fridge_capacity }, (_, i) => i + 1).map((slot) => (
                            <div
                              key={slot}
                              className={`h-8 rounded flex items-center justify-center text-xs font-medium text-white ${
                                fridge.fridge_status === "MAINTENANCE"
                                  ? "bg-gray-400"
                                  : slot <= fridge.usedSlots
                                  ? "bg-red-500"
                                  : "bg-green-500"
                              }`}
                            >
                              S{slot}
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-xs">{fridge.usedSlots}/{fridge.fridge_capacity} slots used</p>
                          <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => setSelectedFridge(fridge)}>
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Fridge Details Dialog */}
      <Dialog open={!!selectedFridge} onOpenChange={() => setSelectedFridge(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Fridge Details - {selectedFridge?.fridge_number}</DialogTitle>
            <DialogDescription>{selectedFridge?.fridge_location}</DialogDescription>
          </DialogHeader>
          {selectedFridge && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-muted-foreground">Capacity</p><p className="font-medium">{selectedFridge.fridge_capacity} slots</p></div>
                <div><p className="text-muted-foreground">Used</p><p className="font-medium">{selectedFridge.usedSlots} slots</p></div>
                <div><p className="text-muted-foreground">Available</p><p className="font-medium">{selectedFridge.availableSlots} slots</p></div>
                <div><p className="text-muted-foreground">Status</p><p className="font-medium">{getFridgeStatus(selectedFridge)}</p></div>
              </div>

              {getAllMembers(selectedFridge).length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">Current Members</p>
                  <div className="space-y-2">
                    {getAllMembers(selectedFridge).map((member) => (
                      <div key={member.fridge_member_id} className="p-2 bg-gray-50 rounded-lg flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium">{member.student.student_name}</p>
                          <p className="text-xs text-muted-foreground">{member.student.student_id}</p>
                        </div>
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                          {member.slots_taken} slot{member.slots_taken > 1 ? "s" : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {getAllMembers(selectedFridge).length === 0 && (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  No members assigned to this fridge
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
