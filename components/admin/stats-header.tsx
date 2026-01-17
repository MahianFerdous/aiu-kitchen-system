"use client";

import { cn } from "@/lib/utils";
import { Users, Refrigerator, Clock, Wrench } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { DashboardStats } from "@/types";

interface StatsHeaderProps {
  stats: DashboardStats;
  gender: "MALE" | "FEMALE";
}

export function StatsHeader({ stats, gender }: StatsHeaderProps) {
  const getCapacityColor = (filled: number, max: number) => {
    const percentage = (filled / max) * 100;
    if (percentage >= 95) return "text-red-600";
    if (percentage >= 80) return "text-orange-600";
    return "text-green-600";
  };

  const genderColor = gender === "MALE" ? "border-blue-500" : "border-pink-600";

  const statItems = [
    {
      label: "Kitchen Slots",
      filled: stats.kitchenCapacity.filled,
      max: stats.kitchenCapacity.maximum,
      icon: Users,
      showCapacity: true,
    },
    {
      label: "Fridge Slots",
      filled: stats.fridgeCapacity.filled,
      max: stats.fridgeCapacity.maximum,
      icon: Refrigerator,
      showCapacity: true,
    },
    {
      label: "Pending Requests",
      value: stats.pendingPayments,
      icon: Clock,
      color: "text-amber-600",
    },
    {
      label: "Under Maintenance",
      value: stats.fridgesMaintenance,
      suffix: "fridges",
      icon: Wrench,
      color: "text-gray-600",
    },
  ];

  return (
    <div className={cn("border-t-4 rounded-lg", genderColor)}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
        {statItems.map((item, index) => (
          <Card key={index} className="border-0 shadow-none bg-gray-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white">
                  <item.icon className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  {item.showCapacity ? (
                    <p className="text-lg font-bold">
                      <span
                        className={getCapacityColor(item.filled!, item.max!)}
                      >
                        {item.filled}
                      </span>
                      <span className="text-gray-400"> / {item.max}</span>
                    </p>
                  ) : (
                    <p className={cn("text-lg font-bold", item.color)}>
                      {item.value}
                      {item.suffix && (
                        <span className="text-sm font-normal text-muted-foreground ml-1">
                          {item.suffix}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
