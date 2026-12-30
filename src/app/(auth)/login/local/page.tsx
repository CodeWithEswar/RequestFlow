import type { Metadata } from "next";
import { LoginScreen } from "@/features/auth/components/login-screen";

export const metadata: Metadata = {
  title: "Local demo sign in",
};

export default function LocalLoginPage() {
  return <LoginScreen workspace="local" />;
}
