"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FridgeVisual } from "@/components/student/fridge-visual";
import { StatusBadge } from "@/components/shared/status-badge";
import { Refrigerator, Users, MapPin, Plus, Settings } from "lucide-react";
import Link from "next/link";
import { FridgeSlot } from "@/types";

interface FridgeAllocation {
  member_id: string;
  slots_taken: number;
  is_leader: boolean;
  fridge: {
    fridge_id: string;
    fridge_number: string;
    fridge_location: string;
  };
  group: {
    group_id: string;
    group_number: number;
    group_name: string;
    members: {
      student_id: string;
      student_name: string;
      slots_taken: number;
      is_leader: boolean;
    }[];
  };
}

export default function FridgePage() {
  const { data: session, status } = useSession();
  const [allocation, setAllocation] = useState<FridgeAllocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllocation = async () => {
      try {
        const response = await fetch("/api/fridge/my-allocation", { credentials: "include" });
        if (response.ok) {
          const data = await response.json();
          setAllocation(data);
        }
      } catch (error) {
        console.error("Error fetching allocation:", error);
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchAllocation();
    }
  }, [status]);

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.user.role !== "student") {
    redirect("/login");
  }

  // Generate slots for visual
  const generateSlots = (): FridgeSlot[] => {
    if (!allocation) return [];

    const slots: FridgeSlot[] = [];
    let slotNumber = 1;

    allocation.group.members.forEach((member) => {
      const isMe = member.student_id === session.user.id;
      for (let i = 0; i < member.slots_taken; i++) {
        slots.push({
          slotNumber: slotNumber++,
          status: isMe ? "MINE" : "TAKEN",
          studentName: member.student_name.split(" ")[0],
        });
      }
    });

    // Fill remaining slots as available
    const totalSlots = 4;
    while (slots.length < totalSlots) {
      slots.push({
        slotNumber: slotNumber++,
        status: "AVAILABLE",
      });
    }

    return slots;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fridge Allocation</h1>
          <p className="text-muted-foreground">View and manage your fridge slot</p>
        </div>
        <div className="flex gap-2">
          {allocation ? (
            <Link href="/fridge/manage">
              <Button variant="outline">
                <Settings className="mr-2 h-4 w-4" />
                Manage Slots
              </Button>
            </Link>
          ) : (
            <Link href="/fridge/apply">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Apply for Fridge
              </Button>
            </Link>
          )}
        </div>
      </div>

      {allocation ? (
        <div className="grid gap-6 md:grid-cols-2">
          {/* My Fridge */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Refrigerator className="h-5 w-5" />
                    {allocation.fridge.fridge_number}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-1 mt-1">
                    <MapPin className="h-4 w-4" />
                    {allocation.fridge.fridge_location}
                  </CardDescription>
                </div>
                <StatusBadge type="fridge" status="AVAILABLE" />
              </div>
            </CardHeader>
            <CardContent className="flex justify-center py-6">
              <FridgeVisual
                fridgeNumber={allocation.fridge.fridge_number}
                slots={generateSlots()}
              />
            </CardContent>
          </Card>

          {/* Group Members */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5" />
                {allocation.group.group_name || `Group ${allocation.group.group_number}`}
              </CardTitle>
              <CardDescription>People sharing this fridge</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {allocation.group.members.map((member) => (
                  <div
                    key={member.student_id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="font-semibold text-blue-700">
                          {member.student_name[0]}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">
                          {member.student_name}
                          {member.student_id === session.user.id && " (You)"}
                        </p>
                        {member.is_leader && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                            Group Leader
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {member.slots_taken} slot{member.slots_taken > 1 && "s"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Slots Used</span>
                  <span className="font-medium">
                    {allocation.group.members.reduce((acc, m) => acc + m.slots_taken, 0)} / 4
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Refrigerator className="h-16 w-16 text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Fridge Allocation</h3>
            <p className="text-muted-foreground text-center max-w-md mb-6">
              You haven&apos;t been allocated a fridge slot yet. Apply now to get storage space for your groceries.
            </p>
            <Link href="/fridge/apply">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Apply for Fridge Slot
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Fridge Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Fridge Rules</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• Maximum 4 slots per fridge (1-4 slots per student)</li>
            <li>• You can only have allocation in one fridge</li>
            <li>• Keep your section clean and organized</li>
            <li>• Label all items with your name and date</li>
            <li>• Remove expired items regularly</li>
            <li>• Report any maintenance issues to admin</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
