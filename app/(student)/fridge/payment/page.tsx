"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2, AlertCircle, Refrigerator, Clock } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TNG_ACCOUNT_NAME } from "@/lib/constants/pricing";
import Image from "next/image";

export default function FridgePaymentPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const memberId = searchParams.get("member_id");
  const amount = searchParams.get("amount");
  const slots = searchParams.get("slots");
  const fridgeNumber = searchParams.get("fridge");
  const groupName = searchParams.get("group");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [qrImageError, setQrImageError] = useState(false);

  const [formData, setFormData] = useState({
    tng_account_name: "",
    payment_date: "",
    payment_time: "",
  });

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.user.role !== "student") {
    redirect("/login");
  }

  if (!memberId || !amount) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Invalid Payment Request</h3>
            <p className="text-muted-foreground text-center mb-6">
              No fridge application found. Please apply for a fridge first.
            </p>
            <Button onClick={() => router.push("/fridge/apply")}>
              Apply for Fridge
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalAmount = parseFloat(amount);

  const handleDownloadQR = () => {
    const link = document.createElement("a");
    link.href = "/images/tng-qr.png";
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

      const paymentDateTime = `${formData.payment_date} ${formData.payment_time}`;

      const response = await fetch("/api/fridge/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: memberId,
          tng_account_name: formData.tng_account_name,
          tng_payment_time: paymentDateTime,
          payment_amount: totalAmount,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit payment");
      }

      toast.success("Payment submitted! Awaiting admin verification.");
      setShowConfirmDialog(false);
      router.push("/fridge");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Fridge Slot Payment</h1>
        <p className="text-muted-foreground">Pay via Touch &apos;n Go eWallet</p>
      </div>

      {/* QR Code Section */}
      <Card>
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-lg">Scan QR Code to Pay</CardTitle>
          <CardDescription>Pay to: {TNG_ACCOUNT_NAME}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-4">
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

          <Button variant="outline" onClick={handleDownloadQR} className="w-full">
            <Download className="mr-2 h-4 w-4" />
            Download QR Code
          </Button>

          <div className="w-full p-4 bg-cyan-50 rounded-lg text-center">
            <p className="text-sm text-cyan-600 mb-1">Amount to Pay</p>
            <p className="text-3xl font-bold text-cyan-700">
              RM {totalAmount.toFixed(2)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Payment Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Fridge Details</CardTitle>
          <CardDescription>What you&apos;re paying for</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-cyan-100 flex items-center justify-center">
                <Refrigerator className="h-4 w-4 text-cyan-600" />
              </div>
              <div>
                <p className="font-medium text-sm">Fridge Slot ({slots}x)</p>
                <p className="text-xs text-muted-foreground">
                  {fridgeNumber} - {groupName}
                </p>
              </div>
            </div>
            <p className="font-semibold">RM {totalAmount.toFixed(2)}</p>
          </div>

          <div className="border-t pt-3 flex justify-between items-center">
            <p className="font-semibold">Total</p>
            <p className="text-xl font-bold text-cyan-600">RM {totalAmount.toFixed(2)}</p>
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
              <span className="text-muted-foreground">Fridge</span>
              <span className="font-medium">{fridgeNumber} - {groupName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Slots</span>
              <span className="font-semibold">{slots}</span>
            </div>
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
              <strong>Important:</strong> Make sure you have already made the payment via TNG before submitting.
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
