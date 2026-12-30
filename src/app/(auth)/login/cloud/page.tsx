import { LoginScreen } from "@/features/auth/components/login-screen";

export default function CloudLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <LoginScreen workspace="cloud" searchParams={searchParams} />;
}
