"use client";

import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DigitalCard3D } from "@/components/student/digital-card-3d";
import { StatusBadge } from "@/components/shared/status-badge";
import { QrCode, Download, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDays, format } from "date-fns";

export default function DigitalCardPage() {
  const { data: session, status } = useSession();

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

  // Demo data
  const cardData = {
    membershipStatus: "ACTIVE" as const,
    expiryDate: addDays(new Date(), 15),
    cookingSlot: "Slot 2",
    fridgeInfo: {
      fridgeNumber: "F-M01",
      slotsTaken: 2,
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Digital Card</h1>
        <p className="text-muted-foreground">Your digital membership card</p>
      </div>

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
              membershipStatus={cardData.membershipStatus}
              expiryDate={cardData.expiryDate}
              cookingSlot={cardData.cookingSlot}
              fridgeInfo={cardData.fridgeInfo}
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
                <StatusBadge type="membership" status={cardData.membershipStatus} />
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
                <span className="text-muted-foreground">Valid Until</span>
                <span className="font-medium">
                  {format(cardData.expiryDate, "dd MMM yyyy")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Cooking Slot</span>
                <span>{cardData.cookingSlot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Fridge</span>
                <span>
                  {cardData.fridgeInfo.fridgeNumber} ({cardData.fridgeInfo.slotsTaken} slots)
                </span>
              </div>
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
              <Button variant="outline" className="w-full">
                <Download className="mr-2 h-4 w-4" />
                Download QR Code
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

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
