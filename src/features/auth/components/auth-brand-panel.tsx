import { WorkflowArt } from "@/components/landing/feature-art";

export function AuthBrandPanel() {
  return (
    <div className="rf-brand-panel">
      <p className="rf-eyebrow">Create. Review. Resolve.</p>
      <p className="rf-statement">Every request.<br /><span>A clear resolution.</span></p>
      <p>From the first draft to the final decision, see who’s responsible and what happens next.</p>
      <WorkflowArt />
    </div>
  );
}
