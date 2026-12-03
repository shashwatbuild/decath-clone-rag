"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { sentenceCase } from "@/lib/presentation";
import { SHOP_LINKS } from "@/lib/products";
import MobileTabBar from "./MobileTabBar";
import { IconBack, IconBell, IconCart, IconChevronDown, IconClose, IconHeart, IconPin, IconSearch, DecathlonMark, IconLab, IconPlan, IconCompass } from "./Icons";

export function TopBar({ title, back = true, logo = false }: { title?: string; back?: boolean; logo?: boolean }) {
  const router = useRouter();
  const { cartCount, wishlist } = useStore();
  return (
    <>
    <header className="site-header sticky top-0 z-30 bg-white">
      <DesktopNav />
      <div className="flex items-center h-14 px-3 gap-2 lg:hidden">
        {back && (
          <button aria-label="Back" onClick={() => router.back()} className="p-1.5 -ml-1">
            <IconBack className="w-7 h-7" />
          </button>
        )}
        {logo && (
          <Link href="/" aria-label="Decathlon home" className="flex items-center pl-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/decathlon-logo.svg" alt="DECATHLON" width={188} height={28} className="h-6 w-auto sm:h-[27px]" />
          </Link>
        )}
        {title && <h1 className="text-[18px] leading-tight font-semibold min-w-0 flex-1 truncate pl-1 lg:hidden">{sentenceCase(title)}</h1>}
        <div className={`ml-auto flex items-center pr-1 ${logo ? "gap-3" : "gap-4"}`}>
          <Link href="/lab" aria-label="Gear lab" className="hidden sm:inline-flex"><IconLab className="w-6 h-6" /></Link>
          {logo ? (
            <Link href="/notifications" aria-label="Notifications"><IconBell className="w-[26px] h-[26px]" /></Link>
          ) : (
            <Link href="/search" aria-label="Search"><IconSearch className="w-[26px] h-[26px]" /></Link>
          )}
          <Link href="/wishlist" aria-label="Wishlist" className={`relative ${logo ? "inline-flex" : "hidden sm:inline-flex"}`}>
            <IconHeart className="w-[26px] h-[26px]" />
            {wishlist.length > 0 && <Badge n={wishlist.length} outline={logo} />}
          </Link>
          <Link href="/cart" aria-label="Cart" className="relative">
            <IconCart className="w-[26px] h-[26px]" />
            {cartCount > 0 && <Badge n={cartCount} outline={logo} />}
          </Link>
        </div>
      </div>
      <DeliveryBar />
    </header>
    <MobileTabBar />
    {title && <h1 className="hidden lg:block max-w-[1280px] mx-auto w-full px-4 pt-6 pb-2 text-[30px] font-bold tracking-tight">{sentenceCase(title)}</h1>}
    </>
  );
}

/** Website header for desktop screens: logo, search, category links and account icons. Hidden below 1024px. */
function DesktopNav() {
  const router = useRouter();
  const { cartCount, wishlist } = useStore();
  const [draft, setDraft] = useState("");
  const icon = "relative flex shrink-0 flex-col items-center justify-center gap-1 text-[12px] leading-[18px] whitespace-nowrap text-[#444] hover:text-brand";
  return (
    <div className="hidden lg:block border-b border-line">
      <div className="max-w-[1280px] mx-auto px-4 h-[76px] flex items-center gap-5">
        <Link href="/" aria-label="Decathlon home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/decathlon-logo.svg" alt="DECATHLON" width={188} height={28} className="h-[28px] w-auto" />
        </Link>
        <form role="search" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) router.push(`/search?q=${encodeURIComponent(draft.trim())}`); }}
          className="min-w-0 flex-1 max-w-[620px] flex items-center gap-2 border border-line rounded-full px-5 h-12 bg-[#F5F4F5] focus-within:border-brand focus-within:bg-white">
          <IconSearch className="w-5 h-5 text-muted" />
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search for sports and products"
            aria-label="Search products" className="min-w-0 flex-1 bg-transparent outline-none text-[14px]" />
        </form>
        <nav className="ml-auto flex items-center gap-5" aria-label="Account and tools">
          <Link href="/adventures" className={icon}><IconCompass className="w-6 h-6" /><span>Explore</span></Link>
          <Link href="/lab" className={icon}><IconLab className="w-6 h-6" /><span>Gear lab</span></Link>
          <Link href="/plan" className={`hidden xl:flex ${icon}`}><IconPlan className="w-6 h-6" /><span>Buying plan</span></Link>
          <Link href="/chat" className={icon}><DecathlonMark className="w-6 h-6" /><span>Assistant</span></Link>
          <Link href="/notifications" aria-label="Notifications" className={icon}><IconBell className="w-6 h-6" /><span>Alerts</span></Link>
          <Link href="/wishlist" aria-label="Wishlist" className={icon}>
            <IconHeart className="w-6 h-6" /><span>Wishlist</span>
            {wishlist.length > 0 && <Badge n={wishlist.length} />}
          </Link>
          <Link href="/cart" aria-label="Cart" className={icon}>
            <IconCart className="w-6 h-6" /><span>Cart</span>
            {cartCount > 0 && <Badge n={cartCount} />}
          </Link>
        </nav>
      </div>
      <nav aria-label="Categories" className="border-t border-line">
        <div className="max-w-[1280px] mx-auto px-4 h-12 flex items-center gap-6 text-[13px]">
          {SHOP_LINKS.map((c) => (
            <Link key={c.slug} href={`/c/${c.slug}`} className="hover:text-brand whitespace-nowrap">{sentenceCase(c.name)}</Link>
          ))}
          <Link href="/m" target="_top" className="ml-auto text-[12px] text-muted hover:text-brand whitespace-nowrap">Mobile version ›</Link>
        </div>
      </nav>
    </div>
  );
}

