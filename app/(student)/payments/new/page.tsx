"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2, AlertCircle, CookingPot, Refrigerator, Clock } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TNG_ACCOUNT_NAME, KITCHEN_FEE, FRIDGE_PRICING } from "@/lib/constants/pricing";
import Image from "next/image";

interface MembershipDetails {
  membership_id: string;
  membership_fee: number;
  membership_status: string;
  start_date: string | null;
  end_date: string | null;
  membershipType: {
    type_name: string;
    type_duration: number;
  };
  student: {
    student_name: string;
    gender: string;
  };
}

interface FridgeAllocation {
  slots_taken: number;
  fridge: {
    fridge_number: string;
  };
}

export default function NewPaymentPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const membershipId = searchParams.get("membership");

  const [membership, setMembership] = useState<MembershipDetails | null>(null);
  const [fridgeAllocation, setFridgeAllocation] = useState<FridgeAllocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [qrImageError, setQrImageError] = useState(false);

  const [formData, setFormData] = useState({
    tng_account_name: "",
    payment_date: "",
    payment_time: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!membershipId) {
        setLoading(false);
        return;
      }

      try {
        // Fetch membership details
        const membershipRes = await fetch(`/api/memberships/${membershipId}`);
        if (membershipRes.ok) {
          const data = await membershipRes.json();
          setMembership(data);
        }

        // Fetch fridge allocation to show in payment details
        const fridgeRes = await fetch("/api/fridge/my-allocation", { credentials: "include" });
        if (fridgeRes.ok) {
          const data = await fridgeRes.json();
          if (data) setFridgeAllocation(data);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchData();
    }
  }, [membershipId, status]);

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

  if (!membershipId || !membership) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Payment Selected</h3>
            <p className="text-muted-foreground text-center mb-6">
              Please select a membership or renewal first.
            </p>
            <Button onClick={() => router.push("/membership/renew")}>
              Go to Membership
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calculate costs breakdown from the stored membership fee
  const totalAmount = Number(membership.membership_fee);
  const kitchenCost = KITCHEN_FEE;
  // Calculate fridge slots from total (total = kitchen + fridge*perSlot)
  const fridgeSlots = Math.round((totalAmount - kitchenCost) / FRIDGE_PRICING.PER_SLOT);
  const fridgeCost = fridgeSlots * FRIDGE_PRICING.PER_SLOT;

  const handleDownloadQR = () => {
    // Create a link to download the QR image
    const link = document.createElement("a");
    link.href = "/images/tng-qr.png"; // QR code image path
    link.download = "AIU-Kitchen-TNG-QR.png";
    link.click();
    toast.success("QR Code downloaded!");
  };

  const validateForm = () => {
    if (!formData.tng_account_name.trim()) {
      toast.error("Please enter your TNG account name");
      return false;
    }
    if (!formData.payment_date) {
      toast.error("Please enter the payment date");
      return false;
    }
    if (!formData.payment_time) {
      toast.error("Please enter the payment time");
      return false;
    }
    return true;
  };

  const handlePayClick = () => {
    if (validateForm()) {
      setShowConfirmDialog(true);
    }
  };

  const handleConfirmPayment = async () => {
    try {
      setIsSubmitting(true);

      // Combine date and time
      const paymentDateTime = `${formData.payment_date} ${formData.payment_time}`;

      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          membership_id: membershipId,
          tng_account_name: formData.tng_account_name,
          tng_payment_time: paymentDateTime,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to submit payment");
      }

      toast.success("Payment submitted! Awaiting admin verification.");
      setShowConfirmDialog(false);
      router.push("/payments");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Complete Payment</h1>
        <p className="text-muted-foreground">Pay via Touch &apos;n Go eWallet</p>
      </div>

      {/* QR Code Section */}
      <Card>
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-lg">Scan QR Code to Pay</CardTitle>
          <CardDescription>Pay to: {TNG_ACCOUNT_NAME}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-4">
          {/* QR Code Image */}
          <div className="w-64 h-64 bg-white border-2 border-gray-200 rounded-lg flex items-center justify-center overflow-hidden">
            {qrImageError ? (
              <div className="text-center p-4">
                <div className="w-48 h-48 bg-gray-100 rounded-lg mx-auto mb-2 flex items-center justify-center border-2 border-dashed border-gray-300">
                  <span className="text-gray-400 text-sm">QR Code</span>
                </div>
                <p className="text-xs text-gray-500">Add QR image to /public/images/tng-qr.png</p>
              </div>
            ) : (
              <Image
                src="/images/tng-qr.png"
                alt="TNG QR Code"
                width={240}
                height={240}
                className="object-contain"
                onError={() => setQrImageError(true)}
              />
            )}
          </div>

          {/* Download Button */}
          <Button variant="outline" onClick={handleDownloadQR} className="w-full">
            <Download className="mr-2 h-4 w-4" />
            Download QR Code
          </Button>

          {/* Amount to Pay */}
          <div className="w-full p-4 bg-blue-50 rounded-lg text-center">
            <p className="text-sm text-blue-600 mb-1">Amount to Pay</p>
            <p className="text-3xl font-bold text-blue-700">
              RM {totalAmount.toFixed(2)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Payment Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Payment Details</CardTitle>
          <CardDescription>What you&apos;re paying for</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Kitchen */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                <CookingPot className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-sm">Kitchen Access</p>
                <p className="text-xs text-muted-foreground">{membership.membershipType.type_duration} days</p>
              </div>
            </div>
            <p className="font-semibold">RM {kitchenCost.toFixed(2)}</p>
          </div>

          {/* Fridge (if applicable) */}
          {fridgeSlots > 0 && (
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-cyan-100 flex items-center justify-center">
                  <Refrigerator className="h-4 w-4 text-cyan-600" />
                </div>
                <div>
                  <p className="font-medium text-sm">Fridge Slots ({fridgeSlots}x)</p>
                  <p className="text-xs text-muted-foreground">
                    {fridgeAllocation?.fridge.fridge_number || "Fridge storage"}
                  </p>
                </div>
              </div>
              <p className="font-semibold">RM {fridgeCost.toFixed(2)}</p>
            </div>
          )}

          {/* Total */}
          <div className="border-t pt-3 flex justify-between items-center">
            <p className="font-semibold">Total</p>
            <p className="text-xl font-bold text-blue-600">RM {totalAmount.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>

      {/* Payment Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Payment Information</CardTitle>
          <CardDescription>Enter details from your TNG receipt</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* TNG Account Name */}
          <div className="space-y-2">
            <Label htmlFor="tng_account_name">Your TNG Account Name *</Label>
            <Input
              id="tng_account_name"
              placeholder="Enter exact name from your TNG account"
              value={formData.tng_account_name}
              onChange={(e) => setFormData({ ...formData, tng_account_name: e.target.value })}
              required
            />
            <p className="text-xs text-muted-foreground">
              Enter the name exactly as shown on your TNG eWallet
            </p>
          </div>

          {/* Payment Date */}
          <div className="space-y-2">
            <Label htmlFor="payment_date">Payment Date *</Label>
            <Input
              id="payment_date"
              type="date"
              value={formData.payment_date}
              onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
              required
            />
          </div>

          {/* Payment Time */}
          <div className="space-y-2">
            <Label htmlFor="payment_time">Payment Time (with seconds) *</Label>
            <Input
              id="payment_time"
              type="time"
              step="1"
              placeholder="HH:MM:SS"
              value={formData.payment_time}
              onChange={(e) => setFormData({ ...formData, payment_time: e.target.value })}
              required
            />
            <p className="text-xs text-muted-foreground">
              Enter the exact time from your TNG receipt (e.g., 14:23:45)
            </p>
          </div>

          {/* Submit Button */}
          <Button onClick={handlePayClick} className="w-full" size="lg">
            <Clock className="mr-2 h-4 w-4" />
            Submit Payment
          </Button>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Payment Submission</DialogTitle>
            <DialogDescription>
              Please verify your payment details before submitting.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-semibold">RM {totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">TNG Account</span>
              <span className="font-medium">{formData.tng_account_name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Date & Time</span>
              <span className="font-medium">{formData.payment_date} {formData.payment_time}</span>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-sm text-amber-800">
              <strong>Important:</strong> Make sure you have already made the payment via TNG before submitting. False submissions may result in account suspension.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmPayment} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm & Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
