export const APP_CONFIG = {
  name: "AIU Kitchen Renewal System",
  shortName: "AIU Kitchen",
  description: "Kitchen Membership Renewal System for Albukhary International University",
} as const;

export const MPH_CONFIG = {
  MALE: {
    name: "Male MPH",
    kitchenCapacity: 80,
    fridgeCapacity: 60,
    color: "blue",
    bgClass: "bg-blue-500",
    textClass: "text-blue-500",
    borderClass: "border-blue-500",
  },
  FEMALE: {
    name: "Female MPH",
    kitchenCapacity: 80,
    fridgeCapacity: 60,
    color: "pink",
    bgClass: "bg-pink-600",
    textClass: "text-pink-600",
    borderClass: "border-pink-600",
  },
} as const;

export const STUDENT_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/membership", label: "Membership", icon: "CreditCard" },
  { href: "/payments", label: "Payments", icon: "Wallet" },
  { href: "/fridge", label: "Fridge", icon: "Refrigerator" },
  { href: "/card", label: "Digital Card", icon: "IdCard" },
  { href: "/profile", label: "Profile", icon: "User" },
] as const;

export const ADMIN_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/students", label: "Students", icon: "Users" },
  { href: "/memberships", label: "Memberships", icon: "CreditCard" },
  { href: "/payments", label: "Payments", icon: "Wallet" },
  { href: "/fridges", label: "Fridges", icon: "Refrigerator" },
  { href: "/requests", label: "Requests", icon: "ClipboardList" },
  { href: "/maintenance", label: "Maintenance", icon: "Wrench" },
  { href: "/announcements", label: "Announcements", icon: "Bell" },
  { href: "/reports", label: "Reports", icon: "BarChart3" },
  { href: "/settings", label: "Settings", icon: "Settings" },
] as const;

export const PAGINATION = {
  defaultPageSize: 20,
  pageSizeOptions: [10, 20, 50, 100],
} as const;
