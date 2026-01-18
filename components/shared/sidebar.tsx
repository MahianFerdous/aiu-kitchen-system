"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  CreditCard,
  Wallet,
  Refrigerator,
  IdCard,
  User,
  Users,
  ClipboardList,
  Wrench,
  Bell,
  BarChart3,
  Settings,
} from "lucide-react";
import { STUDENT_NAV_ITEMS, ADMIN_NAV_ITEMS } from "@/lib/constants/config";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  CreditCard,
  Wallet,
  Refrigerator,
  IdCard,
  User,
  Users,
  ClipboardList,
  Wrench,
  Bell,
  BarChart3,
  Settings,
};

interface SidebarProps {
  isAdmin?: boolean;
  className?: string;
}

export function Sidebar({ isAdmin = false, className }: SidebarProps) {
  const pathname = usePathname();
  const navItems = isAdmin ? ADMIN_NAV_ITEMS : STUDENT_NAV_ITEMS;
  const basePath = isAdmin ? "/admin" : "";

  return (
    <aside className={cn("flex flex-col h-full bg-white border-r", className)}>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = iconMap[item.icon] || LayoutDashboard;
          const href = `${basePath}${item.href}`;
          const isActive = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-blue-50 text-blue-900"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <Icon className={cn("h-5 w-5", isActive && "text-blue-600")} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
