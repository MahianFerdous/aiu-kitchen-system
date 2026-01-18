"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Refrigerator, Users, MapPin, ArrowRight, Loader2, AlertCircle, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Fridge {
  fridge_id: string;
  fridge_number: string;
  fridge_location: string;
  fridge_capacity: number;
  fridge_status: string;
  availableSlots: number;
  groups: {
    group_id: string;
    group_number: number;
    group_name: string;
    group_max_member: number;
    currentMembers: number;
  }[];
}

export default function FridgeApplyPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [fridges, setFridges] = useState<Fridge[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasExistingAllocation, setHasExistingAllocation] = useState(false);
  const [hasActiveMembership, setHasActiveMembership] = useState(false);

  const [selectedFridge, setSelectedFridge] = useState<string>("");
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [slotsRequested, setSlotsRequested] = useState<string>("1");

  useEffect(() => {
    const fetchData = async () => {
      if (!session?.user) return;

      console.log("[FRIDGE APPLY PAGE] Fetching data for gender:", session.user.gender);

      try {
        // Check if user has active membership first
        const membershipResponse = await fetch("/api/memberships/my");
        if (membershipResponse.ok) {
          const memberships = await membershipResponse.json();
          // memberships is an array, find an active one
          const activeMembership = Array.isArray(memberships)
            ? memberships.find((m: { membership_status: string }) => m.membership_status === "ACTIVE")
            : (memberships?.membership_status === "ACTIVE" ? memberships : null);
          console.log("[FRIDGE APPLY PAGE] Memberships:", memberships);
          console.log("[FRIDGE APPLY PAGE] Active membership:", activeMembership);
          if (activeMembership) {
            setHasActiveMembership(true);
          }
        }

        // Fetch available fridges
        const response = await fetch(`/api/fridges?gender=${session.user.gender}&available=true`);
        console.log("[FRIDGE APPLY PAGE] Response status:", response.status);
        if (response.ok) {
          const data = await response.json();
          console.log("[FRIDGE APPLY PAGE] Fetched fridges:", data.length);
          console.log("[FRIDGE APPLY PAGE] Fridges data:", data);
          setFridges(data);
        }

        // Check if user already has allocation
        const allocationResponse = await fetch("/api/fridge/my-allocation");
        if (allocationResponse.ok) {
          const allocation = await allocationResponse.json();
          console.log("[FRIDGE APPLY PAGE] Existing allocation:", allocation);
          if (allocation && allocation.group_id) {
            setHasExistingAllocation(true);
          }
        }
      } catch (error) {
        console.error("[FRIDGE APPLY PAGE] Error:", error);
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchData();
    }
  }, [session, status]);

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

  if (!hasActiveMembership) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Active Membership Required</h3>
            <p className="text-muted-foreground text-center mb-6">
              You need an active kitchen membership before you can apply for a fridge slot.
              Please complete your membership application first.
            </p>
            <Button onClick={() => router.push("/membership")}>
              Apply for Membership
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (hasExistingAllocation) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Check className="h-12 w-12 text-green-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">You Already Have a Fridge Allocation</h3>
            <p className="text-muted-foreground text-center mb-6">
              You can only have one fridge allocation at a time.
            </p>
            <Button onClick={() => router.push("/fridge")}>
              View My Fridge
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedFridgeData = fridges.find((f) => f.fridge_id === selectedFridge);
  const selectedGroupData = selectedFridgeData?.groups?.find((g) => g.group_id === selectedGroup);
  const maxSlots = selectedGroupData ? selectedGroupData.group_max_member - selectedGroupData.currentMembers : 4;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("========================================");
    console.log("[FRIDGE APPLY PAGE] Form submitted");
    console.log("[FRIDGE APPLY PAGE] Selected fridge:", selectedFridge);
    console.log("[FRIDGE APPLY PAGE] Selected group:", selectedGroup);
    console.log("[FRIDGE APPLY PAGE] Slots requested:", slotsRequested);

    if (!selectedFridge) {
      toast.error("Please select a fridge");
      return;
    }

    if (!selectedGroup) {
      toast.error("Please select a group");
      return;
    }

    try {
      setIsSubmitting(true);
      console.log("[FRIDGE APPLY PAGE] Calling /api/fridge/apply...");

      const response = await fetch("/api/fridge/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          group_id: selectedGroup,
          slots_requested: parseInt(slotsRequested),
        }),
      });

      console.log("[FRIDGE APPLY PAGE] Response status:", response.status);

      if (!response.ok) {
        const error = await response.json();
        console.log("[FRIDGE APPLY PAGE] ERROR:", error);
        throw new Error(error.message || error.error || "Failed to apply for fridge");
      }

      const result = await response.json();
      console.log("[FRIDGE APPLY PAGE] SUCCESS:", result);
      console.log("========================================");

      toast.success("Fridge request created! Redirecting to payment...");

      // Redirect to payment page
      if (result.redirect_to) {
        router.push(result.redirect_to);
      } else {
        router.push(`/payments/new?membership=${result.membership_id}`);
      }
    } catch (error) {
      console.error("[FRIDGE APPLY PAGE] EXCEPTION:", error);
      toast.error(error instanceof Error ? error.message : "Failed to apply");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Apply for Fridge Slot</h1>
        <p className="text-muted-foreground">Select a fridge and group to join</p>
      </div>

      {fridges.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Fridges Available</h3>
            <p className="text-muted-foreground text-center">
              There are currently no fridge slots available. Please check back later.
            </p>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Select Fridge */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Step 1: Select a Fridge</CardTitle>
              <CardDescription>Choose from available fridges in your MPH</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={selectedFridge}
                onValueChange={(value) => {
                  setSelectedFridge(value);
                  setSelectedGroup("");
                }}
                className="space-y-3"
              >
                {fridges.map((fridge) => (
                  <Label
                    key={fridge.fridge_id}
                    htmlFor={fridge.fridge_id}
                    className={cn(
                      "flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-all",
                      selectedFridge === fridge.fridge_id
                        ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200"
                        : "hover:border-gray-300"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <RadioGroupItem value={fridge.fridge_id} id={fridge.fridge_id} />
                      <div className="p-2 bg-gray-100 rounded-lg">
                        <Refrigerator className="h-5 w-5 text-gray-600" />
                      </div>
                      <div>
                        <p className="font-semibold">{fridge.fridge_number}</p>
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {fridge.fridge_location}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">
                        {fridge.availableSlots} slots free
                      </p>
                      <p className="text-xs text-muted-foreground">
                        of {fridge.fridge_capacity} total
                      </p>
                    </div>
                  </Label>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Step 2: Select Group */}
          {selectedFridge && selectedFridgeData && selectedFridgeData.groups && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Step 2: Select a Group</CardTitle>
                <CardDescription>Join an existing group or start a new one</CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={selectedGroup}
                  onValueChange={setSelectedGroup}
                  className="space-y-3"
                >
                  {selectedFridgeData.groups.map((group) => (
                    <Label
                      key={group.group_id}
                      htmlFor={group.group_id}
                      className={cn(
                        "flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-all",
                        selectedGroup === group.group_id
                          ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200"
                          : "hover:border-gray-300",
                        group.currentMembers >= group.group_max_member && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <RadioGroupItem
                          value={group.group_id}
                          id={group.group_id}
                          disabled={group.currentMembers >= group.group_max_member}
                        />
                        <div className="p-2 bg-gray-100 rounded-lg">
                          <Users className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <p className="font-semibold">{group.group_name || `Group ${group.group_number}`}</p>
                          <p className="text-sm text-muted-foreground">
                            {group.currentMembers} / {group.group_max_member} members
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {group.currentMembers >= group.group_max_member ? (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Full</span>
                        ) : (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                            {group.group_max_member - group.currentMembers} spots left
                          </span>
                        )}
                      </div>
                    </Label>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Select Slots */}
          {selectedGroup && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Step 3: Number of Slots</CardTitle>
                <CardDescription>How many fridge slots do you need?</CardDescription>
              </CardHeader>
              <CardContent>
                <Select value={slotsRequested} onValueChange={setSlotsRequested}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select slots" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].filter((n) => n <= maxSlots).map((num) => (
                      <SelectItem key={num} value={num.toString()}>
                        {num} slot{num > 1 && "s"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          )}

          {/* Submit */}
          {selectedGroup && (
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Apply for Fridge Slot
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </form>
      )}

      {/* Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Fridge Rules</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• You can only have allocation in one fridge at a time</li>
            <li>• Maximum 4 slots per person</li>
            <li>• Keep your section clean and organized</li>
            <li>• Label all items with your name and date</li>
            <li>• Active membership is required for fridge allocation</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
