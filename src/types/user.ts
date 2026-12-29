import type { UserRole } from "@/constants/roles";

export interface User {
  id: string;
  role: UserRole;
}

export interface SerializedUser extends User {
  name: string;
  email: string;
  avatarUrl: string | null;
  authSource: "supabase" | "demo";
  createdAt: string;
  updatedAt: string;
}
