"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Refrigerator, Plus, Minus, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { FRIDGE_PRICING } from "@/lib/constants/pricing";

interface FridgeAllocation {
  member_id: string;
  slots_taken: number;
  fridge: {
    fridge_id: string;
    fridge_number: string;
    fridge_location: string;
  };
  group: {
    group_id: string;
    group_max_member: number;
    members: {
      student_id: string;
      slots_taken: number;
    }[];
  };
}

export default function AddSlotsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [allocation, setAllocation] = useState<FridgeAllocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [additionalSlots, setAdditionalSlots] = useState(1);

  useEffect(() => {
    const fetchAllocation = async () => {
      try {
        const response = await fetch("/api/fridge/my-allocation", { credentials: "include" });
        if (response.ok) {
          const data = await response.json();
          if (data) {
            setAllocation(data);
          }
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

  if (!allocation) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Fridge Allocation</h3>
            <p className="text-muted-foreground text-center mb-6">
              You need to have a fridge allocation first before adding more slots.
            </p>
            <Button onClick={() => router.push("/fridge/apply")}>
              Apply for Fridge
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calculate available slots
  const totalGroupSlots = allocation.group.members.reduce((sum, m) => sum + m.slots_taken, 0);
  const availableInGroup = allocation.group.group_max_member - totalGroupSlots;
  const maxCanAdd = Math.min(availableInGroup, FRIDGE_PRICING.MAX_SLOTS - allocation.slots_taken);

  if (maxCanAdd <= 0) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Slots Available</h3>
            <p className="text-muted-foreground text-center mb-6">
              {allocation.slots_taken >= FRIDGE_PRICING.MAX_SLOTS
                ? `You already have the maximum ${FRIDGE_PRICING.MAX_SLOTS} slots allowed.`
                : "No more slots available in your fridge group."
              }
            </p>
            <Button variant="outline" onClick={() => router.push("/membership/renew")}>
              Back to Subscription
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const additionalCost = additionalSlots * FRIDGE_PRICING.PER_SLOT;

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);

      // Create a payment request for the additional slots
      const response = await fetch("/api/fridge/request-add-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: allocation.member_id,
          additional_slots: additionalSlots,
        }),
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit request");
      }

      const data = await response.json();
      toast.success("Request submitted! Proceed to payment.");
      router.push(`/payments/new?membership=${data.membership_id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit request");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Add Fridge Slots</h1>
        <p className="text-muted-foreground">Request additional slots for your fridge allocation</p>
      </div>

      {/* Current Allocation */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <Refrigerator className="h-5 w-5 text-blue-600" />
            <div>
              <p className="font-medium text-blue-800">
                Current: {allocation.fridge.fridge_number} - {allocation.slots_taken} slot{allocation.slots_taken > 1 && "s"}
              </p>
              <p className="text-sm text-blue-700">
                {allocation.fridge.fridge_location}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Select Additional Slots */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Select Additional Slots</CardTitle>
          <CardDescription>
            You can add up to {maxCanAdd} more slot{maxCanAdd > 1 && "s"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-center gap-6">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setAdditionalSlots(Math.max(1, additionalSlots - 1))}
              disabled={additionalSlots <= 1}
            >
              <Minus className="h-4 w-4" />
            </Button>

            <div className="text-center">
              <p className="text-5xl font-bold text-blue-600">+{additionalSlots}</p>
              <p className="text-sm text-muted-foreground mt-1">additional slot{additionalSlots > 1 && "s"}</p>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setAdditionalSlots(Math.min(maxCanAdd, additionalSlots + 1))}
              disabled={additionalSlots >= maxCanAdd}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Summary */}
          <div className="p-4 bg-gray-50 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Current slots</span>
              <span>{allocation.slots_taken}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Adding</span>
              <span className="text-green-600">+{additionalSlots}</span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span>New total</span>
              <span>{allocation.slots_taken + additionalSlots} slots</span>
            </div>
            <div className="border-t pt-2 flex justify-between">
              <span className="font-semibold">Payment Required</span>
              <span className="text-xl font-bold text-blue-600">RM {additionalCost.toFixed(2)}</span>
            </div>
          </div>

          {/* Submit */}
          <Button
            onClick={handleSubmit}
            className="w-full"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Request {additionalSlots} Slot{additionalSlots > 1 && "s"} - RM {additionalCost.toFixed(2)}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            After payment verification by admin, your slots will be added.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
