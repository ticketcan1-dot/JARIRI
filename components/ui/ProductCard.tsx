import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { getPromo } from "@/lib/pricing";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/cn";
import { QuickAdd } from "./QuickAdd";
import { focusStyle } from "@/lib/image-focus";

type ProductCardProps = {
  product: Product;
  priority?: boolean;
  sizes?: string;
  className?: string;
};

/** Carte produit : la photo entière, sans rien dessus ; le texte et le bouton d'ajout dessous. */
export function ProductCard({ product, priority, sizes = "(min-width:1280px) 22vw, (min-width:768px) 33vw, 50vw", className }: ProductCardProps) {
  const [main, hover] = product.images;
  const soldOut = product.stock <= 0;
  const promo = getPromo(product.price, product.compare_at_price);
  const note = soldOut ? "Épuisé" : promo ? `Promotion −${promo.percent} %` : product.is_new ? "Nouveau" : product.is_featured ? "Très demandé" : null;
  const href = `/produit/${product.slug}`;

  return (
    <div className={cn("group relative", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-foret-50">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 block cursor-pointer">
          {main ? (
            <Image
              src={main}
              alt={product.name}
              fill
              priority={priority}
              sizes={sizes}
              className={cn("object-cover transition-all duration-700 ease-luxe", hover && "group-hover:opacity-0")}
              style={focusStyle(main)}
            />
          ) : (
            <div className="flex h-full items-center justify-center font-serif text-5xl text-or-500">EJ</div>
          )}
          {hover && (
            <Image
              src={hover}
              alt=""
              fill
              sizes={sizes}
              className="object-cover opacity-0 transition-all duration-700 ease-luxe group-hover:opacity-100"
              style={focusStyle(hover)}
            />
          )}
        </Link>
      </div>
      <div className="flex items-end gap-2 pb-2 pt-3.5">
        <Link href={href} className="block min-w-0 flex-1 cursor-pointer">
          <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-encre md:text-[17px]">{product.name}</h3>
          {note && <p className="mt-0.5 text-[13px] text-or-700">{note}</p>}
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-[16px] font-semibold text-foret-900">
              {promo && <span className="sr-only">Prix promotionnel : </span>}
              {formatPrice(product.price)}
            </span>
            {promo && (
              <span className="text-[13px] text-taupe line-through decoration-taupe/70">
                <span className="sr-only">Prix initial : </span>
                {formatPrice(product.compare_at_price)}
              </span>
            )}
          </p>
        </Link>
        <QuickAdd product={product} />
      </div>
    </div>
  );
}
