"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, ArrowRight, Loader2, AlertCircle, XCircle, CookingPot, Refrigerator, Plus, Minus, Clock, AlertTriangle, CalendarClock, X } from "lucide-react";
import { toast } from "sonner";
import { format, differenceInDays, addDays } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { KITCHEN_FEE, FRIDGE_PRICING, GRACE_PERIOD_DAYS, RENEWAL_WINDOW_DAYS } from "@/lib/constants/pricing";
import Link from "next/link";

interface SelectedFridgeInfo {
  fridge_id: string;
  group_id: string;
  fridge_number: string;
  fridge_location: string;
  slots: number;
}

interface MembershipType {
  membership_type_id: string;
  type_name: string;
  type_duration: number;
  type_fee: number;
}

interface CurrentMembership {
  membership_id: string;
  membership_status: string;
  membership_fee: number;
  start_date: string | null;
  end_date: string | null;
  membershipType: {
    type_name: string;
    type_duration: number;
  };
}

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
    members: { student_id: string; slots_taken: number }[];
  };
}

type MembershipState =
  | "NO_MEMBERSHIP"
  | "ACTIVE_NOT_RENEWABLE"
  | "ACTIVE_RENEWABLE"
  | "EXPIRED_GRACE_PERIOD"
  | "EXPIRED_CANCELLED"
  | "PENDING_PAYMENT";

