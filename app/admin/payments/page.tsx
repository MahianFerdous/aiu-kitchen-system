"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GenderToggle } from "@/components/admin/gender-toggle";
import { StatusBadge } from "@/components/shared/status-badge";
import { Gender } from "@/types";
import { CheckCircle, XCircle, Eye, Clock, Search, Filter, RefreshCw, Download } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { exportToCSV, formatDateTimeForExport, formatCurrencyForExport } from "@/lib/utils/export";

interface Payment {
  payment_id: string;
  payment_reference: string;
  payment_amount: number;
  payment_status: string;
  payment_date: string | null;
  tng_account_name: string | null;
  tng_payment_time: string | null;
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
  paymentValidation: {
    validation_status: string;
    remarks: string | null;
    validated_at: string;
  } | null;
}

export default function AdminPaymentsPage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [dialogType, setDialogType] = useState<"view" | "approve" | "reject" | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [processing, setProcessing] = useState(false);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/payments?gender=${selectedGender}`);
      if (response.ok) {
        const data = await response.json();
        setPayments(data);
      } else {
        toast.error("Failed to fetch payments");
      }
    } catch (error) {
      console.error("Error fetching payments:", error);
      toast.error("Failed to fetch payments");
    } finally {
      setLoading(false);
    }
  }, [selectedGender]);

  useEffect(() => {
    const savedGender = localStorage.getItem("adminGenderPreference") as Gender;
    if (savedGender) {
      setSelectedGender(savedGender);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "admin") {
      fetchPayments();
    }
  }, [status, session, selectedGender, fetchPayments]);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.user.role !== "admin") {
    redirect("/login");
  }

  const handleApprove = async () => {
    if (!selectedPayment) return;

    setProcessing(true);
    try {
      const response = await fetch(`/api/payments/${selectedPayment.payment_id}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVED" }),
      });

      if (response.ok) {
        toast.success("Payment approved successfully!");
        fetchPayments();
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
      setSelectedPayment(null);
    }
  };

  const handleReject = async () => {
    if (!selectedPayment) return;

    setProcessing(true);
    try {
      const response = await fetch(`/api/payments/${selectedPayment.payment_id}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REJECTED", remarks: rejectReason }),
      });

      if (response.ok) {
        toast.success("Payment rejected");
        fetchPayments();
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
      setSelectedPayment(null);
      setRejectReason("");
    }
  };

  const filtered = payments
    .filter((p) =>
      p.student.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.student.student_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.payment_reference.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .filter((p) => statusFilter === "all" || p.payment_status === statusFilter);

  const stats = {
    pending: payments.filter((p) => p.payment_status === "PENDING").length,
    approved: payments.filter((p) => p.payment_status === "APPROVED").length,
    rejected: payments.filter((p) => p.payment_status === "REJECTED").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Verification</h1>
          <p className="text-muted-foreground">
            Verify and approve {selectedGender === "MALE" ? "Male" : "Female"} MPH student payments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchPayments} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <GenderToggle
            selectedGender={selectedGender}
            onGenderChange={handleGenderChange}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-amber-50 rounded-lg">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-green-50 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.approved}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-red-50 rounded-lg">
                <XCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.rejected}</p>
                <p className="text-sm text-muted-foreground">Rejected</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, ID, or reference..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                if (filtered.length === 0) {
                  toast.error("No data to export");
                  return;
                }
                exportToCSV(
                  filtered,
                  `payments_${selectedGender.toLowerCase()}_${new Date().toISOString().split("T")[0]}`,
                  [
                    { key: "payment_reference", header: "Reference" },
                    { key: "student", header: "Student Name", formatter: (v) => (v as { student_name: string }).student_name },
                    { key: "student", header: "Student ID", formatter: (v) => (v as { student_id: string }).student_id },
                    { key: "payment_amount", header: "Amount (RM)", formatter: (v) => formatCurrencyForExport(v as number) },
                    { key: "tng_account_name", header: "TNG Account", formatter: (v) => String(v || "N/A") },
                    { key: "tng_payment_time", header: "TNG Time", formatter: (v) => String(v || "N/A") },
                    { key: "membership", header: "Type", formatter: (v) => (v as { membershipType: { type_name: string } }).membershipType.type_name },
                    { key: "payment_status", header: "Status" },
                    { key: "created_at", header: "Date", formatter: (v) => formatDateTimeForExport(v as string) },
                  ]
                );
                toast.success("Export completed");
              }}
            >
              <Download className="h-4 w-4 mr-2" />Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">All Payments</CardTitle>
          <CardDescription>
            {filtered.length} payments found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    <th className="pb-3 pr-4">Student</th>
                    <th className="pb-3 pr-4">Reference</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">TNG Account</th>
                    <th className="pb-3 pr-4">Payment Time</th>
                    <th className="pb-3 pr-4">Request Type</th>
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((payment) => (
                    <tr key={payment.payment_id} className="border-b hover:bg-gray-50">
                      <td className="py-4 pr-4">
                        <div>
                          <p className="font-medium">{payment.student.student_name}</p>
                          <p className="text-sm text-muted-foreground">{payment.student.student_id}</p>
                        </div>
                      </td>
                      <td className="py-4 pr-4 font-mono text-sm">{payment.payment_reference}</td>
                      <td className="py-4 pr-4">
                        <span className="font-semibold text-green-600">
                          RM {Number(payment.payment_amount).toFixed(2)}
                        </span>
                      </td>
                      <td className="py-4 pr-4">{payment.tng_account_name || "-"}</td>
                      <td className="py-4 pr-4 font-mono">{payment.tng_payment_time || "-"}</td>
                      <td className="py-4 pr-4">{payment.membership.membershipType.type_name}</td>
                      <td className="py-4 pr-4 text-sm">
                        {format(new Date(payment.created_at), "dd MMM yyyy, HH:mm")}
                      </td>
                      <td className="py-4 pr-4">
                        <StatusBadge type="payment" status={payment.payment_status} />
                      </td>
                      <td className="py-4">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedPayment(payment);
                              setDialogType("view");
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {payment.payment_status === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => {
                                  setSelectedPayment(payment);
                                  setDialogType("approve");
                                }}
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setSelectedPayment(payment);
                                  setDialogType("reject");
                                  setRejectReason("");
                                }}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No payments found</div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Details Dialog */}
      <Dialog open={dialogType === "view"} onOpenChange={() => setDialogType(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogDescription>Complete payment information</DialogDescription>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-muted-foreground">Student Name</p><p className="font-medium">{selectedPayment.student.student_name}</p></div>
                <div><p className="text-muted-foreground">Student ID</p><p className="font-medium">{selectedPayment.student.student_id}</p></div>
                <div><p className="text-muted-foreground">Reference</p><p className="font-medium font-mono">{selectedPayment.payment_reference}</p></div>
                <div><p className="text-muted-foreground">Amount</p><p className="font-medium text-green-600">RM {Number(selectedPayment.payment_amount).toFixed(2)}</p></div>
                <div><p className="text-muted-foreground">TNG Account Name</p><p className="font-medium">{selectedPayment.tng_account_name || "N/A"}</p></div>
                <div><p className="text-muted-foreground">TNG Payment Time</p><p className="font-medium">{selectedPayment.tng_payment_time || "N/A"}</p></div>
                <div><p className="text-muted-foreground">Request Type</p><p className="font-medium">{selectedPayment.membership.membershipType.type_name}</p></div>
                <div><p className="text-muted-foreground">Status</p><StatusBadge type="payment" status={selectedPayment.payment_status} /></div>
                <div className="col-span-2"><p className="text-muted-foreground">Submitted</p><p className="font-medium">{format(new Date(selectedPayment.created_at), "dd MMM yyyy, HH:mm:ss")}</p></div>
              </div>
              {selectedPayment.paymentValidation && (
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium mb-2">Validation Info</p>
                  <div className="text-sm space-y-1">
                    <p><span className="text-muted-foreground">Status:</span> {selectedPayment.paymentValidation.validation_status}</p>
                    <p><span className="text-muted-foreground">Date:</span> {format(new Date(selectedPayment.paymentValidation.validated_at), "dd MMM yyyy, HH:mm")}</p>
                    {selectedPayment.paymentValidation.remarks && (
                      <p><span className="text-muted-foreground">Remarks:</span> {selectedPayment.paymentValidation.remarks}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <Dialog open={dialogType === "approve"} onOpenChange={() => !processing && setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Approval</DialogTitle>
            <DialogDescription>Please review the details before approving. This will activate the student&apos;s membership.</DialogDescription>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-muted-foreground">Student</p><p className="font-medium">{selectedPayment.student.student_name}</p></div>
                <div><p className="text-muted-foreground">Amount</p><p className="font-bold text-green-600">RM {Number(selectedPayment.payment_amount).toFixed(2)}</p></div>
                <div><p className="text-muted-foreground">TNG Account</p><p className="font-medium">{selectedPayment.tng_account_name || "N/A"}</p></div>
                <div><p className="text-muted-foreground">Payment Time</p><p className="font-medium">{selectedPayment.tng_payment_time || "N/A"}</p></div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800"><span className="font-medium">Important:</span> Please verify the payment in your TNG app before approving.</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={processing}>Cancel</Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={handleApprove} disabled={processing}>
              {processing ? "Processing..." : "Confirm Approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={dialogType === "reject"} onOpenChange={() => !processing && setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Payment</DialogTitle>
            <DialogDescription>Please provide a reason for rejection. The student will be notified.</DialogDescription>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4 py-4">
              <div className="text-sm">
                <p><span className="text-muted-foreground">Student:</span> {selectedPayment.student.student_name} ({selectedPayment.student.student_id})</p>
                <p><span className="text-muted-foreground">Amount:</span> RM {Number(selectedPayment.payment_amount).toFixed(2)}</p>
              </div>
              <Textarea
                placeholder="Enter rejection reason (required)..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={processing}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={processing || !rejectReason.trim()}>
              {processing ? "Processing..." : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
