"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GenderToggle } from "@/components/admin/gender-toggle";
import { StatsHeader } from "@/components/admin/stats-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Gender, DashboardStats } from "@/types";
import {
  Users,
  CreditCard,
  Wallet,
  Clock,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

interface PendingPayment {
  payment_id: string;
  payment_amount: number;
  tng_payment_time: string | null;
  created_at: string;
  student: {
    student_id: string;
    student_name: string;
  };
  membership: {
    membershipType: {
      type_name: string;
    };
  };
}

interface SystemLog {
  log_id: string;
  log_action: string;
  log_timestamp: string;
}

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const [selectedGender, setSelectedGender] = useState<Gender>("MALE");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingPayments, setPendingPayments] = useState<PendingPayment[]>([]);
  const [recentLogs, setRecentLogs] = useState<SystemLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch stats and pending payments in parallel
      const [statsResponse, paymentsResponse] = await Promise.all([
        fetch(`/api/stats?gender=${selectedGender}`, { credentials: "include" }),
        fetch(`/api/payments?status=PENDING&gender=${selectedGender}`, { credentials: "include" }),
      ]);

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
      }

      if (paymentsResponse.ok) {
        const paymentsData = await paymentsResponse.json();
        setPendingPayments(paymentsData);
      }

    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [selectedGender]);

  // Load saved gender preference
  useEffect(() => {
    const savedGender = localStorage.getItem("adminGenderPreference") as Gender;
    if (savedGender) {
      setSelectedGender(savedGender);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "admin") {
      fetchDashboardData();
    }
  }, [status, session, selectedGender, fetchDashboardData]);

  // Save gender preference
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

  // Default stats while loading
  const displayStats: DashboardStats = stats || {
    totalStudents: 0,
    activeMembers: 0,
    pendingPayments: 0,
    fridgesAvailable: 0,
    fridgesFull: 0,
    fridgesMaintenance: 0,
    kitchenCapacity: { filled: 0, maximum: 80 },
    fridgeCapacity: { filled: 0, maximum: 60 },
  };

  // Format time ago
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  };

  return (
    <div className="space-y-6">
      {/* Header with Gender Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of {selectedGender === "MALE" ? "Male" : "Female"} MPH
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchDashboardData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <GenderToggle
            selectedGender={selectedGender}
            onGenderChange={handleGenderChange}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
        </div>
      ) : (
        <>
          {/* Stats Header */}
          <StatsHeader stats={displayStats} gender={selectedGender} />

          {/* Quick Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{displayStats.totalStudents}</p>
                    <p className="text-sm text-muted-foreground">Total Students</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-green-50 rounded-lg">
                    <CreditCard className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{displayStats.activeMembers}</p>
                    <p className="text-sm text-muted-foreground">Active Members</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-amber-50 rounded-lg">
                    <Clock className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{pendingPayments.length}</p>
                    <p className="text-sm text-muted-foreground">Pending Payments</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-purple-50 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {displayStats.totalStudents > 0
                        ? Math.round((displayStats.activeMembers / displayStats.totalStudents) * 100)
                        : 0}%
                    </p>
                    <p className="text-sm text-muted-foreground">Active Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Pending Payments */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Pending Payments</CardTitle>
                  <CardDescription>Payments awaiting verification</CardDescription>
                </div>
                <Link href="/admin/requests">
                  <Button variant="ghost" size="sm">
                    View All
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {pendingPayments.length > 0 ? (
                  <div className="space-y-4">
                    {pendingPayments.slice(0, 5).map((payment) => (
                      <div
                        key={payment.payment_id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p className="font-medium">{payment.student.student_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {payment.student.student_id} · {payment.tng_payment_time || "N/A"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">
                            RM {Number(payment.payment_amount).toFixed(2)}
                          </p>
                          <StatusBadge type="payment" status="PENDING" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Wallet className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No pending payments</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Activity / Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
                <CardDescription>Common administrative tasks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Link href="/admin/requests" className="block">
                    <div className="flex items-center gap-4 p-3 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors">
                      <Clock className="h-5 w-5 text-amber-600" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-amber-800">Review Pending Requests</p>
                        <p className="text-xs text-amber-600">{pendingPayments.length} payment{pendingPayments.length !== 1 ? "s" : ""} awaiting approval</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-amber-600" />
                    </div>
                  </Link>
                  <Link href="/admin/students" className="block">
                    <div className="flex items-center gap-4 p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
                      <Users className="h-5 w-5 text-blue-600" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-blue-800">Manage Students</p>
                        <p className="text-xs text-blue-600">{displayStats.totalStudents} registered students</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-blue-600" />
                    </div>
                  </Link>
                  <Link href="/admin/memberships" className="block">
                    <div className="flex items-center gap-4 p-3 bg-green-50 rounded-lg hover:bg-green-100 transition-colors">
                      <CreditCard className="h-5 w-5 text-green-600" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-800">View Memberships</p>
                        <p className="text-xs text-green-600">{displayStats.activeMembers} active memberships</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-green-600" />
                    </div>
                  </Link>
                  <Link href="/admin/reports" className="block">
                    <div className="flex items-center gap-4 p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors">
                      <TrendingUp className="h-5 w-5 text-purple-600" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-purple-800">View Reports</p>
                        <p className="text-xs text-purple-600">Statistics and analytics</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-purple-600" />
                    </div>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Alerts */}
          {pendingPayments.length > 5 && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="flex items-center gap-3 py-4">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-800">
                    High number of pending payments
                  </p>
                  <p className="text-sm text-amber-700">
                    There are {pendingPayments.length} payments waiting for verification.
                    Please review them at your earliest convenience.
                  </p>
                </div>
                <Link href="/admin/requests" className="ml-auto">
                  <Button size="sm" variant="outline">
                    Review Now
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
