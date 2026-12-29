import type { UserRole } from "@/constants/roles";

export interface User {
  id: string;
  role: UserRole;
}