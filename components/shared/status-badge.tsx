"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { STATUS_COLORS, STATUS_LABELS } from "@/lib/constants/status";

type StatusType = "membership" | "payment" | "fridge" | "student";

interface StatusBadgeProps {
  type: StatusType;
  status: string;
  className?: string;
}

export function StatusBadge({ type, status, className }: StatusBadgeProps) {
  const colors = STATUS_COLORS[type] as Record<string, string>;
  const labels = STATUS_LABELS[type] as Record<string, string>;

  const colorClass = colors[status] || "bg-gray-100 text-gray-800";
  const label = labels[status] || status;

  return (
    <Badge
      variant="outline"
      className={cn("font-medium", colorClass, className)}
    >
      {label}
    </Badge>
  );
}