export default function MembershipRenewPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [membershipType, setMembershipType] = useState<MembershipType | null>(null);
  const [currentMembership, setCurrentMembership] = useState<CurrentMembership | null>(null);
  const [pendingMembership, setPendingMembership] = useState<CurrentMembership | null>(null);
  const [fridgeAllocation, setFridgeAllocation] = useState<FridgeAllocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showFridgeCancelDialog, setShowFridgeCancelDialog] = useState(false);
  const [isCancellingFridge, setIsCancellingFridge] = useState(false);
  const [selectedFridgeSlots, setSelectedFridgeSlots] = useState<number>(0);
  const [fridgeCapacity, setFridgeCapacity] = useState<number>(0);

  // New fridge selection from URL params (for new members)
  const [selectedFridgeFromUrl, setSelectedFridgeFromUrl] = useState<SelectedFridgeInfo | null>(null);

  // Check URL params for fridge selection
  useEffect(() => {
    const fridgeId = searchParams.get("fridge_id");
    const groupId = searchParams.get("group_id");
    const fridgeNumber = searchParams.get("fridge_number");
    const fridgeLocation = searchParams.get("fridge_location");
    const slots = searchParams.get("slots");

    if (fridgeId && groupId && slots) {
      console.log("[MEMBERSHIP RENEW] Fridge selected from URL:", { fridgeId, groupId, slots });
      setSelectedFridgeFromUrl({
        fridge_id: fridgeId,
        group_id: groupId,
        fridge_number: fridgeNumber || "",
        fridge_location: fridgeLocation || "",
        slots: parseInt(slots),
      });
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const typesResponse = await fetch("/api/membership-types");
        if (typesResponse.ok) {
          const types = await typesResponse.json();
          if (types.length > 0) setMembershipType(types[0]);
        }

        const membershipResponse = await fetch("/api/memberships/my", { credentials: "include" });
        if (membershipResponse.ok) {
          const memberships = await membershipResponse.json();
          const active = memberships.find((m: CurrentMembership) => m.membership_status === "ACTIVE");
          const pending = memberships.find((m: CurrentMembership) => m.membership_status === "PENDING");
          if (active) setCurrentMembership(active);
          if (pending) setPendingMembership(pending);
        }

        const fridgeResponse = await fetch("/api/fridge/my-allocation", { credentials: "include" });
        if (fridgeResponse.ok) {
          const fridgeData = await fridgeResponse.json();
          if (fridgeData) {
            setFridgeAllocation(fridgeData);
            setSelectedFridgeSlots(fridgeData.slots_taken || 0);
            // Calculate available capacity in group
            const totalGroupSlots = fridgeData.group?.members?.reduce((sum: number, m: { slots_taken: number }) => sum + m.slots_taken, 0) || 0;
            const maxAvailable = (fridgeData.group?.group_max_member || 0) - totalGroupSlots + fridgeData.slots_taken;
            setFridgeCapacity(Math.min(maxAvailable, FRIDGE_PRICING.MAX_SLOTS));
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") fetchData();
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

  // Determine membership state
  const now = new Date();
  let membershipState: MembershipState;
  let daysUntilExpiry = 0;
  let daysSinceExpiry = 0;
  let renewalWindowOpens: Date | null = null;

  if (pendingMembership) {
    membershipState = "PENDING_PAYMENT";
  } else if (!currentMembership) {
    membershipState = "NO_MEMBERSHIP";
  } else if (currentMembership.end_date) {
    const endDate = new Date(currentMembership.end_date);
    daysUntilExpiry = differenceInDays(endDate, now);
    daysSinceExpiry = differenceInDays(now, endDate);

    if (daysUntilExpiry > RENEWAL_WINDOW_DAYS) {
      membershipState = "ACTIVE_NOT_RENEWABLE";
      renewalWindowOpens = addDays(endDate, -RENEWAL_WINDOW_DAYS);
    } else if (daysUntilExpiry > 0) {
      membershipState = "ACTIVE_RENEWABLE";
    } else if (daysSinceExpiry <= GRACE_PERIOD_DAYS) {
      membershipState = "EXPIRED_GRACE_PERIOD";
    } else {
      membershipState = "EXPIRED_CANCELLED";
    }
  } else {
    membershipState = "NO_MEMBERSHIP";
  }

  // Calculate costs based on selected slots (current allocation OR new selection from URL)
  const kitchenCost = KITCHEN_FEE;
  const newFridgeSlots = selectedFridgeFromUrl?.slots || 0;
  const fridgeCost = fridgeAllocation
    ? selectedFridgeSlots * FRIDGE_PRICING.PER_SLOT
    : newFridgeSlots * FRIDGE_PRICING.PER_SLOT;
  const totalRenewalCost = kitchenCost + fridgeCost;
  const hasNewFridgeSelection = !fridgeAllocation && selectedFridgeFromUrl !== null;

  // Check if slots changed from current
  const currentSlots = fridgeAllocation?.slots_taken || 0;
  const slotsChanged = selectedFridgeSlots !== currentSlots;

  const handleRenew = async () => {
    if (!membershipType) {
      toast.error("Membership type not available");
      return;
    }

    try {
      setIsSubmitting(true);

      // Determine fridge info based on whether it's existing allocation or new selection
      const includeFridge = fridgeAllocation ? selectedFridgeSlots > 0 : hasNewFridgeSelection;
      const fridgeSlots = fridgeAllocation ? selectedFridgeSlots : newFridgeSlots;

      console.log("[MEMBERSHIP RENEW] Creating membership with:", {
        membership_type_id: membershipType.membership_type_id,
        include_fridge: includeFridge,
        fridge_slots: fridgeSlots,
        new_fridge_group_id: selectedFridgeFromUrl?.group_id,
      });

      const response = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          membership_type_id: membershipType.membership_type_id,
          include_fridge: includeFridge,
          fridge_slots: fridgeSlots,
          // Include new fridge selection for new members
          new_fridge_group_id: selectedFridgeFromUrl?.group_id,
        }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create renewal");
      }

      toast.success(hasNewFridgeSelection ? "Application created with fridge! Proceed to payment." : "Renewal created! Proceed to payment.");
      router.push(`/payments/new?membership=${data.membership_id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create renewal");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelMembership = async () => {
    if (!currentMembership) return;
    try {
      setIsCancelling(true);
      const response = await fetch(`/api/memberships/${currentMembership.membership_id}/cancel`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to cancel");
      toast.success("Membership cancellation requested");
      setShowCancelDialog(false);
      router.push("/membership");
    } catch {
      toast.error("Failed to cancel membership");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCancelFridge = async () => {
    if (!fridgeAllocation) return;
    try {
      setIsCancellingFridge(true);
      const response = await fetch("/api/fridge/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ member_id: fridgeAllocation.member_id }),
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to cancel");
      toast.success("Fridge cancellation requested");
      setShowFridgeCancelDialog(false);
      setFridgeAllocation(null);
    } catch {
      toast.error("Failed to cancel fridge allocation");
    } finally {
      setIsCancellingFridge(false);
    }
  };


  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {membershipState === "NO_MEMBERSHIP" || membershipState === "EXPIRED_CANCELLED"
            ? "Get Kitchen Membership"
            : "Manage Subscription"
          }
        </h1>
        <p className="text-muted-foreground">
          {membershipState === "PENDING_PAYMENT"
            ? "Complete your pending payment"
            : membershipState === "ACTIVE_RENEWABLE"
            ? "Renew your subscription for next month"
            : membershipState === "EXPIRED_GRACE_PERIOD"
            ? "Your subscription has expired - renew now!"
            : "Manage your kitchen membership and fridge slots"
          }
        </p>
      </div>

      {/* Status Banners */}
      {membershipState === "PENDING_PAYMENT" && pendingMembership && (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-800">Payment Pending</p>
                  <p className="text-sm text-amber-700">
                    Complete payment for your renewal (RM {Number(pendingMembership.membership_fee).toFixed(2)})
                  </p>
                </div>
              </div>
              <Button onClick={() => router.push(`/payments/new?membership=${pendingMembership.membership_id}`)}>
                Pay Now
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {membershipState === "ACTIVE_NOT_RENEWABLE" && currentMembership && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Check className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-green-800">Active Subscription</p>
                <p className="text-sm text-green-700">
                  Expires: {currentMembership.end_date && format(new Date(currentMembership.end_date), "dd MMM yyyy")}
                  {daysUntilExpiry > 0 && ` (${daysUntilExpiry} days remaining)`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {membershipState === "ACTIVE_NOT_RENEWABLE" && renewalWindowOpens && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <CalendarClock className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium text-blue-800">Renewal Window</p>
                <p className="text-sm text-blue-700">
                  You can renew for next month starting {format(renewalWindowOpens, "dd MMM yyyy")} ({daysUntilExpiry - RENEWAL_WINDOW_DAYS} days from now)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {membershipState === "ACTIVE_RENEWABLE" && currentMembership && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              <div>
                <p className="font-medium text-amber-800">Renewal Window Open</p>
                <p className="text-sm text-amber-700">
                  Your subscription expires on {currentMembership.end_date && format(new Date(currentMembership.end_date), "dd MMM yyyy")} ({daysUntilExpiry} days left). Renew now for next month!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {membershipState === "EXPIRED_GRACE_PERIOD" && (
        <Card className="border-red-300 bg-red-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="font-medium text-red-800">Subscription Expired!</p>
                <p className="text-sm text-red-700">
                  Your subscription expired {daysSinceExpiry} day{daysSinceExpiry !== 1 && "s"} ago.
                  You have {GRACE_PERIOD_DAYS - daysSinceExpiry} day{GRACE_PERIOD_DAYS - daysSinceExpiry !== 1 && "s"} left to renew before cancellation.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {membershipState === "EXPIRED_CANCELLED" && (
        <Card className="border-gray-300 bg-gray-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <XCircle className="h-5 w-5 text-gray-500" />
              <div>
                <p className="font-medium text-gray-800">No Active Subscription</p>
                <p className="text-sm text-gray-600">
                  Your previous subscription has been cancelled. Apply for a new membership below.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Show renewal/apply card only when appropriate */}
      {(membershipState === "ACTIVE_RENEWABLE" ||
        membershipState === "EXPIRED_GRACE_PERIOD" ||
        membershipState === "NO_MEMBERSHIP" ||
        membershipState === "EXPIRED_CANCELLED") && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {membershipState === "NO_MEMBERSHIP" || membershipState === "EXPIRED_CANCELLED"
                ? "Monthly Subscription"
                : "Renew for Next Month"
              }
            </CardTitle>
            <CardDescription>
              {membershipState === "ACTIVE_RENEWABLE" && currentMembership?.end_date
                ? `New period: ${format(addDays(new Date(currentMembership.end_date), 1), "dd MMM")} - ${format(addDays(new Date(currentMembership.end_date), 30), "dd MMM yyyy")}`
                : "Kitchen access and fridge storage"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Kitchen */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <CookingPot className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium">Kitchen Access</p>
                  <p className="text-sm text-muted-foreground">30 days access</p>
                </div>
              </div>
              <p className="font-semibold">RM {kitchenCost.toFixed(2)}</p>
            </div>

            {/* Fridge - with +/- controls */}
            {fridgeAllocation && (
              <div className="p-3 bg-gray-50 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center">
                      <Refrigerator className="h-5 w-5 text-cyan-600" />
                    </div>
                    <div>
                      <p className="font-medium">Fridge Slots</p>
                      <p className="text-sm text-muted-foreground">
                        {fridgeAllocation.fridge.fridge_number} • RM {FRIDGE_PRICING.PER_SLOT.toFixed(2)}/slot
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold">RM {fridgeCost.toFixed(2)}</p>
                </div>

                {/* Slot adjustment controls */}
                <div className="flex items-center justify-between bg-white rounded-lg p-2 border">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedFridgeSlots(Math.max(0, selectedFridgeSlots - 1))}
                    disabled={selectedFridgeSlots <= 0}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <div className="text-center">
                    <span className="text-lg font-bold">{selectedFridgeSlots}</span>
                    <span className="text-sm text-muted-foreground ml-1">slot{selectedFridgeSlots !== 1 && "s"}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedFridgeSlots(Math.min(fridgeCapacity, selectedFridgeSlots + 1))}
                    disabled={selectedFridgeSlots >= fridgeCapacity}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                {slotsChanged && (
                  <p className="text-xs text-amber-600">
                    {selectedFridgeSlots > currentSlots
                      ? `Adding ${selectedFridgeSlots - currentSlots} slot(s) to your subscription`
                      : selectedFridgeSlots < currentSlots
                      ? `Reducing ${currentSlots - selectedFridgeSlots} slot(s) from your subscription`
                      : ""
                    }
                  </p>
                )}
              </div>
            )}

            {/* No fridge - show selected fridge OR option to add */}
            {!fridgeAllocation && selectedFridgeFromUrl && (
              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center">
                      <Refrigerator className="h-5 w-5 text-cyan-600" />
                    </div>
                    <div>
                      <p className="font-medium">Fridge Storage</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedFridgeFromUrl.fridge_number} • {selectedFridgeFromUrl.fridge_location}
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold">RM {(selectedFridgeFromUrl.slots * FRIDGE_PRICING.PER_SLOT).toFixed(2)}</p>
                </div>
                <div className="flex items-center justify-between bg-white rounded-lg p-2 border">
                  <span className="text-sm text-muted-foreground">Selected slots</span>
                  <span className="font-bold">{selectedFridgeFromUrl.slots} slot{selectedFridgeFromUrl.slots !== 1 && "s"}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setSelectedFridgeFromUrl(null);
                    router.replace("/membership/renew");
                  }}
                >
                  <X className="h-4 w-4 mr-2" />
                  Remove Fridge
                </Button>
              </div>
            )}

            {!fridgeAllocation && !selectedFridgeFromUrl && (
              <Link href="/membership/select-fridge">
                <div className="flex items-center justify-between p-3 border border-dashed rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                      <Refrigerator className="h-5 w-5 text-gray-400" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-600">Add Fridge Storage</p>
                      <p className="text-sm text-muted-foreground">RM {FRIDGE_PRICING.PER_SLOT.toFixed(2)}/slot/month</p>
                    </div>
                  </div>
                  <Plus className="h-5 w-5 text-muted-foreground" />
                </div>
              </Link>
            )}

            {/* Total */}
            <div className="border-t pt-4">
              <div className="flex justify-between items-center">
                <p className="text-lg font-semibold">Total</p>
                <p className="text-2xl font-bold text-blue-600">RM {totalRenewalCost.toFixed(2)}</p>
              </div>
            </div>

            <Button
              onClick={handleRenew}
              className="w-full"
              size="lg"
              disabled={isSubmitting || !membershipType}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {membershipState === "NO_MEMBERSHIP" || membershipState === "EXPIRED_CANCELLED"
                ? hasNewFridgeSelection
                  ? "Apply for Membership + Fridge"
                  : "Apply for Membership"
                : membershipState === "EXPIRED_GRACE_PERIOD"
                ? "Renew Now - Don't Lose Access!"
                : "Renew for Next Month"
              } - RM {totalRenewalCost.toFixed(2)}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Fridge Options - only show for active users who don't have fridge */}
      {(membershipState === "ACTIVE_NOT_RENEWABLE" || membershipState === "ACTIVE_RENEWABLE") && !fridgeAllocation && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Add Fridge Storage</CardTitle>
            <CardDescription>Get dedicated fridge space</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/fridge/apply">
              <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <Plus className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">Apply for Fridge Slot</p>
                    <p className="text-sm text-muted-foreground">RM {FRIDGE_PRICING.PER_SLOT.toFixed(2)} per slot/month</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Fridge Cancel Option - for users with fridge who want to cancel completely */}
      {(membershipState === "ACTIVE_NOT_RENEWABLE" || membershipState === "ACTIVE_RENEWABLE") && fridgeAllocation && (
        <Card className="border-red-100">
          <CardContent className="py-4">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowFridgeCancelDialog(true)}
            >
              <div>
                <p className="font-medium text-gray-900">Cancel Fridge Allocation</p>
                <p className="text-sm text-muted-foreground">Release all {fridgeAllocation.slots_taken} slot{fridgeAllocation.slots_taken !== 1 && "s"} at end of period</p>
              </div>
              <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50">
                <XCircle className="mr-2 h-4 w-4" />
                Cancel Fridge
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cancel Membership */}
      {(membershipState === "ACTIVE_NOT_RENEWABLE" || membershipState === "ACTIVE_RENEWABLE") && (
        <Card className="border-red-100">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900">Cancel Subscription</p>
                <p className="text-sm text-muted-foreground">Access ends on expiry date</p>
              </div>
              <Button
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setShowCancelDialog(true)}
              >
                <XCircle className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialogs */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Subscription</DialogTitle>
            <DialogDescription>
              Your access continues until {currentMembership?.end_date && format(new Date(currentMembership.end_date), "dd MMM yyyy")}.
              This also cancels your fridge allocation.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCancelDialog(false)}>Keep</Button>
            <Button variant="destructive" onClick={handleCancelMembership} disabled={isCancelling}>
              {isCancelling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showFridgeCancelDialog} onOpenChange={setShowFridgeCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Fridge Allocation</DialogTitle>
            <DialogDescription>
              Your {fridgeAllocation?.slots_taken} slot{fridgeAllocation?.slots_taken !== 1 && "s"} will be released at end of billing period.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFridgeCancelDialog(false)}>Keep</Button>
            <Button variant="destructive" onClick={handleCancelFridge} disabled={isCancellingFridge}>
              {isCancellingFridge && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
