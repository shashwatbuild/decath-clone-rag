"use client";
import Link from "next/link";
import { useState } from "react";
import { inr } from "@/lib/products";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

/** Name, price, size chips and add to cart for the top being tried on. */
export default function FittingBuy({ product: p }: { product: Product }) {
  const { cart, addToCart, showToast } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const size = p.sizes.length > 1 ? picked : p.sizes[0] ?? null;
  const needsSize = p.sizes.length > 1 && !picked;
  const inCart = !needsSize && cart.some((line) => line.id === p.id && line.size === size);
  return (
    <section className="fit-room-card" aria-label="Selected top">
      <div className="fit-room-title">
        <div><h3>{p.shortName}</h3><Link className="fit-room-link" href={`/p/${p.id}`}>Details and size guide</Link></div>
        <strong>{inr(p.price)}</strong>
      </div>
      {p.sizes.length > 1 && (
        <div className="fit-room-sizes" role="group" aria-label="Size">
          {p.sizes.map((s) => <button key={s} aria-pressed={picked === s} onClick={() => setPicked(s)}>{s}</button>)}
        </div>
      )}
      <button className="fit-room-primary" disabled={!p.inStock || needsSize || inCart}
        onClick={() => { addToCart(p.id, size); showToast("Added to your shopping cart"); }}>
        {!p.inStock ? "Out of stock" : inCart ? "In your cart" : needsSize ? "Choose a size" : "Add to cart"}
      </button>
    </section>
  );
}
