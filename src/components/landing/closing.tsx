import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUp02Icon, GithubIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { Entry } from "./entry";
import { Network } from "./network";
import { docs, repository, setup } from "./links";

const questions = [
  ["What is RequestFlow?", "RequestFlow is a workspace for creating requests, reviewing submissions and tracking decisions."],
  ["How does the request workflow work?", "A Creator submits a draft. A Reviewer can then approve or reject it. The Creator can cancel a draft or a submission before a decision. Approval, rejection and cancellation are final."],
  ["What is the difference between Creator and Reviewer?", "Creators manage their own requests. Reviewers see the review queue and decide on submissions. Cloud roles are assigned on the server."],
  ["Can I try RequestFlow without Google authentication?", <>Yes. Try the <a href="#workflow">interactive demo</a> here or run the Local workspace on your computer with the included demo identities.</>],
  ["How are invalid transitions prevented?", <>The server checks permissions and the current status against the <a href={docs + "/workflow-engine.md"}>workflow rules</a>. A conflicting update cannot overwrite an existing decision.</>],
  ["Where is application data stored?", "Cloud uses Supabase PostgreSQL while Local uses a separate server-side SQLite database. The two workspaces do not sync. The demo on this page keeps its state in memory only."],
  ["Is the source code available?", <>Browse the <a href={repository}>RequestFlow repository</a> for the source code, tests and documentation.</>],
  ["How can I run RequestFlow locally?", <>Clone the repository, install dependencies with <code>npm install</code>, then run <code>npm run demo:setup</code> followed by <code>npm run demo:dev</code>. See the <a href={setup}>Local setup guide</a> for details.</>],
] as const;

export function FAQ() {
  return (
    <div className="rf-faq">
      {questions.map(([question, answer]) => (
        <details key={question} name="faq">
          <summary>{question}<HugeiconsIcon icon={PlusSignIcon} size={18} aria-hidden /></summary>
          <div><p>{answer}</p></div>
        </details>
      ))}
    </div>
  );
}

async function Year() {
  await connection();
  return new Date().getFullYear();
}

export function FinalCTA() {
  return (
    <section className="rf-final">
      <Network />
      <h2>Bring clarity to every request.</h2>
      <p className="rf-description">Start creating, reviewing and resolving requests in one focused workspace.</p>
      <div className="rf-actions">
        <Entry />
        <a href={repository} className="rf-btn rf-secondary">
          <HugeiconsIcon icon={GithubIcon} size={19} aria-hidden /> View source code
        </a>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="rf-footer">
      <div className="grid grid-cols-2 gap-8 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-1">
          <BrandLockup size="md" />
          <p className="mt-3 font-medium">Create. Review. Resolve.</p>
          <p className="mt-1 text-muted-foreground">Request management with a clear decision history.</p>
        </div>
        <div>
          <h3>Product</h3>
          <a href="#features">Features</a><a href="#workflow">Workflow</a>
          <a href="#workspaces">Workspaces</a><a href="#gallery">Product tour</a>
          <Link href="/status">System status</Link>
        </div>
        <div>
          <h3>Developer</h3>
          <a href={repository}>GitHub</a><a href={docs}>Documentation</a>
          <a href={docs + "/workspaces.md"}>Architecture</a><a href={setup}>Local setup</a>
        </div>
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-4 border-t pt-5 text-xs text-muted-foreground">
        <span className="mr-auto">© <Suspense><Year /></Suspense> RequestFlow</span>
        <Link
          href="/status"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <span
            className="size-1.5 rounded-full bg-[var(--status-approved)]"
            aria-hidden="true"
          />
          System status
        </Link>
        <a href="#top" className="flex items-center gap-1">Back to top <HugeiconsIcon icon={ArrowUp02Icon} size={14} aria-hidden /></a>
        <ThemeSwitcher />
      </div>
    </footer>
  );
}
