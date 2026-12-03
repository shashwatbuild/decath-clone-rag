import Link from "next/link";
import { IconLab } from "./Icons";

const CONTENT = {
  lab: {
    audience: "For beginners, regular players and people shopping for a team.",
    title: "Choose well. Make more of your gear.",
    description: "Compare options, understand each pick and work out what to buy, share or reuse.",
    steps: ["Set your activity and budget", "Pick a tool below", "Decide what to buy or reuse"],
    start: "Set up my activity",
    href: "#lab-settings",
    other: "/plan",
    otherLabel: "Want a weekly shopping list? Open buying plan",
  },
};

/** A short, always-visible introduction so a first visit has a clear starting point. */
export default function ToolIntro({ kind, onStart }: { kind: keyof typeof CONTENT; onStart?: () => void }) {
  const content = CONTENT[kind];
  return (
    <>
    <section className="tool-mobile-intro" aria-label="About Gear Lab">
      <h2>Make more of your gear.</h2>
      <p>Compare your options, reuse your kit and understand each recommendation.</p>
      <details><summary>How this works <span aria-hidden>+</span></summary><div><p>{content.audience}</p><ol>{content.steps.map(step => <li key={step}>{step}</li>)}</ol><Link href={content.other}>{content.otherLabel} →</Link></div></details>
    </section>
    <section className="tool-intro" aria-label="About Gear Lab">
      <div className="tool-intro-copy">
        <div className="tool-intro-audience"><span className="tool-intro-icon"><IconLab /></span><p>{content.audience}</p></div>
        <h2>{content.title}</h2>
        <p className="tool-intro-description">{content.description}</p>
        <ol className="tool-intro-steps">{content.steps.map((step, i) => <li key={step}><span aria-hidden="true">{i + 1}</span>{step}</li>)}</ol>
      </div>
      <div className="tool-intro-actions">
        {onStart ? <button className="tool-primary" onClick={onStart}>{content.start}</button> : <a className="tool-primary" href={content.href}>{content.start}</a>}
        <Link href={content.other} className="tool-intro-other">{content.otherLabel}</Link>
      </div>
    </section>
    </>
  );
}
