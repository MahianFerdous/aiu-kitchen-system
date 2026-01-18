"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GenderToggle } from "@/components/admin/gender-toggle";
import { StatusBadge } from "@/components/shared/status-badge";
import { Gender } from "@/types";
import { Search, Check, X, Clock, AlertCircle, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";

interface PaymentRequest {
  payment_id: string;
  payment_reference: string;
  payment_amount: number;
  payment_status: string;
  payment_date: string;
  tng_account_name: string;
  tng_payment_time: string;
  created_at: string;
  student: {
    student_id: string;
    student_name: string;
    student_email: string;
    gender: string;
  };
  membership: {
    membership_id: string;
    membershipType: {
      type_name: string;
    };
  };
}

export default function AdminRequestsPage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [dialogType, setDialogType] = useState<"approve" | "reject" | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const fetchRequests = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      console.log("[ADMIN REQUESTS] Fetching pending payments for:", selectedGender);
      const response = await fetch(`/api/payments?status=PENDING&gender=${selectedGender}`);
      if (response.ok) {
        const data = await response.json();
        console.log("[ADMIN REQUESTS] Found", data.length, "pending requests");
        setRequests(data);
      } else {
        console.error("[ADMIN REQUESTS] Failed to fetch requests");
        toast.error("Failed to fetch requests");
      }
    } catch (error) {
      console.error("[ADMIN REQUESTS] Error:", error);
      toast.error("Failed to fetch requests");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [selectedGender]);

  useEffect(() => {
    const saved = localStorage.getItem("adminGenderPreference") as Gender;
    if (saved) setSelectedGender(saved);
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "admin") {
      fetchRequests();

      // Auto-refresh every 15 seconds to catch new payments instantly
      const interval = setInterval(() => {
        fetchRequests(false); // Don't show loading spinner for auto-refresh
      }, 15000);

      return () => clearInterval(interval);
    }
  }, [status, session, selectedGender, fetchRequests]);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const filtered = requests.filter((r) =>
    r.student.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.student.student_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openApproveDialog = (request: PaymentRequest) => {
    setSelectedRequest(request);
    setDialogType("approve");
  };

  const openRejectDialog = (request: PaymentRequest) => {
    setSelectedRequest(request);
    setDialogType("reject");
    setRejectReason("");
  };

  const handleConfirmApprove = async () => {
    if (!selectedRequest) return;

    setProcessing(true);
    try {
      const response = await fetch(`/api/payments/${selectedRequest.payment_id}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVED" }),
      });

      if (response.ok) {
        toast.success(`Payment approved successfully! Membership activated.`);
        fetchRequests(); // Refresh the list
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to approve payment");
      }
    } catch (error) {
      console.error("Error approving payment:", error);
      toast.error("Failed to approve payment");
    } finally {
      setProcessing(false);
      setDialogType(null);
      setSelectedRequest(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!selectedRequest) return;

    setProcessing(true);
    try {
      const response = await fetch(`/api/payments/${selectedRequest.payment_id}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REJECTED", remarks: rejectReason }),
      });

      if (response.ok) {
        toast.success("Payment rejected");
        fetchRequests();
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to reject payment");
      }
    } catch (error) {
      console.error("Error rejecting payment:", error);
      toast.error("Failed to reject payment");
    } finally {
      setProcessing(false);
      setDialogType(null);
      setSelectedRequest(null);
      setRejectReason("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pending Requests</h1>
          <p className="text-muted-foreground">Review and approve {selectedGender === "MALE" ? "Male" : "Female"} MPH payment requests</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchRequests} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <GenderToggle selectedGender={selectedGender} onGenderChange={handleGenderChange} />
        </div>
      </div>

      {filtered.length > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <p className="text-amber-800"><span className="font-medium">{filtered.length} pending request(s)</span> awaiting your review</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by name or ID..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Request Queue</CardTitle><CardDescription>{filtered.length} requests pending approval</CardDescription></CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg font-medium">No pending requests</p>
              <p className="text-muted-foreground">All payment requests have been processed</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((request) => (
                <div key={request.payment_id} className="p-4 border rounded-lg hover:bg-gray-50">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-bold text-lg">{request.student.student_name}</span>
                        <span className="text-muted-foreground">{request.student.student_id}</span>
                        <StatusBadge type="payment" status={request.payment_status} />
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 text-sm">
                        <div><span className="text-muted-foreground">Request Type:</span> <span className="font-medium">{request.membership.membershipType.type_name}</span></div>
                        <div><span className="text-muted-foreground">Amount:</span> <span className="font-bold text-red-600">RM {Number(request.payment_amount).toFixed(2)}</span></div>
                        <div><span className="text-muted-foreground">TNG Name:</span> <span className="font-medium">{request.tng_account_name || "N/A"}</span></div>
                        <div><span className="text-muted-foreground">TNG Time:</span> <span className="font-medium">{request.tng_payment_time || "N/A"}</span></div>
                        <div><span className="text-muted-foreground">Date:</span> <span className="font-medium">{format(new Date(request.created_at), "dd MMM yyyy, HH:mm")}</span></div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => openRejectDialog(request)}>
                        <X className="h-4 w-4 mr-2" />Reject
                      </Button>
                      <Button className="bg-green-600 hover:bg-green-700" onClick={() => openApproveDialog(request)}>
                        <Check className="h-4 w-4 mr-2" />Approve
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two-Click Approval Dialog */}
      <Dialog open={dialogType === "approve"} onOpenChange={() => !processing && setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Approval</DialogTitle>
            <DialogDescription>Please review the details before confirming approval. This will activate the student&apos;s membership.</DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-muted-foreground">Student Name</p><p className="font-medium">{selectedRequest.student.student_name}</p></div>
                <div><p className="text-muted-foreground">Student ID</p><p className="font-medium">{selectedRequest.student.student_id}</p></div>
                <div><p className="text-muted-foreground">Request Type</p><p className="font-medium">{selectedRequest.membership.membershipType.type_name}</p></div>
                <div><p className="text-muted-foreground">Amount</p><p className="font-bold text-red-600">RM {Number(selectedRequest.payment_amount).toFixed(2)}</p></div>
                <div><p className="text-muted-foreground">TNG Account Name</p><p className="font-medium">{selectedRequest.tng_account_name || "N/A"}</p></div>
                <div><p className="text-muted-foreground">Payment Time</p><p className="font-medium">{selectedRequest.tng_payment_time || "N/A"}</p></div>
                <div className="col-span-2"><p className="text-muted-foreground">Submitted</p><p className="font-medium">{format(new Date(selectedRequest.created_at), "dd MMM yyyy, HH:mm:ss")}</p></div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800"><span className="font-medium">Important:</span> Please verify the payment in your TNG app before approving. Check that the name and time match.</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={processing}>Cancel</Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={handleConfirmApprove} disabled={processing}>
              {processing ? "Processing..." : "Confirm Approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={dialogType === "reject"} onOpenChange={() => !processing && setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Request</DialogTitle>
            <DialogDescription>Please provide a reason for rejection. The student will be notified.</DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="text-sm">
                <p><span className="text-muted-foreground">Student:</span> {selectedRequest.student.student_name} ({selectedRequest.student.student_id})</p>
                <p><span className="text-muted-foreground">Request:</span> {selectedRequest.membership.membershipType.type_name}</p>
                <p><span className="text-muted-foreground">Amount:</span> RM {Number(selectedRequest.payment_amount).toFixed(2)}</p>
              </div>
              <Textarea placeholder="Enter rejection reason (required)..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={processing}>Cancel</Button>
            <Button variant="destructive" onClick={handleConfirmReject} disabled={processing || !rejectReason.trim()}>
              {processing ? "Processing..." : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
