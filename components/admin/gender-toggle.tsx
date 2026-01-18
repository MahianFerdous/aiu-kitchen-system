"use client";

import { cn } from "@/lib/utils";
import { User } from "lucide-react";
import { Gender } from "@/types";

interface GenderToggleProps {
  selectedGender: Gender;
  onGenderChange: (gender: Gender) => void;
}

export function GenderToggle({ selectedGender, onGenderChange }: GenderToggleProps) {
  return (
    <div className="inline-flex rounded-lg border bg-white p-1 shadow-sm">
      <button
        onClick={() => onGenderChange("MALE")}
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
          selectedGender === "MALE"
            ? "bg-blue-500 text-white shadow-sm"
            : "text-gray-600 hover:bg-gray-50"
        )}
      >
        <User className="h-4 w-4" />
        Male MPH
      </button>
      <button
        onClick={() => onGenderChange("FEMALE")}
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
          selectedGender === "FEMALE"
            ? "bg-pink-600 text-white shadow-sm"
            : "text-gray-600 hover:bg-gray-50"
        )}
      >
        <User className="h-4 w-4" />
        Female MPH
      </button>
    </div>
  );
}
