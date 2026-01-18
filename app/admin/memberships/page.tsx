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
import { format } from "date-fns";
import { Search, Filter, Download, CreditCard, Clock, CheckCircle, RefreshCw, XCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { exportToCSV, formatDateForExport, formatCurrencyForExport } from "@/lib/utils/export";

interface Membership {
  membership_id: string;
  membership_fee: number;
  membership_status: string;
  membership_duration: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  student: {
    student_id: string;
    student_name: string;
    gender: string;
  };
  membershipType: {
    type_name: string;
    type_fee: number;
    type_duration: number;
  };
  payments: Array<{
    payment_id: string;
    payment_status: string;
    payment_amount: number;
    created_at: string;
  }>;
}

export default function AdminMembershipsPage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMembership, setSelectedMembership] = useState<Membership | null>(null);

  const fetchMemberships = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/memberships?gender=${selectedGender}`);
      if (response.ok) {
        const data = await response.json();
        setMemberships(data);
      } else {
        toast.error("Failed to fetch memberships");
      }
    } catch (error) {
      console.error("Error fetching memberships:", error);
      toast.error("Failed to fetch memberships");
    } finally {
      setLoading(false);
    }
  }, [selectedGender]);

  useEffect(() => {
    const saved = localStorage.getItem("adminGenderPreference") as Gender;
    if (saved) setSelectedGender(saved);
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "admin") {
      fetchMemberships();
    }
  }, [status, session, selectedGender, fetchMemberships]);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const filtered = memberships
    .filter((m) => m.student.student_name.toLowerCase().includes(searchQuery.toLowerCase()) || m.student.student_id.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((m) => statusFilter === "all" || m.membership_status === statusFilter);

  const stats = {
    total: memberships.length,
    active: memberships.filter((m) => m.membership_status === "ACTIVE").length,
    pending: memberships.filter((m) => m.membership_status === "PENDING").length,
    expired: memberships.filter((m) => m.membership_status === "EXPIRED").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Memberships</h1>
          <p className="text-muted-foreground">Manage {selectedGender === "MALE" ? "Male" : "Female"} MPH memberships</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchMemberships} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <GenderToggle selectedGender={selectedGender} onGenderChange={handleGenderChange} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-blue-50 rounded-lg"><CreditCard className="h-5 w-5 text-blue-600" /></div><div><p className="text-2xl font-bold">{stats.total}</p><p className="text-sm text-muted-foreground">Total</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-green-50 rounded-lg"><CheckCircle className="h-5 w-5 text-green-600" /></div><div><p className="text-2xl font-bold">{stats.active}</p><p className="text-sm text-muted-foreground">Active</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-amber-50 rounded-lg"><Clock className="h-5 w-5 text-amber-600" /></div><div><p className="text-2xl font-bold">{stats.pending}</p><p className="text-sm text-muted-foreground">Pending</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-4"><div className="p-2 bg-red-50 rounded-lg"><XCircle className="h-5 w-5 text-red-600" /></div><div><p className="text-2xl font-bold">{stats.expired}</p><p className="text-sm text-muted-foreground">Expired</p></div></div></CardContent></Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name or ID..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]"><Filter className="h-4 w-4 mr-2" /><SelectValue placeholder="Filter" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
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
                  `memberships_${selectedGender.toLowerCase()}_${new Date().toISOString().split("T")[0]}`,
                  [
                    { key: "student", header: "Student Name", formatter: (v) => (v as { student_name: string }).student_name },
                    { key: "student", header: "Student ID", formatter: (v) => (v as { student_id: string }).student_id },
                    { key: "membershipType", header: "Type", formatter: (v) => (v as { type_name: string }).type_name },
                    { key: "membership_fee", header: "Fee (RM)", formatter: (v) => formatCurrencyForExport(v as number) },
                    { key: "membership_status", header: "Status" },
                    { key: "start_date", header: "Start Date", formatter: (v) => formatDateForExport(v as string) },
                    { key: "end_date", header: "End Date", formatter: (v) => formatDateForExport(v as string) },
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

      <Card>
        <CardHeader><CardTitle>Membership List</CardTitle><CardDescription>{filtered.length} memberships found</CardDescription></CardHeader>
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
                    <th className="pb-3 pr-4">Type</th>
                    <th className="pb-3 pr-4">Start Date</th>
                    <th className="pb-3 pr-4">End Date</th>
                    <th className="pb-3 pr-4">Fee</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => (
                    <tr key={m.membership_id} className="border-b hover:bg-gray-50">
                      <td className="py-4 pr-4"><div><p className="font-medium">{m.student.student_name}</p><p className="text-sm text-muted-foreground">{m.student.student_id}</p></div></td>
                      <td className="py-4 pr-4">{m.membershipType.type_name}</td>
                      <td className="py-4 pr-4">{m.start_date ? format(new Date(m.start_date), "dd MMM yyyy") : "-"}</td>
                      <td className="py-4 pr-4">{m.end_date ? format(new Date(m.end_date), "dd MMM yyyy") : "-"}</td>
                      <td className="py-4 pr-4 font-medium">RM {Number(m.membership_fee).toFixed(2)}</td>
                      <td className="py-4 pr-4"><StatusBadge type="membership" status={m.membership_status} /></td>
                      <td className="py-4">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedMembership(m)}>
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && <div className="text-center py-8 text-muted-foreground">No memberships found</div>}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Membership Details Dialog */}
      <Dialog open={!!selectedMembership} onOpenChange={() => setSelectedMembership(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Membership Details</DialogTitle>
            <DialogDescription>Detailed information about this membership</DialogDescription>
          </DialogHeader>
          {selectedMembership && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-muted-foreground">Student Name</p><p className="font-medium">{selectedMembership.student.student_name}</p></div>
                <div><p className="text-muted-foreground">Student ID</p><p className="font-medium">{selectedMembership.student.student_id}</p></div>
                <div><p className="text-muted-foreground">Membership Type</p><p className="font-medium">{selectedMembership.membershipType.type_name}</p></div>
                <div><p className="text-muted-foreground">Duration</p><p className="font-medium">{selectedMembership.membership_duration} days</p></div>
                <div><p className="text-muted-foreground">Fee</p><p className="font-medium text-green-600">RM {Number(selectedMembership.membership_fee).toFixed(2)}</p></div>
                <div><p className="text-muted-foreground">Status</p><StatusBadge type="membership" status={selectedMembership.membership_status} /></div>
                <div><p className="text-muted-foreground">Start Date</p><p className="font-medium">{selectedMembership.start_date ? format(new Date(selectedMembership.start_date), "dd MMM yyyy") : "Not started"}</p></div>
                <div><p className="text-muted-foreground">End Date</p><p className="font-medium">{selectedMembership.end_date ? format(new Date(selectedMembership.end_date), "dd MMM yyyy") : "N/A"}</p></div>
                <div className="col-span-2"><p className="text-muted-foreground">Created</p><p className="font-medium">{format(new Date(selectedMembership.created_at), "dd MMM yyyy, HH:mm")}</p></div>
              </div>
              {selectedMembership.payments.length > 0 && (
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium mb-2">Latest Payment</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground">Amount:</span> RM {Number(selectedMembership.payments[0].payment_amount).toFixed(2)}</div>
                    <div><span className="text-muted-foreground">Status:</span> {selectedMembership.payments[0].payment_status}</div>
                    <div className="col-span-2"><span className="text-muted-foreground">Date:</span> {format(new Date(selectedMembership.payments[0].created_at), "dd MMM yyyy, HH:mm")}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
