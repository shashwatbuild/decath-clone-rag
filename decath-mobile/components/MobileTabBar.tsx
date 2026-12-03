"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { DecathlonMark, IconCart, IconCompass, IconHome, IconLab } from "./Icons";

const TABS = [
  { href: "/", label: "Home", Icon: IconHome, also: ["/notifications", "/wishlist"] },
  { href: "/adventures", label: "Explore", Icon: IconCompass, also: ["/try-sport", "/fit"] },
  { href: "/chat", label: "Assistant", Icon: DecathlonMark, also: [] },
  { href: "/lab", label: "Gear lab", Icon: IconLab, also: ["/try-on"] },
  { href: "/cart", label: "Cart", Icon: IconCart, also: [] },
];

/** Screens without their own bottom action bar; product, cart, checkout, listing and plan keep theirs. */
const SHOWN_ON = new Set(["/", "/adventures", "/try-sport", "/fit", "/lab", "/try-on", "/notifications", "/wishlist"]);

export default function MobileTabBar() {
  const path = usePathname();
  const { cartCount } = useStore();
  if (!SHOWN_ON.has(path)) return null;
  return (
    <nav aria-label="Main" className="mobile-tabbar fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] z-30 lg:hidden">
      {TABS.map(({ href, label, Icon, also }) => {
        const active = path === href || also.includes(path);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            <span className="relative">
              <Icon className="w-6 h-6" />
              {href === "/cart" && cartCount > 0 && <b>{cartCount}</b>}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
