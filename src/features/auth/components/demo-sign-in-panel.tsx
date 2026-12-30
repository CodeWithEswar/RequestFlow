"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { useDemoSignIn } from "@/features/auth/hooks/use-auth";

const accounts = [
  { id: "creator", role: "Creator", description: "Create and submit requests." },
  { id: "reviewer", role: "Reviewer", description: "Review and resolve requests." },
] as const;

export function DemoSignInPanel() {
  const signIn = useDemoSignIn();
  const [selected, setSelected] = useState<(typeof accounts)[number]>(accounts[0]);
  const busy = signIn.isPending || signIn.isSuccess;

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        if (!busy) signIn.mutate(selected.id);
      }}
    >
      <fieldset disabled={busy}>
        <legend className="sr-only">Demo account</legend>
        {accounts.map(account => (
          <label className="rf-account" key={account.id}>
            <AppIcon name={account.id} size={22} />
            <span>
              <strong>Demo {account.role}</strong>
              {account.description}
            </span>
            <input
              type="radio"
              name="account"
              value={account.id}
              checked={selected.id === account.id}
              onChange={() => {
                if (signIn.isError) signIn.reset();
                setSelected(account);
              }}
            />
          </label>
        ))}
      </fieldset>
      <button type="submit" className="rf-btn rf-primary" disabled={busy} aria-busy={busy} aria-live="polite">
        {busy ? `Signing in as ${selected.role}…` : `Continue as ${selected.role}`}
        <HugeiconsIcon icon={ArrowRight02Icon} size={17} aria-hidden />
      </button>
      {signIn.isError && <p role="alert">{signIn.error.message}</p>}
    </form>
  );
}
