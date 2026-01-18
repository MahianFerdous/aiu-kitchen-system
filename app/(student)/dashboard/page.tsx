"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DigitalCard3D } from "@/components/student/digital-card-3d";
import { SubscriptionCountdown } from "@/components/student/subscription-countdown";
import { StatusBadge } from "@/components/shared/status-badge";
import { CreditCard, Wallet, Refrigerator, ArrowRight, Bell, AlertCircle } from "lucide-react";
import Link from "next/link";

interface DashboardData {
  membership: {
    membership_id: string;
    status: string;
    type: string;
    start_date: string;
    end_date: string;
    fee: number;
  } | null;
  fridge: {
    fridge_number: string;
    slots_taken: number;
    location: string;
  } | null;
  announcements: {
    id: string;
    title: string;
    content: string;
    type: string;
    created_at: string;
  }[];
  pendingPayments: number;
}

export default function StudentDashboard() {
  const { data: session, status } = useSession();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch("/api/student/dashboard", { credentials: "include" });
        if (response.ok) {
          const data = await response.json();
          setDashboardData(data);
        }
      } catch (error) {
        console.error("Error fetching dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchDashboard();
    }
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

  const quickActions = [
    {
      id: "renew",
      title: "Renew Membership",
      description: "Extend your kitchen access",
      href: "/membership/renew",
      icon: CreditCard,
      color: "bg-blue-50 text-blue-600",
    },
    {
      id: "payments",
      title: "View Payments",
      description: "Check payment history",
      href: "/payments",
      icon: Wallet,
      color: "bg-green-50 text-green-600",
    },
    {
      id: "fridge",
      title: "Apply for Fridge",
      description: "Get fridge slot allocation",
      href: "/fridge/apply",
      icon: Refrigerator,
      color: "bg-purple-50 text-purple-600",
    },
  ];

  const membershipStatus = dashboardData?.membership?.status || "INACTIVE";
  const expiryDate = dashboardData?.membership?.end_date
    ? new Date(dashboardData.membership.end_date)
    : null;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {session.user.name?.split(" ")[0]}!
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s an overview of your kitchen membership
        </p>
      </div>

      {/* Announcements Banner */}
      {dashboardData?.announcements && dashboardData.announcements.length > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-center gap-3 py-4">
            <Bell className="h-5 w-5 text-amber-600" />
            <p className="text-sm text-amber-800">
              <span className="font-medium">Announcement:</span>{" "}
              {dashboardData.announcements[0].content}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Pending Payments Alert */}
      {dashboardData?.pendingPayments && dashboardData.pendingPayments > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertCircle className="h-5 w-5 text-blue-600" />
            <p className="text-sm text-blue-800">
              <span className="font-medium">
                You have {dashboardData.pendingPayments} pending payment(s)
              </span>{" "}
              awaiting verification.
            </p>
            <Link href="/payments" className="ml-auto">
              <Button size="sm" variant="outline">
                View Payments
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Main Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Digital Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Your Membership Card</CardTitle>
            <CardDescription>Tap to flip and see QR code</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <DigitalCard3D
              studentId={session.user.id}
              studentName={session.user.name || "Student"}
              gender={(session.user.gender as "MALE" | "FEMALE") || "MALE"}
              membershipStatus={membershipStatus as "ACTIVE" | "PENDING" | "EXPIRED" | "INACTIVE"}
              expiryDate={expiryDate || new Date()}
              cookingSlot="General Access"
              fridgeInfo={
                dashboardData?.fridge
                  ? {
                      fridgeNumber: dashboardData.fridge.fridge_number,
                      slotsTaken: dashboardData.fridge.slots_taken,
                    }
                  : undefined
              }
            />
          </CardContent>
        </Card>

        {/* Membership Status */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Membership Status</CardTitle>
                <StatusBadge
                  type="membership"
                  status={membershipStatus}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {dashboardData?.membership ? (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Type</span>
                    <span className="font-medium">{dashboardData.membership.type}</span>
                  </div>
                  {membershipStatus === "PENDING" && (
                    <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <AlertCircle className="h-5 w-5 text-amber-600" />
                      <div>
                        <p className="font-semibold text-amber-700">Payment Pending</p>
                        <p className="text-sm text-amber-600">Awaiting payment verification</p>
                      </div>
                    </div>
                  )}
                  {membershipStatus === "ACTIVE" && expiryDate && (
                    <SubscriptionCountdown expiryDate={expiryDate} />
                  )}
                  <Link href={membershipStatus === "PENDING" ? "/payments" : "/membership/renew"}>
                    <Button className="w-full">
                      {membershipStatus === "PENDING" ? "View Payments" : "Renew Membership"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-4">No active membership</p>
                  <Link href="/membership/renew">
                    <Button className="w-full">
                      Get Membership
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fridge Info */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Fridge Allocation</CardTitle>
            </CardHeader>
            <CardContent>
              {dashboardData?.fridge ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{dashboardData.fridge.fridge_number}</p>
                    <p className="text-sm text-muted-foreground">
                      {dashboardData.fridge.slots_taken} slot
                      {dashboardData.fridge.slots_taken > 1 && "s"} allocated
                    </p>
                  </div>
                  <Link href="/fridge">
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">No fridge allocated</p>
                  <Link href="/fridge/apply">
                    <Button variant="outline" size="sm">
                      Apply Now
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {quickActions.map((action) => (
            <Link key={action.id} href={action.href}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <CardContent className="flex items-start gap-4 pt-6">
                  <div className={`p-2 rounded-lg ${action.color}`}>
                    <action.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">{action.title}</h3>
                    <p className="text-sm text-muted-foreground">{action.description}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
