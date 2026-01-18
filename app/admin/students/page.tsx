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
import { Search, Filter, Download, Eye, MoreHorizontal, RefreshCw } from "lucide-react";
import { exportToCSV, formatCurrencyForExport } from "@/lib/utils/export";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface Student {
  student_id: string;
  student_name: string;
  student_email: string;
  student_phone: string | null;
  student_status: string;
  student_type: string;
  gender: string;
  memberships: Array<{
    membership_status: string;
    membership_fee: number;
    start_date: string | null;
    end_date: string | null;
  }>;
  fridgeMembers: Array<{
    slots_taken: number;
    fridgeGroup: {
      fridge: {
        fridge_number: string;
      };
    };
  }>;
}

export default function AdminStudentsPage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/students?gender=${selectedGender}`);
      if (response.ok) {
        const data = await response.json();
        setStudents(data);
      }
    } catch (error) {
      console.error("Error fetching students:", error);
    } finally {
      setLoading(false);
    }
  }, [selectedGender]);

  useEffect(() => {
    const saved = localStorage.getItem("adminGenderPreference") as Gender;
    if (saved) setSelectedGender(saved);
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      fetchStudents();
    }
  }, [status, selectedGender, fetchStudents]);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const getStudentMembershipStatus = (student: Student) => {
    const activeMembership = student.memberships.find(m => m.membership_status === "ACTIVE");
    if (activeMembership) return "ACTIVE";
    const pendingMembership = student.memberships.find(m => m.membership_status === "PENDING");
    if (pendingMembership) return "PENDING";
    return "INACTIVE";
  };

  const getStudentPaymentInfo = (student: Student) => {
    const latestMembership = student.memberships[0];
    if (!latestMembership) return { amount: 0, status: null };
    return {
      amount: Number(latestMembership.membership_fee),
      status: latestMembership.membership_status
    };
  };

  const getFridgeInfo = (student: Student) => {
    const fridgeMember = student.fridgeMembers[0];
    if (!fridgeMember) return null;
    return `${fridgeMember.fridgeGroup.fridge.fridge_number}-S${fridgeMember.slots_taken}`;
  };

  const filtered = students
    .filter((s) => s.student_name.toLowerCase().includes(searchQuery.toLowerCase()) || s.student_id.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((s) => {
      if (statusFilter === "all") return true;
      return getStudentMembershipStatus(s) === statusFilter;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-muted-foreground">Manage {selectedGender === "MALE" ? "Male" : "Female"} MPH students</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchStudents} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <GenderToggle selectedGender={selectedGender} onGenderChange={handleGenderChange} />
        </div>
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
                <SelectItem value="INACTIVE">Inactive</SelectItem>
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
                  filtered.map(s => ({
                    ...s,
                    membershipStatus: getStudentMembershipStatus(s),
                    paymentAmount: getStudentPaymentInfo(s).amount,
                    fridgeSlot: getFridgeInfo(s) || "None"
                  })),
                  `students_${selectedGender.toLowerCase()}_${new Date().toISOString().split("T")[0]}`,
                  [
                    { key: "student_name", header: "Student Name" },
                    { key: "student_id", header: "Student ID" },
                    { key: "student_email", header: "Email" },
                    { key: "student_phone", header: "Phone", formatter: (v) => String(v || "N/A") },
                    { key: "student_type", header: "Type" },
                    { key: "membershipStatus", header: "Status" },
                    { key: "paymentAmount", header: "Payment (RM)", formatter: (v) => formatCurrencyForExport(v as number) },
                    { key: "fridgeSlot", header: "Fridge Slot" },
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
        <CardHeader>
          <CardTitle>Student List</CardTitle>
          <CardDescription>{filtered.length} students found</CardDescription>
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
                    <th className="pb-3 pr-4">Student Name</th>
                    <th className="pb-3 pr-4">Student ID</th>
                    <th className="pb-3 pr-4">Type</th>
                    <th className="pb-3 pr-4">Fridge Slot</th>
                    <th className="pb-3 pr-4">Payment Amount</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((student) => {
                    const paymentInfo = getStudentPaymentInfo(student);
                    const membershipStatus = getStudentMembershipStatus(student);
                    const fridgeInfo = getFridgeInfo(student);

                    return (
                      <tr key={student.student_id} className="border-b hover:bg-gray-50">
                        <td className="py-4 pr-4">
                          <div>
                            <p className="font-medium">{student.student_name}</p>
                            <p className="text-xs text-muted-foreground">{student.student_email}</p>
                          </div>
                        </td>
                        <td className="py-4 pr-4 text-muted-foreground">{student.student_id}</td>
                        <td className="py-4 pr-4 text-sm">{student.student_type}</td>
                        <td className="py-4 pr-4">{fridgeInfo || <span className="text-muted-foreground">None</span>}</td>
                        <td className="py-4 pr-4">
                          {paymentInfo.amount > 0 ? (
                            <span className={paymentInfo.status === "ACTIVE" ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                              RM {paymentInfo.amount.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="py-4 pr-4"><StatusBadge type="membership" status={membershipStatus} /></td>
                        <td className="py-4">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setSelectedStudent(student)}>
                                <Eye className="h-4 w-4 mr-2" />View Details
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && <div className="text-center py-8 text-muted-foreground">No students found</div>}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Student Details Dialog */}
      <Dialog open={!!selectedStudent} onOpenChange={() => setSelectedStudent(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
            <DialogDescription>Detailed information about the student</DialogDescription>
          </DialogHeader>
          {selectedStudent && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-muted-foreground">Name</p><p className="font-medium">{selectedStudent.student_name}</p></div>
                <div><p className="text-muted-foreground">Student ID</p><p className="font-medium">{selectedStudent.student_id}</p></div>
                <div><p className="text-muted-foreground">Email</p><p className="font-medium">{selectedStudent.student_email}</p></div>
                <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{selectedStudent.student_phone || "N/A"}</p></div>
                <div><p className="text-muted-foreground">Type</p><p className="font-medium">{selectedStudent.student_type}</p></div>
                <div><p className="text-muted-foreground">Gender</p><p className="font-medium">{selectedStudent.gender}</p></div>
                <div><p className="text-muted-foreground">Status</p><StatusBadge type="membership" status={getStudentMembershipStatus(selectedStudent)} /></div>
                <div><p className="text-muted-foreground">Fridge</p><p className="font-medium">{getFridgeInfo(selectedStudent) || "None"}</p></div>
              </div>
              {selectedStudent.memberships[0] && (
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium mb-2">Latest Membership</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground">Fee:</span> RM {Number(selectedStudent.memberships[0].membership_fee).toFixed(2)}</div>
                    <div><span className="text-muted-foreground">Status:</span> {selectedStudent.memberships[0].membership_status}</div>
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
