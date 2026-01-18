"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { differenceInDays, isPast, addDays } from "date-fns";
import { Clock, AlertTriangle } from "lucide-react";
import { GRACE_PERIOD_DAYS } from "@/lib/constants/pricing";

interface CountdownProps {
  expiryDate: Date;
  onExpired?: () => void;
}

export function SubscriptionCountdown({ expiryDate, onExpired }: CountdownProps) {
  const [daysRemaining, setDaysRemaining] = useState<number>(0);
  const [isGracePeriod, setIsGracePeriod] = useState(false);
  const [graceDaysLeft, setGraceDaysLeft] = useState(0);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const calculateDays = () => {
      const today = new Date();
      const expiry = new Date(expiryDate);
      const graceEnd = addDays(expiry, GRACE_PERIOD_DAYS);

      if (isPast(graceEnd)) {
        setIsExpired(true);
        setIsGracePeriod(false);
        setDaysRemaining(0);
        onExpired?.();
      } else if (isPast(expiry)) {
        setIsGracePeriod(true);
        setGraceDaysLeft(differenceInDays(graceEnd, today));
        setDaysRemaining(0);
      } else {
        const days = differenceInDays(expiry, today);
        setDaysRemaining(days);
        setIsGracePeriod(false);
        setIsExpired(false);
      }
    };

    calculateDays();
    const interval = setInterval(calculateDays, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [expiryDate, onExpired]);

  if (isExpired) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
        <AlertTriangle className="h-5 w-5 text-red-600" />
        <div>
          <p className="font-semibold text-red-700">EXPIRED</p>
          <p className="text-sm text-red-600">Renew now to continue access</p>
        </div>
      </div>
    );
  }

  if (isGracePeriod) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg animate-pulse">
        <AlertTriangle className="h-5 w-5 text-red-600" />
        <div>
          <p className="font-semibold text-red-700">GRACE PERIOD</p>
          <p className="text-sm text-red-600">
            {graceDaysLeft} day{graceDaysLeft !== 1 && "s"} left to renew
          </p>
        </div>
      </div>
    );
  }

  const getStateStyles = () => {
    if (daysRemaining <= 3) {
      return {
        container: "bg-red-50 border-red-200",
        text: "text-red-700",
        subtext: "text-red-600",
        icon: "text-red-600",
        animate: true,
      };
    }
    if (daysRemaining <= 7) {
      return {
        container: "bg-orange-50 border-orange-200",
        text: "text-orange-700",
        subtext: "text-orange-600",
        icon: "text-orange-600",
        animate: false,
      };
    }
    return {
      container: "bg-green-50 border-green-200",
      text: "text-green-700",
      subtext: "text-green-600",
      icon: "text-green-600",
      animate: false,
    };
  };

  const styles = getStateStyles();

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-lg border",
        styles.container,
        styles.animate && "animate-pulse"
      )}
    >
      <Clock className={cn("h-5 w-5", styles.icon)} />
      <div>
        <p className={cn("font-semibold", styles.text)}>
          {daysRemaining} day{daysRemaining !== 1 && "s"} remaining
        </p>
        <p className={cn("text-sm", styles.subtext)}>
          {daysRemaining <= 3
            ? "Renew soon to avoid interruption"
            : daysRemaining <= 7
            ? "Consider renewing your membership"
            : "Your membership is active"}
        </p>
      </div>
    </div>
  );
}
