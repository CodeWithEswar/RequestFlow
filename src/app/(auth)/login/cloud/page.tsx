import type { Metadata } from "next";
import { LoginScreen } from "@/features/auth/components/login-screen";

export const metadata: Metadata = {
  title: "Cloud sign in",
};

export default function CloudLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <LoginScreen workspace="cloud" searchParams={searchParams} />;
}
