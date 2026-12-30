import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlayCircleIcon } from "@hugeicons/core-free-icons";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { Navbar } from "@/components/landing/navbar";
import { Entry } from "@/components/landing/entry";
import { Network } from "@/components/landing/network";
import { Preview } from "@/components/landing/preview";
import { Features, Highlights } from "@/components/landing/features";
import { WorkflowDemo } from "@/components/landing/workflow-demo";
import { Showcase } from "@/components/landing/showcase";
import { DemoNote, Workspaces } from "@/components/landing/workspaces";
import { Architecture, Technology } from "@/components/landing/technology";
import { FAQ, FinalCTA, Footer } from "@/components/landing/closing";
import "@/components/landing/landing.css";

const title = "RequestFlow — Create. Review. Resolve.";
const description = "Manage requests with role-based access, controlled workflow transitions and a traceable history of every decision.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  metadataBase: new URL(getWorkspaceConfig().appOrigin),
  openGraph: {
    type: "website", title, description, siteName: "RequestFlow",
    images: [{ url: "/assets/landing/social.png", width: 1200, height: 630, alt: "RequestFlow product preview" }],
  },
};

function Section({ id, label, heading, copy, children }: {
  id: string;
  label: string;
  heading: ReactNode;
  copy?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={id + "-heading"} className="rf-section">
      <div className="rf-heading">
        <p className="rf-kicker">{label}</p>
        <h2 id={id + "-heading"}>{heading}</h2>
        {copy && <p className="rf-description">{copy}</p>}
      </div>
      {children}
    </section>
  );
}

function Hero() {
  return (
    <section className="rf-hero">
      <Network />
      <div className="rf-intro">
        <p className="rf-tag">
          <svg aria-hidden width="30" height="12" viewBox="0 0 30 12">
            <path d="M5 6h20" stroke="var(--input)" />
            <circle cx="4" cy="6" r="3.3" fill="#a1a1aa" />
            <circle cx="15" cy="6" r="3.3" fill="#3b82f6" />
            <circle cx="26" cy="6" r="3.3" fill="#22a363" />
          </svg>
          A better way to manage requests
        </p>
        <h1>Every request.<br /><span>A clear resolution.</span></h1>
        <p className="rf-lede">Create, review and resolve requests with clarity, control and confidence. A secure workspace built for predictable workflows and accountable decisions.</p>
        <div className="rf-actions">
          <Entry />
          <a href="#workflow" className="rf-btn rf-secondary">
            <HugeiconsIcon icon={PlayCircleIcon} size={19} aria-hidden /> Explore demo
          </a>
        </div>
        <p className="rf-note">
          <Suspense fallback="Explore the interactive demo without signing in."><DemoNote /></Suspense>
        </p>
      </div>
      <figure>
        <Preview screen="creator" title="Overview" hero />
        <figcaption>One workspace. Every request. Complete visibility.</figcaption>
      </figure>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="rf-landing">
      <div id="top" aria-hidden />
      <Navbar><Entry /></Navbar>
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <Highlights />
        <Section id="features" label="Built for clarity"
          heading={<>Everything a request needs.<br /><span>Nothing it doesn’t.</span></>}
          copy="A focused workflow platform designed around predictable decisions and reliable operations.">
          <Features />
        </Section>
        <Section id="workflow" label="Interactive demo" heading="Experience the workflow."
          copy="Submit a draft, then decide as a Reviewer. This simulation stays in your browser and never changes workspace data.">
          <WorkflowDemo />
        </Section>
        <Section id="roles" label="Role previews" heading="Two roles. One connected workflow.">
          <Showcase mode="roles" />
        </Section>
        <Section id="workspaces" label="Workspaces" heading="Choose your workspace."
          copy="Cloud and Local keep separate sessions and server-side databases.">
          <Workspaces />
        </Section>
        <Section id="gallery" label="Product tour" heading="Designed around the way you work.">
          <Showcase mode="gallery" />
        </Section>
        <Section id="architecture" label="Security architecture" heading="Trust is built into every request."
          copy="Follow a status change from the interface to the database.">
          <Architecture />
        </Section>
        <Section id="technology" label="Technology" heading="Built with modern, reliable technology.">
          <Technology />
        </Section>
        <Section id="faq" label="FAQ" heading="Frequently asked questions.">
          <FAQ />
        </Section>
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
