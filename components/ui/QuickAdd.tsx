"use client";

import { Check, ShoppingBag } from "lucide-react";
import { useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import type { CartItem, Product } from "@/lib/types";

/** Événement écouté par l'en-tête pour faire rebondir l'icône du panier. */
export const CART_BUMP_EVENT = "hd:cart-bump";

/** Produit -> ligne de panier. */
export const cartItem = (product: Product, choice: string | null = null): Omit<CartItem, "quantity"> => ({
  productId: product.id,
  slug: product.slug,
  name: product.name,
  collection: product.collection?.name ?? null,
  image: product.images[0] ?? null,
  price: product.price,
  compareAt: product.compare_at_price && product.compare_at_price > product.price ? product.compare_at_price : null,
  choice: product.choice_count ? choice : null,
  choiceCount: product.choice_count ?? 0,
  choices: product.choices ?? [],
  paidShipping: product.free_shipping === false,
  stock: product.stock,
});

/** Fait voler la photo du produit depuis le bouton jusqu'à l'icône du panier de l'en-tête. */
export function flyToCart(from: HTMLElement, imageUrl: string | null, onArrive: () => void) {
  const target = document.getElementById("header-cart");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!target || reduce) {
    onArrive();
    return;
  }
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const size = 56;
  const startX = a.left + a.width / 2 - size / 2;
  const startY = a.top + a.height / 2 - size / 2;
  const dx = b.left + b.width / 2 - size / 2 - startX;
  const dy = b.top + b.height / 2 - size / 2 - startY;

  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "9999px",
    zIndex: "100",
    pointerEvents: "none",
    backgroundColor: "#0a2415",
    backgroundImage: imageUrl ? `url("${imageUrl}${imageUrl.includes("?") ? "&" : "?"}w=128")` : "none",
    backgroundSize: "cover",
    backgroundPosition: "center",
    border: "2px solid #c9a052",
    boxShadow: "0 10px 30px -8px rgba(1,15,5,0.45)",
  });
  document.body.appendChild(ghost);

  // Trajectoire en arc : monte d'abord, puis plonge vers le panier en rétrécissant
  const lift = Math.min(160, Math.abs(dy) * 0.35 + 60);
  const animation = ghost.animate(
    [
      { transform: "translate(0, 0) scale(0.6)", opacity: 0 },
      { transform: "translate(0, -10px) scale(1)", opacity: 1, offset: 0.12 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.35 - lift}px) scale(0.85)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0.4 },
    ],
    { duration: 850, easing: "cubic-bezier(0.45, 0, 0.25, 1)" }
  );
  animation.onfinish = () => {
    ghost.remove();
    onArrive();
  };
}

/** Ajout rapide au panier depuis une carte produit : bouton rond, sous la photo. */
export function QuickAdd({ product }: { product: Product }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  if (product.stock <= 0) return null;

  const onAdd = () => {
    const item = cartItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
    if (button.current) {
      flyToCart(button.current, item.image, () => {
        add(item, 1, { open: false });
        window.dispatchEvent(new Event(CART_BUMP_EVENT));
      });
    } else {
      add(item, 1, { open: false });
    }
  };

  return (
    <button
      ref={button}
      type="button"
      onClick={onAdd}
      aria-label={added ? `${product.name} ajouté au panier` : `Ajouter ${product.name} au panier`}
      title="Ajouter au panier"
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sable bg-white text-foret-900 transition-colors duration-300 hover:border-foret-900 hover:bg-foret-900 hover:text-or-100 active:scale-90"
    >
      {added ? <Check className="h-[18px] w-[18px]" strokeWidth={2} /> : <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />}
      <span className="sr-only" aria-live="polite">
        {added ? "Ajouté au panier" : ""}
      </span>
    </button>
  );
}
