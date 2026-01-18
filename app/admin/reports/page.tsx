"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GenderToggle } from "@/components/admin/gender-toggle";
import { Gender } from "@/types";
import { BarChart3, Download, Users, CreditCard, Refrigerator, TrendingUp, Calendar, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { downloadFile } from "@/lib/utils/export";

interface Stats {
  totalStudents: number;
  activeMembers: number;
  pendingPayments: number;
  fridgesAvailable: number;
  fridgesFull: number;
  fridgesMaintenance: number;
  kitchenCapacity: {
    filled: number;
    maximum: number;
  };
  fridgeCapacity: {
    filled: number;
    maximum: number;
  };
}

interface MembershipStats {
  active: number;
  pending: number;
  expired: number;
}

interface PaymentStats {
  pending: number;
  approved: number;
  rejected: number;
  totalAmount: number;
}

export default function AdminReportsPage() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [reportType, setReportType] = useState("monthly");
  const [stats, setStats] = useState<Stats | null>(null);
  const [membershipStats, setMembershipStats] = useState<MembershipStats | null>(null);
  const [paymentStats, setPaymentStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch stats
      const statsResponse = await fetch(`/api/stats?gender=${selectedGender}`);
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
      }

      // Fetch memberships for stats
      const membershipsResponse = await fetch(`/api/memberships?gender=${selectedGender}`);
      if (membershipsResponse.ok) {
        const memberships = await membershipsResponse.json();
        setMembershipStats({
          active: memberships.filter((m: { membership_status: string }) => m.membership_status === "ACTIVE").length,
          pending: memberships.filter((m: { membership_status: string }) => m.membership_status === "PENDING").length,
          expired: memberships.filter((m: { membership_status: string }) => m.membership_status === "EXPIRED").length,
        });
      }

      // Fetch payments for stats
      const paymentsResponse = await fetch(`/api/payments?gender=${selectedGender}`);
      if (paymentsResponse.ok) {
        const payments = await paymentsResponse.json();
        const approvedPayments = payments.filter((p: { payment_status: string }) => p.payment_status === "APPROVED");
        setPaymentStats({
          pending: payments.filter((p: { payment_status: string }) => p.payment_status === "PENDING").length,
          approved: approvedPayments.length,
          rejected: payments.filter((p: { payment_status: string }) => p.payment_status === "REJECTED").length,
          totalAmount: approvedPayments.reduce((sum: number, p: { payment_amount: number }) => sum + Number(p.payment_amount), 0),
        });
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to fetch report data");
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
      fetchData();
    }
  }, [status, session, selectedGender, fetchData]);

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender);
    localStorage.setItem("adminGenderPreference", gender);
  };

  if (status === "loading") {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const netGrowth = membershipStats ? membershipStats.active - membershipStats.expired : 0;
  const fridgeOccupancy = stats?.fridgeCapacity ? Math.round((stats.fridgeCapacity.filled / stats.fridgeCapacity.maximum) * 100) : 0;
  const kitchenOccupancy = stats?.kitchenCapacity ? Math.round((stats.kitchenCapacity.filled / stats.kitchenCapacity.maximum) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-muted-foreground">{selectedGender === "MALE" ? "Male" : "Female"} MPH statistics and reports</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <GenderToggle selectedGender={selectedGender} onGenderChange={handleGenderChange} />
        </div>
      </div>

      <div className="flex gap-4">
        <Select value={reportType} onValueChange={setReportType}>
          <SelectTrigger className="w-[200px]">
            <Calendar className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">Monthly Report</SelectItem>
            <SelectItem value="semester">Semester Report</SelectItem>
            <SelectItem value="yearly">Yearly Report</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          onClick={() => {
            if (!stats || !membershipStats || !paymentStats) {
              toast.error("No data to export");
              return;
            }
            const reportContent = `
AIU Kitchen System - ${selectedGender === "MALE" ? "Male" : "Female"} MPH Report
Generated: ${new Date().toLocaleString()}
Report Type: ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}

=== OVERVIEW ===
Total Students: ${stats.totalStudents}
Active Members: ${stats.activeMembers}
Pending Payments: ${stats.pendingPayments}

=== MEMBERSHIP SUMMARY ===
Active Memberships: ${membershipStats.active}
Pending Memberships: ${membershipStats.pending}
Expired Memberships: ${membershipStats.expired}
Net Active: ${membershipStats.active - membershipStats.expired}

=== PAYMENT SUMMARY ===
Pending: ${paymentStats.pending}
Approved: ${paymentStats.approved}
Rejected: ${paymentStats.rejected}
Total Revenue Collected: RM ${paymentStats.totalAmount.toFixed(2)}

=== CAPACITY STATUS ===
Kitchen Capacity: ${stats.kitchenCapacity.filled}/${stats.kitchenCapacity.maximum} (${kitchenOccupancy}%)
Fridge Capacity: ${stats.fridgeCapacity.filled}/${stats.fridgeCapacity.maximum} (${fridgeOccupancy}%)
Fridges Available: ${stats.fridgesAvailable}
Fridges Full: ${stats.fridgesFull}
Fridges Under Maintenance: ${stats.fridgesMaintenance}
            `.trim();

            downloadFile(
              reportContent,
              `report_${selectedGender.toLowerCase()}_${reportType}_${new Date().toISOString().split("T")[0]}.txt`,
              "text/plain;charset=utf-8;"
            );
            toast.success("Report exported");
          }}
        >
          <Download className="h-4 w-4 mr-2" />Export Report
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            if (!stats || !membershipStats || !paymentStats) {
              toast.error("No data to export");
              return;
            }
            const csvContent = [
              "Metric,Value",
              `Total Students,${stats.totalStudents}`,
              `Active Members,${stats.activeMembers}`,
              `Pending Payments,${stats.pendingPayments}`,
              `Active Memberships,${membershipStats.active}`,
              `Pending Memberships,${membershipStats.pending}`,
              `Expired Memberships,${membershipStats.expired}`,
              `Payments Pending,${paymentStats.pending}`,
              `Payments Approved,${paymentStats.approved}`,
              `Payments Rejected,${paymentStats.rejected}`,
              `Total Revenue (RM),${paymentStats.totalAmount.toFixed(2)}`,
              `Kitchen Occupancy (%),${kitchenOccupancy}`,
              `Fridge Occupancy (%),${fridgeOccupancy}`,
              `Fridges Available,${stats.fridgesAvailable}`,
              `Fridges Full,${stats.fridgesFull}`,
              `Fridges Maintenance,${stats.fridgesMaintenance}`,
            ].join("\n");

            downloadFile(
              csvContent,
              `report_${selectedGender.toLowerCase()}_${reportType}_${new Date().toISOString().split("T")[0]}.csv`,
              "text/csv;charset=utf-8;"
            );
            toast.success("CSV exported");
          }}
        >
          <Download className="h-4 w-4 mr-2" />Export CSV
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-blue-50 rounded-lg"><Users className="h-5 w-5 text-blue-600" /></div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalStudents || 0}</p>
                    <p className="text-sm text-muted-foreground">Total Students</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-green-50 rounded-lg"><CreditCard className="h-5 w-5 text-green-600" /></div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.activeMembers || 0}</p>
                    <p className="text-sm text-muted-foreground">Active Members</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-purple-50 rounded-lg"><TrendingUp className="h-5 w-5 text-purple-600" /></div>
                  <div>
                    <p className="text-2xl font-bold">RM {paymentStats?.totalAmount?.toFixed(0) || 0}</p>
                    <p className="text-sm text-muted-foreground">Total Revenue</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-amber-50 rounded-lg"><Refrigerator className="h-5 w-5 text-amber-600" /></div>
                  <div>
                    <p className="text-2xl font-bold">{fridgeOccupancy}%</p>
                    <p className="text-sm text-muted-foreground">Fridge Occupancy</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Membership Summary</CardTitle><CardDescription>Current status overview</CardDescription></CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <span className="font-medium text-green-800">Active Memberships</span>
                    <span className="font-bold text-green-600">{membershipStats?.active || 0}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                    <span className="font-medium text-amber-800">Pending Memberships</span>
                    <span className="font-bold text-amber-600">{membershipStats?.pending || 0}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <span className="font-medium text-red-800">Expired Memberships</span>
                    <span className="font-bold text-red-600">{membershipStats?.expired || 0}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <span className="font-medium text-purple-800">Net Active</span>
                    <span className={`font-bold ${netGrowth >= 0 ? "text-purple-600" : "text-red-600"}`}>
                      {netGrowth >= 0 ? "+" : ""}{netGrowth}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Capacity Overview</CardTitle><CardDescription>Kitchen and fridge usage</CardDescription></CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Kitchen Capacity</span>
                      <span className="text-muted-foreground">
                        {stats?.kitchenCapacity?.filled || 0} / {stats?.kitchenCapacity?.maximum || 0} ({kitchenOccupancy}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${kitchenOccupancy > 90 ? "bg-red-600" : kitchenOccupancy > 70 ? "bg-amber-500" : "bg-green-600"}`}
                        style={{ width: `${kitchenOccupancy}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Fridge Capacity</span>
                      <span className="text-muted-foreground">
                        {stats?.fridgeCapacity?.filled || 0} / {stats?.fridgeCapacity?.maximum || 0} ({fridgeOccupancy}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${fridgeOccupancy > 90 ? "bg-red-600" : fridgeOccupancy > 70 ? "bg-amber-500" : "bg-blue-600"}`}
                        style={{ width: `${fridgeOccupancy}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 pt-4">
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">{stats?.fridgesAvailable || 0}</p>
                      <p className="text-xs text-muted-foreground">Available</p>
                    </div>
                    <div className="text-center p-3 bg-red-50 rounded-lg">
                      <p className="text-2xl font-bold text-red-600">{stats?.fridgesFull || 0}</p>
                      <p className="text-xs text-muted-foreground">Full</p>
                    </div>
                    <div className="text-center p-3 bg-gray-100 rounded-lg">
                      <p className="text-2xl font-bold text-gray-600">{stats?.fridgesMaintenance || 0}</p>
                      <p className="text-xs text-muted-foreground">Maintenance</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Payment Summary</CardTitle><CardDescription>Payment verification overview</CardDescription></CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="p-4 bg-amber-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-amber-600">{paymentStats?.pending || 0}</p>
                  <p className="text-sm text-muted-foreground mt-1">Pending</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-green-600">{paymentStats?.approved || 0}</p>
                  <p className="text-sm text-muted-foreground mt-1">Approved</p>
                </div>
                <div className="p-4 bg-red-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-red-600">{paymentStats?.rejected || 0}</p>
                  <p className="text-sm text-muted-foreground mt-1">Rejected</p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-purple-600">RM {paymentStats?.totalAmount?.toFixed(2) || "0.00"}</p>
                  <p className="text-sm text-muted-foreground mt-1">Total Collected</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Quick Stats</CardTitle><CardDescription>Summary of pending actions</CardDescription></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <th className="pb-3 pr-4">Metric</th>
                      <th className="pb-3 pr-4">Value</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="py-3 pr-4">Pending Payment Approvals</td>
                      <td className="py-3 pr-4 font-medium">{stats?.pendingPayments || 0}</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${(stats?.pendingPayments || 0) > 0 ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                          {(stats?.pendingPayments || 0) > 0 ? "Action Required" : "All Clear"}
                        </span>
                      </td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 pr-4">Fridges Under Maintenance</td>
                      <td className="py-3 pr-4 font-medium">{stats?.fridgesMaintenance || 0}</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${(stats?.fridgesMaintenance || 0) > 0 ? "bg-gray-100 text-gray-800" : "bg-green-100 text-green-800"}`}>
                          {(stats?.fridgesMaintenance || 0) > 0 ? "In Progress" : "All Operational"}
                        </span>
                      </td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 pr-4">Kitchen Capacity Status</td>
                      <td className="py-3 pr-4 font-medium">{kitchenOccupancy}%</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${kitchenOccupancy > 90 ? "bg-red-100 text-red-800" : kitchenOccupancy > 70 ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                          {kitchenOccupancy > 90 ? "Near Full" : kitchenOccupancy > 70 ? "High Usage" : "Normal"}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-4">Fridge Capacity Status</td>
                      <td className="py-3 pr-4 font-medium">{fridgeOccupancy}%</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${fridgeOccupancy > 90 ? "bg-red-100 text-red-800" : fridgeOccupancy > 70 ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                          {fridgeOccupancy > 90 ? "Near Full" : fridgeOccupancy > 70 ? "High Usage" : "Normal"}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
