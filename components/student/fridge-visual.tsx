"use client";

import { cn } from "@/lib/utils";
import { FridgeSlot } from "@/types";

interface FridgeVisualProps {
  fridgeNumber: string;
  slots: FridgeSlot[];
  onSlotClick?: (slotNumber: number) => void;
  selectable?: boolean;
  selectedSlots?: number[];
}

export function FridgeVisual({
  fridgeNumber,
  slots,
  onSlotClick,
  selectable = false,
  selectedSlots = [],
}: FridgeVisualProps) {
  const getSlotStyles = (slot: FridgeSlot) => {
    const isSelected = selectedSlots.includes(slot.slotNumber);

    const baseStyles =
      "relative flex flex-col items-center justify-center p-2 rounded-lg border-2 transition-all";

    if (isSelected) {
      return cn(baseStyles, "bg-blue-100 border-blue-500 ring-2 ring-blue-300");
    }

    switch (slot.status) {
      case "AVAILABLE":
        return cn(
          baseStyles,
          "bg-green-50 border-green-300",
          selectable && "hover:bg-green-100 hover:border-green-400 cursor-pointer"
        );
      case "TAKEN":
        return cn(baseStyles, "bg-red-50 border-red-300");
      case "MINE":
        return cn(baseStyles, "bg-blue-50 border-blue-400");
      case "MAINTENANCE":
        return cn(
          baseStyles,
          "bg-gray-100 border-gray-300",
          "bg-stripes"
        );
      default:
        return baseStyles;
    }
  };

  const getStatusColor = (status: FridgeSlot["status"]) => {
    switch (status) {
      case "AVAILABLE":
        return "text-green-700";
      case "TAKEN":
        return "text-red-700";
      case "MINE":
        return "text-blue-700";
      case "MAINTENANCE":
        return "text-gray-500";
      default:
        return "text-gray-700";
    }
  };

  const handleSlotClick = (slot: FridgeSlot) => {
    if (selectable && slot.status === "AVAILABLE" && onSlotClick) {
      onSlotClick(slot.slotNumber);
    }
  };

  // Arrange slots in 2x2 grid
  const topRow = slots.filter((s) => s.slotNumber <= 2);
  const bottomRow = slots.filter((s) => s.slotNumber > 2);

  return (
    <div className="w-[200px]">
      {/* Fridge container */}
      <div className="bg-gray-200 rounded-xl p-3 shadow-lg">
        {/* Fridge number */}
        <div className="text-center mb-2">
          <span className="text-sm font-bold text-gray-700">{fridgeNumber}</span>
        </div>

        {/* Fridge body */}
        <div className="bg-white rounded-lg p-2 space-y-2">
          {/* Top row (S1, S2) */}
          <div className="grid grid-cols-2 gap-2">
            {topRow.map((slot) => (
              <div
                key={slot.slotNumber}
                className={getSlotStyles(slot)}
                onClick={() => handleSlotClick(slot)}
              >
                <span className="text-xs font-semibold text-gray-500">
                  S{slot.slotNumber}
                </span>
                <span className={cn("text-xs font-medium", getStatusColor(slot.status))}>
                  {slot.status === "TAKEN" && slot.studentName
                    ? slot.studentName.split(" ")[0]
                    : slot.status === "MINE"
                    ? "Mine"
                    : slot.status === "MAINTENANCE"
                    ? "N/A"
                    : "Free"}
                </span>
              </div>
            ))}
          </div>

          {/* Bottom row (S3, S4) */}
          <div className="grid grid-cols-2 gap-2">
            {bottomRow.map((slot) => (
              <div
                key={slot.slotNumber}
                className={getSlotStyles(slot)}
                onClick={() => handleSlotClick(slot)}
              >
                <span className="text-xs font-semibold text-gray-500">
                  S{slot.slotNumber}
                </span>
                <span className={cn("text-xs font-medium", getStatusColor(slot.status))}>
                  {slot.status === "TAKEN" && slot.studentName
                    ? slot.studentName.split(" ")[0]
                    : slot.status === "MINE"
                    ? "Mine"
                    : slot.status === "MAINTENANCE"
                    ? "N/A"
                    : "Free"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Fridge handle */}
        <div className="flex justify-center mt-2">
          <div className="w-12 h-2 bg-gray-400 rounded-full" />
        </div>
      </div>

      {/* Legend */}
      {selectable && (
        <div className="mt-3 flex flex-wrap gap-2 justify-center text-xs">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-50 border border-green-300 rounded" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-red-50 border border-red-300 rounded" />
            <span>Taken</span>
          </div>
        </div>
      )}
    </div>
  );
}
