"use client";

import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DigitalCard3D } from "@/components/student/digital-card-3d";
import { StatusBadge } from "@/components/shared/status-badge";
import { QrCode, Download, Info, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { toast } from "sonner";

interface DashboardData {
  membership: {
    membership_id: string;
    status: "PENDING" | "ACTIVE" | "EXPIRED" | "CANCELLED";
    type: string;
    start_date: string | null;
    end_date: string | null;
    fee: string;
  } | null;
  fridge: {
    fridge_number: string;
    slots_taken: number;
    location: string;
  } | null;
  announcements: Array<{
    id: string;
    title: string;
    content: string;
    type: string;
    created_at: string;
  }>;
  pendingPayments: number;
}

export default function DigitalCardPage() {
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "student") {
      fetchDashboardData();
    }
  }, [status, session]);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch("/api/student/dashboard", {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        toast.error("Failed to load card data");
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to load card data");
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.user.role !== "student") {
    redirect("/login");
  }

  const membershipStatus = dashboardData?.membership?.status || "EXPIRED";
  const expiryDate = dashboardData?.membership?.end_date
    ? new Date(dashboardData.membership.end_date)
    : null;
  const fridgeInfo = dashboardData?.fridge
    ? {
        fridgeNumber: dashboardData.fridge.fridge_number,
        slotsTaken: dashboardData.fridge.slots_taken,
      }
    : undefined;

  const handleDownloadQR = () => {
    // Create a canvas with the QR data
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 200;
    canvas.height = 200;

    // Simple QR code simulation - in production you'd use a proper QR library
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 200, 200);
    ctx.fillStyle = "#000000";
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("AIU Kitchen", 100, 90);
    ctx.fillText(session.user.id, 100, 110);
    ctx.fillText(membershipStatus, 100, 130);

    // Download
    const link = document.createElement("a");
    link.download = `aiu-kitchen-card-${session.user.id}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast.success("QR Code downloaded");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Digital Card</h1>
        <p className="text-muted-foreground">Your digital membership card</p>
      </div>

      {!dashboardData?.membership ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <AlertCircle className="h-8 w-8 text-amber-600" />
              <div>
                <p className="font-medium text-amber-800">No Active Membership</p>
                <p className="text-sm text-amber-700">
                  You need an active membership to view your digital card.
                  Please apply for a membership to get started.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Card Display */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Membership Card</CardTitle>
              <CardDescription>Tap the card to flip and see QR code</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center py-8">
              <DigitalCard3D
                studentId={session.user.id}
                studentName={session.user.name || "Student"}
                gender={(session.user.gender as "MALE" | "FEMALE") || "MALE"}
                membershipStatus={membershipStatus}
                expiryDate={expiryDate || new Date()}
                cookingSlot={dashboardData.membership.type}
                fridgeInfo={fridgeInfo}
              />
            </CardContent>
          </Card>

          {/* Card Details */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Card Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Status</span>
                  <StatusBadge type="membership" status={membershipStatus} />
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Student ID</span>
                  <span className="font-mono">{session.user.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium">{session.user.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">MPH</span>
                  <span>{session.user.gender === "FEMALE" ? "Female" : "Male"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Membership Type</span>
                  <span className="font-medium">{dashboardData.membership.type}</span>
                </div>
                {expiryDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Valid Until</span>
                    <span className="font-medium">
                      {format(expiryDate, "dd MMM yyyy")}
                    </span>
                  </div>
                )}
                {fridgeInfo && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fridge</span>
                    <span>
                      {fridgeInfo.fridgeNumber} ({fridgeInfo.slotsTaken} slot
                      {fridgeInfo.slotsTaken > 1 ? "s" : ""})
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <QrCode className="h-5 w-5" />
                  QR Code
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  The QR code on the back of your card can be scanned for quick verification.
                </p>
                <Button variant="outline" className="w-full" onClick={handleDownloadQR}>
                  <Download className="mr-2 h-4 w-4" />
                  Download QR Code
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* How to Use */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Info className="h-5 w-5" />
            How to Use Your Card
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="font-semibold mb-2">1. Kitchen Access</div>
              <p className="text-sm text-muted-foreground">
                Show your digital card at the kitchen entrance for access verification.
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="font-semibold mb-2">2. QR Verification</div>
              <p className="text-sm text-muted-foreground">
                Staff can scan your QR code to verify your membership status instantly.
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="font-semibold mb-2">3. Fridge Access</div>
              <p className="text-sm text-muted-foreground">
                Your card shows your assigned fridge number and slot allocation.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
