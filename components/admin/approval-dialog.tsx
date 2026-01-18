"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

interface PaymentDetails {
  payment_id: string;
  student_name: string;
  student_id: string;
  payment_amount: number;
  tng_account_name: string;
  tng_payment_time: string;
  request_type: string;
}

interface ApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payment: PaymentDetails | null;
  onApprove: (paymentId: string, remarks?: string) => Promise<void>;
  onReject: (paymentId: string, remarks: string) => Promise<void>;
}

export function ApprovalDialog({
  open,
  onOpenChange,
  payment,
  onApprove,
  onReject,
}: ApprovalDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [remarks, setRemarks] = useState("");

  if (!payment) return null;

  const handleApprove = async () => {
    try {
      setIsLoading(true);
      setAction("approve");
      await onApprove(payment.payment_id, remarks || undefined);
      toast.success("Payment approved successfully!");
      onOpenChange(false);
      setRemarks("");
    } catch (error) {
      toast.error("Failed to approve payment");
    } finally {
      setIsLoading(false);
      setAction(null);
    }
  };

  const handleReject = async () => {
    if (!remarks.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }
    try {
      setIsLoading(true);
      setAction("reject");
      await onReject(payment.payment_id, remarks);
      toast.success("Payment rejected");
      onOpenChange(false);
      setRemarks("");
    } catch (error) {
      toast.error("Failed to reject payment");
    } finally {
      setIsLoading(false);
      setAction(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Verify Payment</DialogTitle>
          <DialogDescription>
            Review the payment details before approval
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Payment Details */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Student</span>
              <span className="text-sm font-medium">{payment.student_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Student ID</span>
              <span className="text-sm font-mono">{payment.student_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Amount</span>
              <span className="text-sm font-bold text-green-600">
                RM {payment.payment_amount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">TNG Account</span>
              <span className="text-sm font-medium">{payment.tng_account_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Payment Time</span>
              <span className="text-sm font-mono">{payment.tng_payment_time}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Request Type</span>
              <span className="text-sm">{payment.request_type}</span>
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-2">
            <Label htmlFor="remarks">
              Remarks {action === "reject" && <span className="text-red-500">*</span>}
            </Label>
            <Textarea
              id="remarks"
              placeholder={
                action === "reject"
                  ? "Please provide reason for rejection..."
                  : "Optional remarks..."
              }
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleReject}
            disabled={isLoading}
          >
            {isLoading && action === "reject" && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <XCircle className="mr-2 h-4 w-4" />
            Reject
          </Button>
          <Button onClick={handleApprove} disabled={isLoading}>
            {isLoading && action === "approve" && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <CheckCircle className="mr-2 h-4 w-4" />
            Confirm Approval
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
