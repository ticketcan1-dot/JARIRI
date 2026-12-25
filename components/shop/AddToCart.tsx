"use client";

import { Check, ShoppingBag, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { QuantityStepper } from "@/components/site/CartDrawer";
import { OrderModal } from "@/components/shop/OrderModal";
import { ChoiceFields } from "@/components/shop/ChoiceFields";
import { useCart } from "@/lib/cart";
import { cartItem } from "@/components/ui/QuickAdd";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

/** Événement qui ouvre le formulaire de commande de la fiche produit. */
export const OPEN_ORDER_EVENT = "hd:open-order";

/** Téléphone : barre « Commander » toujours visible en bas de la fiche produit. */
export function MobileOrderBar({ product }: { product: Product }) {
  if (product.stock <= 0) return null;
  return (
    <div className="barre-commande fixed inset-x-0 bottom-0 z-30 border-t border-sable bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
      <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_ORDER_EVENT))} className="btn-primary w-full justify-between px-6 text-[15px]">
        <span>
          Commander · <span className="tabular-nums text-or-200">{formatPrice(product.price)}</span>
        </span>
        <span dir="rtl" lang="ar" className="font-semibold">
          اطلب الآن
        </span>
      </button>
    </div>
  );
}

export function AddToCart({ product }: { product: Product }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [choice, setChoice] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const soldOut = product.stock <= 0;
  const max = Math.min(20, Math.max(product.stock, 1));

  // Barre « Commander » du téléphone : ouvre le même formulaire
  useEffect(() => {
    const open = () => setOrderOpen(true);
    window.addEventListener(OPEN_ORDER_EVENT, open);
    return () => window.removeEventListener(OPEN_ORDER_EVENT, open);
  }, []);

  const onAdd = () => {
    add(cartItem(product, choice), qty);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div>
      {product.choice_count && !soldOut ? (
        <fieldset className="mb-6">
          <legend className="mb-3 flex w-full items-baseline justify-between gap-3 text-[14px] font-semibold text-encre">
            <span>{product.choices?.length ? "Votre choix" : `Vos ${product.choice_count} parfums`}</span>
            <span dir="rtl" lang="ar" className="font-normal text-taupe">
              {product.choices?.length ? "اختيارك" : "عطورك المختارة"}
            </span>
          </legend>
          <ChoiceFields id="choix" count={product.choice_count} choices={product.choices} value={choice} onChange={setChoice} />
          <p className="mt-2 text-[13px] text-taupe">Vous hésitez ? Laissez vide, nous choisirons avec vous au téléphone ou sur WhatsApp.</p>
        </fieldset>
      ) : null}

      <p className="mb-3 text-[13px]" role="status">
        {soldOut ? (
          <span className="text-alerte">Ce produit est momentanément épuisé.</span>
        ) : product.stock <= 3 ? (
          <span className="text-or-700">Plus que {product.stock} exemplaire{product.stock > 1 ? "s" : ""} disponible{product.stock > 1 ? "s" : ""}</span>
        ) : (
          <span className="inline-flex items-center gap-2 text-taupe">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden /> En stock, livré en 24 à 72 h
          </span>
        )}
      </p>
      {!soldOut && (
        <button
          type="button"
          onClick={() => setOrderOpen(true)}
          className="btn-primary mb-3 w-full justify-between max-md:hidden bg-foret-950 px-6 text-[14px] shadow-lg shadow-black/20 hover:bg-foret-700"
        >
          <span className="inline-flex items-center gap-2">
            <Zap className="h-4 w-4 text-or-300" strokeWidth={1.8} /> Commander
          </span>
          <span dir="rtl" lang="ar" className="font-sans text-[15px] font-semibold normal-case tracking-normal">
            اطلب الآن
          </span>
        </button>
      )}
      <div className="flex gap-3">
        {!soldOut && <QuantityStepper value={qty} max={max} onChange={(v) => setQty(Math.max(1, v))} label={product.name} />}
        <button type="button" onClick={onAdd} disabled={soldOut} className="btn-outline flex-1 whitespace-nowrap px-3 sm:px-4">
          {added ? (
            <>
              <Check className="h-4 w-4" strokeWidth={1.8} /> Ajouté au panier
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} /> {soldOut ? "Épuisé" : "Ajouter au panier"}
            </>
          )}
        </button>
      </div>
      <OrderModal
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        lines={[{ ...cartItem(product, choice), quantity: qty }]}
      />
    </div>
  );
}
