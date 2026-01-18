export const STATUS_COLORS = {
  membership: {
    PENDING: "bg-amber-100 text-amber-800 border-amber-200",
    ACTIVE: "bg-green-100 text-green-800 border-green-200",
    EXPIRED: "bg-red-100 text-red-800 border-red-200",
    CANCELLED: "bg-gray-100 text-gray-800 border-gray-200",
  },
  payment: {
    PENDING: "bg-amber-100 text-amber-800 border-amber-200",
    APPROVED: "bg-green-100 text-green-800 border-green-200",
    REJECTED: "bg-red-100 text-red-800 border-red-200",
  },
  fridge: {
    AVAILABLE: "bg-green-100 text-green-800 border-green-200",
    FULL: "bg-red-100 text-red-800 border-red-200",
    MAINTENANCE: "bg-gray-100 text-gray-800 border-gray-200",
  },
  student: {
    ACTIVE: "bg-green-100 text-green-800 border-green-200",
    INACTIVE: "bg-gray-100 text-gray-800 border-gray-200",
    SUSPENDED: "bg-red-100 text-red-800 border-red-200",
  },
} as const;

export const STATUS_LABELS = {
  membership: {
    PENDING: "Pending",
    ACTIVE: "Active",
    EXPIRED: "Expired",
    CANCELLED: "Cancelled",
  },
  payment: {
    PENDING: "Pending",
    APPROVED: "Approved",
    REJECTED: "Rejected",
  },
  fridge: {
    AVAILABLE: "Available",
    FULL: "Full",
    MAINTENANCE: "Under Maintenance",
  },
  student: {
    ACTIVE: "Active",
    INACTIVE: "Inactive",
    SUSPENDED: "Suspended",
  },
} as const;
