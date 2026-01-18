"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Refrigerator, Plus, Minus, ArrowRight, Loader2, AlertCircle, Check, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FRIDGE_PRICING } from "@/lib/constants/pricing";

interface FridgeAllocation {
  member_id: string;
  slots_taken: number;
  is_leader: boolean;
  fridge: {
    fridge_id: string;
    fridge_number: string;
    fridge_location: string;
    fridge_capacity: number;
  };
  group: {
    group_id: string;
    group_number: number;
    group_name: string;
    group_max_member: number;
    members: {
      student_id: string;
      student_name: string;
      slots_taken: number;
      is_leader: boolean;
    }[];
  };
}

export default function FridgeManagePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [allocation, setAllocation] = useState<FridgeAllocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [newSlotCount, setNewSlotCount] = useState<string>("1");

  useEffect(() => {
    const fetchAllocation = async () => {
      try {
        const response = await fetch("/api/fridge/my-allocation", { credentials: "include" });
        if (response.ok) {
          const data = await response.json();
          if (data) {
            setAllocation(data);
            setNewSlotCount(data.slots_taken.toString());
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
              You don&apos;t have a fridge allocation yet. Apply for one first.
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
  const myCurrentSlots = allocation.slots_taken;
  const otherMembersSlots = totalGroupSlots - myCurrentSlots;
  const maxAvailableSlots = Math.min(
    allocation.group.group_max_member - otherMembersSlots,
    FRIDGE_PRICING.MAX_SLOTS
  );

  const handleUpdateSlots = async () => {
    const newCount = parseInt(newSlotCount);
    if (newCount === myCurrentSlots) {
      toast.info("No changes made");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch("/api/fridge/update-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: allocation.member_id,
          new_slots: newCount,
        }),
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update slots");
      }

      toast.success(`Slots updated to ${newCount}`);
      router.push("/fridge");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update slots");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelAllocation = async () => {
    try {
      setIsCancelling(true);

      const response = await fetch("/api/fridge/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: allocation.member_id,
        }),
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to cancel allocation");
      }

      toast.success("Fridge allocation cancelled");
      setShowCancelDialog(false);
      router.push("/fridge");
    } catch (error) {
      toast.error("Failed to cancel allocation");
    } finally {
      setIsCancelling(false);
    }
  };

  const slotDifference = parseInt(newSlotCount) - myCurrentSlots;
  const additionalCost = slotDifference > 0 ? slotDifference * FRIDGE_PRICING.PER_SLOT : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Manage Fridge Slots</h1>
        <p className="text-muted-foreground">Add, reduce, or cancel your fridge allocation</p>
      </div>

      {/* Current Allocation */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <Refrigerator className="h-5 w-5 text-blue-600" />
            <div>
              <p className="font-medium text-blue-800">
                Current: {allocation.fridge.fridge_number} - {myCurrentSlots} slot{myCurrentSlots > 1 && "s"}
              </p>
              <p className="text-sm text-blue-700">
                {allocation.fridge.fridge_location}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Adjust Slots */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Adjust Number of Slots</CardTitle>
          <CardDescription>
            You can have up to {maxAvailableSlots} slots in this group
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setNewSlotCount(Math.max(1, parseInt(newSlotCount) - 1).toString())}
              disabled={parseInt(newSlotCount) <= 1}
            >
              <Minus className="h-4 w-4" />
            </Button>

            <div className="text-center">
              <p className="text-4xl font-bold text-blue-600">{newSlotCount}</p>
              <p className="text-sm text-muted-foreground">slots</p>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setNewSlotCount(Math.min(maxAvailableSlots, parseInt(newSlotCount) + 1).toString())}
              disabled={parseInt(newSlotCount) >= maxAvailableSlots}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Slot options dropdown for mobile */}
          <div className="sm:hidden">
            <Select value={newSlotCount} onValueChange={setNewSlotCount}>
              <SelectTrigger>
                <SelectValue placeholder="Select slots" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: maxAvailableSlots }, (_, i) => i + 1).map((num) => (
                  <SelectItem key={num} value={num.toString()}>
                    {num} slot{num > 1 && "s"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Change Summary */}
          {slotDifference !== 0 && (
            <div className="p-4 bg-gray-50 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span>Current slots</span>
                <span>{myCurrentSlots}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>New slots</span>
                <span>{newSlotCount}</span>
              </div>
              <div className="flex justify-between text-sm font-medium">
                <span>Change</span>
                <span className={slotDifference > 0 ? "text-green-600" : "text-red-600"}>
                  {slotDifference > 0 ? `+${slotDifference}` : slotDifference}
                </span>
              </div>
              {additionalCost > 0 && (
                <div className="border-t pt-2 flex justify-between font-semibold">
                  <span>Additional cost</span>
                  <span className="text-blue-600">RM {additionalCost.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          <Button
            onClick={handleUpdateSlots}
            className="w-full"
            disabled={isSubmitting || parseInt(newSlotCount) === myCurrentSlots}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {slotDifference > 0 ? "Add Slots" : slotDifference < 0 ? "Reduce Slots" : "No Changes"}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>

      {/* Pricing Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Fridge Pricing</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Per slot per month</span>
              <span className="font-medium">RM {FRIDGE_PRICING.PER_SLOT.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Maximum slots per person</span>
              <span className="font-medium">{FRIDGE_PRICING.MAX_SLOTS}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cancel Allocation */}
      <Card className="border-red-100">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">Cancel Fridge Allocation</p>
              <p className="text-sm text-muted-foreground">
                Release your fridge slot for others to use
              </p>
            </div>
            <Button
              variant="outline"
              className="text-red-600 border-red-200 hover:bg-red-50"
              onClick={() => setShowCancelDialog(true)}
            >
              <XCircle className="mr-2 h-4 w-4" />
              Cancel Allocation
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Cancel Dialog */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Fridge Allocation</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel your fridge allocation? Your {myCurrentSlots} slot{myCurrentSlots > 1 && "s"} in {allocation.fridge.fridge_number} will be released.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
              Keep Allocation
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelAllocation}
              disabled={isCancelling}
            >
              {isCancelling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Cancellation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
