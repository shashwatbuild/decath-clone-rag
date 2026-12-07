"use client";

/**
 * The mobile version as its own page: the same app running inside a phone-sized window.
 * The window is only 390px wide, so the app shows its phone layout whatever the screen is.
 * Real phones (under 640px wide) are sent straight to the app, which is already the mobile version there.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PhoneButtons, StatusBar } from "@/components/PhoneChrome";

const PHONE_H = 868;
const MIN_SCALE = 0.55;
const MAX_SCALE = 1.45;
const clamp = (n: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(n * 100) / 100));

export default function MobileVersion() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [capture, setCapture] = useState(false);
  const [screen, setScreen] = useState("/");
  // null = follow the window, so the whole phone is visible without scrolling
  const [chosenScale, setChosenScale] = useState<number | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const scale = chosenScale ?? fitScale;

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const capturing = query.get("capture") === "1";
    setCapture(capturing);
    const target = query.get("screen");
    setScreen(target && ["try-on", "lab", "chat", "plan", "adventures", "try-sport", "fit"].includes(target) ? `/${target}` : "/");
    if (!capturing && window.innerWidth < 640) { router.replace("/"); return; }
    setShow(true);
    // 80px toolbar + 24px stage padding
    const fit = () => setFitScale(clamp((window.innerHeight - 104) / PHONE_H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [router]);

  if (!show) return null;

  return (
    <div className="full-bleed device-backdrop fixed inset-0 z-50 overflow-auto">
      {!capture && <header className="mobile-preview-toolbar">
        <Link href="/d" className="text-[15px] font-medium text-brand hover:underline">← Desktop version</Link>
        <div className="mobile-preview-sizing" role="group" aria-label="Phone preview size">
          <button onClick={() => setChosenScale(clamp(scale - .1))} disabled={scale <= MIN_SCALE} aria-label="Make phone smaller">−</button>
          <button className="mobile-preview-fit" onClick={() => setChosenScale(null)} aria-label={`${Math.round(scale * 100)}%, fit phone to window`} title="Fit to window">{Math.round(scale * 100)}%</button>
          <button onClick={() => setChosenScale(clamp(scale + .1))} disabled={scale >= MAX_SCALE} aria-label="Make phone larger">+</button>
        </div>
      </header>}
      <div className={capture ? "min-h-full grid place-items-center py-4" : "mobile-preview-stage"} style={capture ? { minHeight: 900 } : undefined}>
        <div className="phone" style={{ zoom: capture ? 1 : scale }}>
          <PhoneButtons />
          <div className="phone-screen">
            <StatusBar />
            <iframe allow="camera" src={screen} title="Decathlon app, mobile version" className="flex-1 w-full border-0 block bg-white" />
            {/* keeps the app's bottom bar clear of the home indicator */}
            <div className="h-[14px] shrink-0 bg-white" />
            <div className="home-indicator" />
          </div>
        </div>
      </div>
    </div>
  );
}
