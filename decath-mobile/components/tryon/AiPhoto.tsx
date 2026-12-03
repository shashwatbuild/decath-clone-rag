"use client";
/* eslint-disable @next/next/no-img-element -- in-memory photos */
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";

/** Realistic AI try-on of one still photo. Nothing is sent until the shopper agrees. */
export default function AiPhoto({ photo, product, onClose }: { photo: string; product: Product; onClose: () => void }) {
  const [phase, setPhase] = useState<"consent" | "working" | "done">("consent");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  async function generate() {
    setPhase("working"); setError("");
    try {
      const started = await fetch("/api/try-on/photo", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: product.id, photo }),
      });
      const run = await started.json();
      if (!started.ok) throw new Error(run.error);
      for (let tries = 0; tries < 45 && alive.current; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const state = await (await fetch(`/api/try-on/photo?id=${encodeURIComponent(run.id)}`)).json();
        if (!alive.current) return;
        if (state.status === "done") { setResult(state.image); setPhase("done"); return; }
        if (state.status === "failed" || state.error) throw new Error(state.error);
      }
      throw new Error("That took too long. Please try again.");
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof Error && e.message ? e.message : "The AI photo could not be made.");
      setPhase("consent");
    }
  }

  return (
    <div className="fit-room-shot" role="dialog" aria-modal="true" aria-label="AI realistic photo">
      <div>
        <img src={result || photo} alt={result ? `AI preview of you wearing ${product.shortName}` : "The photo that will be sent"} />
        {error && <p role="alert" className="fit-room-note">{error}</p>}
        {phase === "done" ? (
          <>
            <p className="fit-room-note">AI preview, not a size check.</p>
            <a className="fit-room-primary" href={result} download={`ai-try-on-${product.id}.jpg`}>Save to device</a>
          </>
        ) : (
          <>
            <p className="fit-room-note">This photo is sent to FASHN, an outside AI service, to dress you in {product.shortName}. Each result uses one paid credit.</p>
            <button className="fit-room-primary" disabled={phase === "working"} onClick={generate}>
              {phase === "working" ? "Making your photo…" : "Agree and create"}
            </button>
          </>
        )}
        <button className="fit-room-secondary" onClick={onClose}>{phase === "done" ? "Done" : "Cancel"}</button>
      </div>
    </div>
  );
}
