"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { DemoSignInPanel } from "@/features/auth/components/demo-sign-in-panel";
import type { AuthMode } from "@/config/auth.public";
import { appConfig } from "@/config/app.config";

interface LoginCardProps {
  mode: AuthMode;
  nextPath?: string;
}

export function LoginCard({ mode, nextPath }: LoginCardProps) {
  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border bg-muted font-semibold tracking-tight lg:hidden">
          RF
        </div>
        <div className="space-y-1.5">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Welcome to {appConfig.name}
          </CardTitle>
          <CardDescription>
            {mode === "supabase"
              ? "Sign in with Google to access your request management workspace."
              : "Choose a seeded local identity to evaluate RequestFlow."}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {mode === "supabase" ? (
          <>
            <GoogleSignInButton nextPath={nextPath} />
            <p className="text-center text-xs text-muted-foreground">
              Protected by Supabase Authentication
            </p>
          </>
        ) : (
          <DemoSignInPanel />
        )}
      </CardContent>
    </Card>
  );
}