const Badge = ({ n, outline = false }: { n: number; outline?: boolean }) =>
  outline ? (
    // Home header style: white bubble with a dark outline
    <span className="absolute -top-3 -right-2.5 min-w-[22px] h-[22px] px-1 rounded-full bg-white border-[1.5px] border-ink text-ink text-[13px] grid place-items-center">
      {n}
    </span>
  ) : (
    <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[11px] font-semibold grid place-items-center ring-2 ring-white">
      {n}
    </span>
  );

export function DeliveryBar() {
  const { pincode, setPincode, showToast } = useStore();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(pincode);
  return (
    <>
      <div className="border-b border-line">
      <button onClick={() => { setDraft(pincode); setOpen(true); }}
        className="w-full max-w-[1280px] mx-auto flex items-center gap-2.5 px-3 lg:px-4 py-2 text-left">
        <span className="w-7 h-7 rounded-md border border-line grid place-items-center text-brand"><IconPin className="w-4 h-4" /></span>
        <span className="text-[14px] truncate">Delivery to <b className="font-semibold">{pincode}{pincode === "411001" ? ", Pune, Maharashtra" : ""}</b></span>
        <IconChevronDown className="w-5 h-5 ml-auto shrink-0 lg:ml-1" />
      </button>
      </div>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Enter delivery pincode">
        <label htmlFor="delivery-pincode" className="block text-sm text-muted mb-2">6-digit Indian pincode</label>
        <input id="delivery-pincode" autoComplete="postal-code" value={draft} onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric"
          className="w-full border border-line rounded-lg px-4 py-3 text-base outline-none focus:border-brand" placeholder="6-digit pincode" />
        <button disabled={!/^[1-9]\d{5}$/.test(draft)}
          onClick={() => { setPincode(draft); setOpen(false); showToast("Delivery pincode updated"); }}
          className="mt-4 w-full bg-brand disabled:opacity-40 text-white rounded-full py-3 font-semibold">Apply</button>
      </BottomSheet>
    </>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-[1px]" aria-label={`${value} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <svg key={i} viewBox="0 0 24 24" width={size} height={size}>
            <defs>
              <linearGradient id={`g${i}-${Math.round(fill * 100)}`}>
                <stop offset={`${fill * 100}%`} stopColor="#FF9340" />
                <stop offset={`${fill * 100}%`} stopColor="#C9C9C9" />
              </linearGradient>
            </defs>
            <path fill={`url(#g${i}-${Math.round(fill * 100)})`} d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        );
      })}
    </span>
  );
}

export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    const scroll = el.closest<HTMLElement>(".phone-scroll");
    const bodyOverflow = document.body.style.overflow;
    const scrollOverflow = scroll?.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    if (scroll) scroll.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = bodyOverflow;
      if (scroll) scroll.style.overflow = scrollOverflow ?? "";
    };
  }, [open]);
  return (
    <dialog ref={dialog} aria-labelledby={titleId} className="app-sheet"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}>
        <div className="flex items-center mb-4">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="ml-auto w-11 h-11 shrink-0 grid place-items-center rounded-full hover:bg-brand-soft" aria-label={`Close ${title}`}><IconClose /></button>
        </div>
        {children}
    </dialog>
  );
}

export function Toast() {
  const { toast } = useStore();
  return (
    <div role="status" aria-live="polite" aria-atomic="true" className={`toast-message fixed bottom-28 left-1/2 -translate-x-1/2 z-[60] pointer-events-none transition-[opacity,transform] ${toast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`}>
      <div className="bg-ink text-white text-sm px-4 py-2.5 rounded-2xl shadow-lg text-center">{toast}</div>
    </div>
  );
}

export function ChatFab({ bottom = "bottom-28", context }: { bottom?: string; context?: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <div className={`chat-fab fixed ${bottom} z-40 right-3 min-[441px]:max-[639px]:right-[calc(50vw-208px)]`}>
      <button onClick={() => setHidden(true)} aria-label="Hide assistant"
        className="absolute -top-2 -left-3 w-7 h-7 rounded-full bg-gray-300/90 grid place-items-center z-10">
        <IconClose className="w-4 h-4 text-gray-700" />
      </button>
      <Link href={context ? `/chat?product=${context}` : "/chat"} aria-label="Open chat assistant"
        className="block w-[68px] h-[68px] rounded-full bg-brand shadow-xl grid place-items-center">
        <DecathlonMark className="w-[38px] h-[31px] text-white" />
      </Link>
    </div>
  );
}

export function SectionTitle({ children, href }: { children: React.ReactNode; href?: string }) {
  return (
    <div className="flex items-center gap-4 px-4 pt-8 pb-4">
      <h2 className="text-[20px] lg:text-[22px] font-semibold tracking-tight">{typeof children === "string" ? sentenceCase(children) : children}</h2>
      {href && <Link href={href} className="ml-auto text-brand text-[13px] font-semibold py-2">View all</Link>}
    </div>
  );
}
