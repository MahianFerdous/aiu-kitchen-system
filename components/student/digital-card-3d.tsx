"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Wifi, QrCode } from "lucide-react";
import { format } from "date-fns";

interface DigitalCardProps {
  studentId: string;
  studentName: string;
  gender: "MALE" | "FEMALE";
  membershipStatus: "ACTIVE" | "EXPIRED" | "PENDING";
  expiryDate: Date;
  cookingSlot?: string;
  fridgeInfo?: {
    fridgeNumber: string;
    slotsTaken: number;
  };
}

export function DigitalCard3D({
  studentId,
  studentName,
  gender,
  membershipStatus,
  expiryDate,
  cookingSlot,
  fridgeInfo,
}: DigitalCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const gradientClass =
    gender === "MALE"
      ? "from-blue-600 via-blue-700 to-blue-900"
      : "from-pink-500 via-pink-600 to-pink-800";

  const statusColors = {
    ACTIVE: "bg-green-400",
    EXPIRED: "bg-red-400",
    PENDING: "bg-amber-400",
  };

  return (
    <div
      className="perspective-1000 w-[340px] h-[200px] cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        className={cn(
          "relative w-full h-full transition-transform duration-700 transform-style-3d",
          isFlipped && "rotate-y-180"
        )}
        style={{
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* Front of card */}
        <div
          className={cn(
            "absolute w-full h-full rounded-2xl p-5 text-white shadow-2xl",
            "bg-gradient-to-br",
            gradientClass,
            "backface-hidden"
          )}
          style={{ backfaceVisibility: "hidden" }}
        >
          {/* NFC Icon */}
          <div className="absolute top-4 right-4">
            <Wifi className="h-6 w-6 opacity-80 rotate-90" />
          </div>

          {/* Logo */}
          <div className="absolute top-4 left-4">
            <div className="h-10 w-10 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center">
              <span className="font-bold text-sm">AIU</span>
            </div>
          </div>

          {/* Status indicator */}
          <div className="absolute top-4 right-14">
            <div
              className={cn(
                "h-3 w-3 rounded-full animate-pulse",
                statusColors[membershipStatus]
              )}
            />
          </div>

          {/* Card content */}
          <div className="mt-14 space-y-2">
            <p className="text-lg font-bold tracking-wide">{studentName}</p>
            <p className="text-sm opacity-80 font-mono">{studentId}</p>
          </div>

          {/* Bottom info */}
          <div className="absolute bottom-4 left-5 right-5 flex justify-between items-end">
            <div>
              <p className="text-xs opacity-60">MPH</p>
              <p className="text-sm font-medium">
                {gender === "MALE" ? "Male" : "Female"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs opacity-60">Valid Until</p>
              <p className="text-sm font-medium">
                {format(expiryDate, "MMM yyyy")}
              </p>
            </div>
          </div>

          {/* Badges */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            {cookingSlot && (
              <span className="px-2 py-0.5 bg-white/20 rounded text-xs">
                Slot {cookingSlot}
              </span>
            )}
            {fridgeInfo && (
              <span className="px-2 py-0.5 bg-white/20 rounded text-xs">
                {fridgeInfo.fridgeNumber} ({fridgeInfo.slotsTaken} slots)
              </span>
            )}
          </div>
        </div>

        {/* Back of card (QR Code side) */}
        <div
          className={cn(
            "absolute w-full h-full rounded-2xl p-5 text-white shadow-2xl",
            "bg-gradient-to-br",
            gradientClass,
            "rotate-y-180"
          )}
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <div className="flex flex-col items-center justify-center h-full">
            <div className="bg-white p-4 rounded-xl">
              <QrCode className="h-24 w-24 text-gray-800" />
            </div>
            <p className="mt-3 text-xs opacity-80">Scan for verification</p>
            <p className="text-sm font-mono mt-1">{studentId}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
