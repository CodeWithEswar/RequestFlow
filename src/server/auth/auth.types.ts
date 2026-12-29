import type { UserRole } from "@/constants/roles";
import type { WorkspaceType } from "@/types/workspace";

export type AuthSource = "supabase" | "demo";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: UserRole;
  authSource: AuthSource;
  workspace?: WorkspaceType;
}

export interface VerifiedExternalIdentity {
  authUserId: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
}
