"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { PhoneButtons, StatusBar } from "./PhoneChrome";

/**
 * On tablet-sized screens (640–1023px) the app renders inside an iPhone-style device (bezel, Dynamic Island,
 * status bar, home indicator) with its own scrolling screen. On real phones (< 640px wide) the
 * frame pieces are hidden by CSS and the app is full-screen as usual. See .stage/.phone in globals.css.
 */
export default function PhoneFrame({ children }: { children: React.ReactNode }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // The phone screen is its own scroll container, so start each new page at the top.
  useEffect(() => {
    screenRef.current?.scrollTo(0, 0);
  }, [pathname]);

  // The /m and /d pages draw their own window around the app, so they must not sit inside this frame.
  if (pathname === "/m" || pathname === "/d") return <>{children}</>;

  return (
    <div className="stage device-backdrop">
      <div className="phone">
        <PhoneButtons />
        <div className="phone-screen">
          <StatusBar />
          {/* viewport pins position:fixed children (bars, sheets, chat button); the inner layer scrolls */}
          <div className="phone-viewport">
            <div ref={screenRef} className="phone-scroll">
              {children}
            </div>
          </div>
          <div className="home-indicator" />
        </div>
      </div>
    </div>
  );
}
