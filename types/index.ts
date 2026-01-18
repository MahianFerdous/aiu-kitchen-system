export type Gender = "MALE" | "FEMALE";
export type StudentType = "FOUNDATION" | "UNDERGRADUATE" | "MASTER";
export type StudentStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export type MembershipStatus = "PENDING" | "ACTIVE" | "EXPIRED" | "CANCELLED";
export type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ValidationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type FridgeStatus = "AVAILABLE" | "FULL" | "MAINTENANCE";
export type MemberAccessStatus = "ACTIVE" | "INACTIVE";

export interface Student {
  student_id: string;
  student_name: string;
  student_email: string;
  student_phone?: string;
  student_status: StudentStatus;
  student_type: StudentType;
  gender: Gender;
  created_at: Date;
  updated_at: Date;
}

export interface Membership {
  membership_id: string;
  membership_fee: number;
  membership_duration: number;
  membership_status: MembershipStatus;
  start_date?: Date;
  end_date?: Date;
  student_id: string;
  membership_type_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface MembershipType {
  membership_type_id: string;
  type_name: string;
  type_duration: number;
  type_fee: number;
  description?: string;
}

export interface Payment {
  payment_id: string;
  payment_date: Date;
  payment_amount: number;
  payment_status: PaymentStatus;
  payment_reference: string;
  tng_account_name?: string;
  tng_payment_time?: string;
  student_id: string;
  membership_id: string;
  payment_method_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface Fridge {
  fridge_id: string;
  fridge_number: string;
  fridge_capacity: number;
  fridge_status: FridgeStatus;
  fridge_location: string;
  gender: Gender;
}

export interface FridgeGroup {
  group_id: string;
  group_number: string;
  group_name: string;
  group_max_member: number;
  fridge_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface FridgeMember {
  member_id: string;
  member_access_status: MemberAccessStatus;
  member_join_date: Date;
  is_leader: boolean;
  slots_taken: number;
  group_id: string;
  student_id: string;
}

export interface Admin {
  admin_id: string;
  admin_name: string;
  admin_email: string;
  admin_role: string;
  created_at: Date;
  updated_at: Date;
}

export interface Announcement {
  announcement_id: string;
  announcement_title: string;
  announcement_body: string;
  announcement_type: string;
  target_gender?: Gender;
  target_fridge_id?: string;
  start_date: Date;
  end_date?: Date;
  is_active: boolean;
  admin_id: string;
  created_at: Date;
}

export interface FridgeSlot {
  slotNumber: number;
  status: "AVAILABLE" | "TAKEN" | "MINE" | "MAINTENANCE";
  studentName?: string;
  studentId?: string;
}

export interface DashboardStats {
  totalStudents: number;
  activeMembers: number;
  pendingPayments: number;
  fridgesAvailable: number;
  fridgesFull: number;
  fridgesMaintenance: number;
  kitchenCapacity: {
    filled: number;
    maximum: number;
  };
  fridgeCapacity: {
    filled: number;
    maximum: number;
  };
}
