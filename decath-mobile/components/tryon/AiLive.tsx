"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealTimeClient } from "@decartai/sdk";
import type { Product } from "@/lib/types";
import { AI_MODEL, AI_SESSION_SECONDS } from "@/lib/tryon/ai";

type Phase = "consent" | "connecting" | "live" | "ended";

const promptFor = (p: Product) => `Substitute the current top with the ${p.shortName} shown in the reference image`;
async function garment(id: string) {
  const response = await fetch(`/api/try-on/asset?product=${id}`);
  if (!response.ok) throw new Error("The garment photo could not load.");
  return response.blob();
}

/** Live AI try-on. Camera video goes to Decart only after the shopper agrees. */
export default function AiLive({ product, onClose }: { product: Product; onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>("consent");
  const [error, setError] = useState("");
  const [left, setLeft] = useState(AI_SESSION_SECONDS);
  const [switching, setSwitching] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef<RealTimeClient | null>(null);
  const camera = useRef<MediaStream | null>(null);
  const run = useRef(0);
  const worn = useRef("");
  const wanted = useRef(product);
  wanted.current = product;

  const stop = useCallback(() => {
    run.current++;
    session.current?.disconnect();
    session.current = null;
    camera.current?.getTracks().forEach((track) => track.stop());
    camera.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);
  const end = useCallback((message = "") => { stop(); setError(message); setPhase("ended"); }, [stop]);

  useEffect(() => {
    const hide = () => { if (document.hidden && camera.current) end("Stopped because the page was hidden."); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); stop(); };
  }, [end, stop]);

  useEffect(() => {
    if (phase !== "live") return;
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => { if (phase === "live" && left === 0) end(); }, [phase, left, end]);

  // switching tops changes the outfit in the running session
  useEffect(() => {
    const client = session.current;
    if (phase !== "live" || !client || worn.current === product.id) return;
    let current = true;
    setSwitching(true);
    garment(product.id)
      .then(async (image) => {
        if (!current || session.current !== client) return;
        await client.set({ prompt: promptFor(product), image, enhance: false });
        worn.current = product.id;
      })
      .catch(() => { if (current) setError("That top could not be applied. Tap another."); })
      .finally(() => { if (current) setSwitching(false); });
    return () => { current = false; };
  }, [phase, product]);

  async function start() {
    stop();
    const mine = run.current;
    setError(""); setLeft(AI_SESSION_SECONDS); setPhase("connecting");
    try {
      const { createDecartClient, models } = await import("@decartai/sdk");
      const model = models.realtime(AI_MODEL);
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", frameRate: model.fps, width: model.width, height: model.height },
      });
      if (mine !== run.current) { media.getTracks().forEach((t) => t.stop()); return; }
      camera.current = media;
      const first = wanted.current;
      const image = await garment(first.id);
      const response = await fetch("/api/try-on/token", { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      if (mine !== run.current) return;
      const client = await createDecartClient({ apiKey: body.apiKey }).realtime.connect(media, {
        model,
        mirror: "auto",
        onRemoteStream: (stream) => {
          if (mine !== run.current || !video.current) return;
          video.current.srcObject = stream;
          video.current.play().catch(() => {});
        },
        initialState: { prompt: { text: promptFor(first), enhance: false }, image },
      });
      if (mine !== run.current) { client.disconnect(); return; }
      session.current = client;
      worn.current = first.id;
      client.on("sessionEnded", () => { if (mine === run.current) end("The session ended."); });
      client.on("error", () => { if (mine === run.current) end("The AI connection was interrupted."); });
      setPhase("live");
    } catch (e) {
      if (mine !== run.current) return;
      end(e instanceof DOMException && e.name === "NotAllowedError" ? "Allow camera access and try again."
        : e instanceof Error && e.message ? e.message : "AI try-on could not start.");
    }
  }

  return (
    <div className="fit-ai">
      <video ref={video} autoPlay playsInline muted className={phase === "live" ? "" : "invisible"} aria-label="AI live try-on video" />
      <button className="fit-room-chip fit-room-close" onClick={() => { stop(); onClose(); }} aria-label="Close AI try-on">✕</button>
      {phase === "live" ? (
        <>
          <span className="fit-room-chip fit-ai-timer">{left}s left</span>
          <div className="fit-ai-bar">
            <p role="status">{switching ? "Changing your top…" : error || "AI preview · tap another top to switch"}</p>
            <button className="fit-room-chip" onClick={() => end()}>Stop</button>
          </div>
        </>
      ) : (
        <div className="fit-room-welcome">
          <h2>{phase === "connecting" ? "Connecting…" : phase === "ended" ? "Session finished" : "AI live try-on"}</h2>
          {phase !== "connecting" && (
            <>
              {error && <p role="alert">{error}</p>}
              <p>Your live camera video is sent to Decart, an outside AI service, to dress you in {product.shortName}. Each session lasts up to {AI_SESSION_SECONDS} seconds and uses paid credits.</p>
              <button className="fit-room-primary" onClick={start}>{phase === "ended" ? "Agree and try again" : "Agree and start"}</button>
              <span>An AI preview, not a size check.</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
