"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Refrigerator, Users, MapPin, ArrowRight, ArrowLeft, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { FRIDGE_PRICING } from "@/lib/constants/pricing";

interface Fridge {
  fridge_id: string;
  fridge_number: string;
  fridge_location: string;
  fridge_capacity: number;
  fridge_status: string;
  availableSlots: number;
  groups: {
    group_id: string;
    group_number: string;
    group_name: string;
    group_max_member: number;
    currentMembers: number;
  }[];
}

export default function SelectFridgePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [fridges, setFridges] = useState<Fridge[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedFridge, setSelectedFridge] = useState<string>("");
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [slotsRequested, setSlotsRequested] = useState<string>("1");

  useEffect(() => {
    const fetchFridges = async () => {
      if (!session?.user) return;

      console.log("[SELECT FRIDGE] Fetching fridges for gender:", session.user.gender);

      try {
        const response = await fetch(`/api/fridges?gender=${session.user.gender}&available=true`);
        if (response.ok) {
          const data = await response.json();
          console.log("[SELECT FRIDGE] Fetched fridges:", data.length);
          setFridges(data);
        }
      } catch (error) {
        console.error("[SELECT FRIDGE] Error:", error);
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchFridges();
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

  const selectedFridgeData = fridges.find((f) => f.fridge_id === selectedFridge);
  const selectedGroupData = selectedFridgeData?.groups?.find((g) => g.group_id === selectedGroup);
  const maxSlots = selectedGroupData ? Math.min(selectedGroupData.group_max_member - selectedGroupData.currentMembers, FRIDGE_PRICING.MAX_SLOTS) : FRIDGE_PRICING.MAX_SLOTS;
  const totalFridgeCost = parseInt(slotsRequested) * FRIDGE_PRICING.PER_SLOT;

  const handleConfirm = () => {
    if (!selectedFridge || !selectedGroup) {
      toast.error("Please select a fridge and group");
      return;
    }

    // Navigate back to membership page with fridge selection
    const params = new URLSearchParams({
      fridge_id: selectedFridge,
      group_id: selectedGroup,
      fridge_number: selectedFridgeData?.fridge_number || "",
      fridge_location: selectedFridgeData?.fridge_location || "",
      slots: slotsRequested,
    });

    console.log("[SELECT FRIDGE] Redirecting with params:", params.toString());
    router.push(`/membership/renew?${params.toString()}`);
  };

  const handleSkip = () => {
    router.push("/membership/renew");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Select Fridge Storage</h1>
        <p className="text-muted-foreground">Add fridge slots to your membership application</p>
      </div>

      {/* Cost Summary */}
      {selectedFridge && selectedGroup && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Check className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium text-blue-800">
                    {slotsRequested} slot{parseInt(slotsRequested) !== 1 && "s"} selected
                  </p>
                  <p className="text-sm text-blue-600">
                    {selectedFridgeData?.fridge_number} - {selectedFridgeData?.fridge_location}
                  </p>
                </div>
              </div>
              <p className="text-xl font-bold text-blue-700">+RM {totalFridgeCost.toFixed(2)}/month</p>
            </div>
          </CardContent>
        </Card>
      )}

      {fridges.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Refrigerator className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Fridges Available</h3>
            <p className="text-muted-foreground text-center mb-6">
              There are currently no fridge slots available. You can still apply for membership without a fridge.
            </p>
            <Button onClick={handleSkip}>
              Continue Without Fridge
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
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
                <CardDescription>How many fridge slots do you need? (RM {FRIDGE_PRICING.PER_SLOT.toFixed(2)} per slot/month)</CardDescription>
              </CardHeader>
              <CardContent>
                <Select value={slotsRequested} onValueChange={setSlotsRequested}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select slots" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].filter((n) => n <= maxSlots).map((num) => (
                      <SelectItem key={num} value={num.toString()}>
                        {num} slot{num > 1 && "s"} - RM {(num * FRIDGE_PRICING.PER_SLOT).toFixed(2)}/month
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <Button variant="outline" onClick={handleSkip} className="flex-1">
              Skip - No Fridge
            </Button>
            <Button
              onClick={handleConfirm}
              className="flex-1"
              disabled={!selectedFridge || !selectedGroup}
            >
              Add Fridge to Application
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
