"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { SubscriptionCountdown } from "@/components/student/subscription-countdown";
import { Clock, CreditCard, ArrowRight, History, AlertCircle } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

interface Membership {
  membership_id: string;
  membership_status: string;
  membership_fee: number;
  start_date: string;
  end_date: string;
  membershipType: {
    type_name: string;
    type_duration: number;
  };
}

export default function MembershipPage() {
  const { data: session, status } = useSession();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMemberships = async () => {
      try {
        const response = await fetch("/api/memberships/my", { credentials: "include" });
        if (response.ok) {
          const data = await response.json();
          setMemberships(data);
        }
      } catch (error) {
        console.error("Error fetching memberships:", error);
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchMemberships();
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

  // Find active or most recent membership
  const currentMembership = memberships.find(m => m.membership_status === "ACTIVE") ||
    memberships.find(m => m.membership_status === "PENDING") ||
    memberships[0];

  const membershipHistory = memberships.filter(m =>
    m.membership_id !== currentMembership?.membership_id
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Membership</h1>
        <p className="text-muted-foreground">Manage your kitchen membership</p>
      </div>

      {/* Current Membership */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Current Membership</CardTitle>
              <CardDescription>Your active membership details</CardDescription>
            </div>
            {currentMembership && (
              <StatusBadge type="membership" status={currentMembership.membership_status} />
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {currentMembership ? (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-muted-foreground">Type</p>
                  <p className="font-semibold">{currentMembership.membershipType.type_name}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-muted-foreground">Start Date</p>
                  <p className="font-semibold">
                    {currentMembership.start_date
                      ? format(new Date(currentMembership.start_date), "dd MMM yyyy")
                      : "Pending"}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-muted-foreground">End Date</p>
                  <p className="font-semibold">
                    {currentMembership.end_date
                      ? format(new Date(currentMembership.end_date), "dd MMM yyyy")
                      : "Pending"}
                  </p>
                </div>
              </div>

              {currentMembership.membership_status === "ACTIVE" && currentMembership.end_date && (
                <SubscriptionCountdown expiryDate={new Date(currentMembership.end_date)} />
              )}

              {currentMembership.membership_status === "PENDING" && (
                <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="font-medium text-amber-800">Payment Pending</p>
                    <p className="text-sm text-amber-700">
                      Your membership will be activated after payment verification.
                    </p>
                  </div>
                </div>
              )}

              <Link href="/membership/renew">
                <Button className="w-full">
                  <CreditCard className="mr-2 h-4 w-4" />
                  {currentMembership.membership_status === "ACTIVE" ? "Renew" : "Pay Now"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </>
          ) : (
            <div className="text-center py-8">
              <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No active membership</p>
              <Link href="/membership/renew">
                <Button>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Get Membership
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Membership History */}
      {membershipHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="h-5 w-5" />
              Membership History
            </CardTitle>
            <CardDescription>Your previous membership records</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {membershipHistory.map((membership) => (
                <div
                  key={membership.membership_id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-gray-50 rounded-lg">
                      <Clock className="h-5 w-5 text-gray-500" />
                    </div>
                    <div>
                      <p className="font-medium">{membership.membershipType.type_name} Membership</p>
                      <p className="text-sm text-muted-foreground">
                        {membership.start_date && membership.end_date
                          ? `${format(new Date(membership.start_date), "dd MMM")} - ${format(new Date(membership.end_date), "dd MMM yyyy")}`
                          : "Dates not available"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">RM {Number(membership.membership_fee).toFixed(2)}</p>
                    <StatusBadge type="membership" status={membership.membership_status} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
