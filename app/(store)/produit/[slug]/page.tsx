import { Guarantees } from "@/components/shop/Guarantees";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart, MobileOrderBar } from "@/components/shop/AddToCart";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { PixelEvent } from "@/components/site/MetaPixel";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { AccordionItem } from "@/components/ui/Accordion";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getProduct, getProducts } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { getPromo, SHIPPING_FEE } from "@/lib/pricing";
import { STORE } from "@/lib/constants";

export const revalidate = 3600;

// Fiches générées à la première visite puis gardées en cache (au lieu d'être recalculées à chaque visite)
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Parfum introuvable" };
  return {
    title: product.name,
    description: product.description ?? undefined,
    openGraph: product.images[0] ? { images: [product.images[0]] } : undefined,
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  let related = product.collection_id ? await getProducts({ collectionId: product.collection_id, excludeId: product.id, limit: 10 }) : [];
  if (related.length < 4) related = [...related, ...(await getProducts({ featured: true, excludeId: product.id, limit: 8 }))].filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i);

  const promo = getPromo(product.price, product.compare_at_price);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images,
    description: product.description,
    brand: { "@type": "Brand", name: "Ahmed El Jariri" },
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: process.env.NEXT_PUBLIC_CURRENCY || "MAD",
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <MobileOrderBar product={product} />
      <PixelEvent
        event="ViewContent"
        params={{
          content_name: product.name,
          content_category: product.collection?.name,
          value: product.price,
          currency: process.env.NEXT_PUBLIC_CURRENCY || "MAD",
        }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container flex items-start justify-between gap-3 pt-6 md:pt-10">
        <Breadcrumbs
          items={[
            product.collection
              ? { label: product.collection.name, href: `/collections/${product.collection.slug}` }
              : { label: "Parfums", href: "/boutique" },
            { label: product.name },
          ]}
        />
        {/* Contenance, réglable par produit dans l'admin */}
        {product.material && <span className="mt-3 shrink-0 whitespace-nowrap rounded-full bg-champagne px-4 py-1.5 text-[13px] font-semibold text-or-800 md:mt-1">{product.material}</span>}
      </div>

      <section className="container grid gap-10 py-8 md:py-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <ProductGallery images={product.images} name={product.name} />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <Reveal y={16}>
              {product.collection && (
                <Link href={`/collections/${product.collection.slug}`} className="text-[15px] font-medium text-or-700 hover:text-or-600">
                  {product.collection.name}
                  {product.is_featured && " · Très demandé"}
                </Link>
              )}
              <h1 className="mt-2 font-serif text-[34px] leading-tight text-foret-900 md:text-[44px]">{product.name}</h1>
              <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-2 tabular-nums">
                {promo && (
                  <span className="text-[17px] text-taupe line-through decoration-taupe/70">
                    <span className="sr-only">Prix initial : </span>
                    {formatPrice(product.compare_at_price)}
                  </span>
                )}
                <span className={promo ? "text-[24px] font-medium text-foret-700" : "text-[22px] text-encre"}>
                  {promo && <span className="sr-only">Prix promotionnel : </span>}
                  {formatPrice(product.price)}
                </span>
                {promo && (
                  <span className="self-center bg-foret-900 px-2.5 py-1 text-[12px] font-semibold tracking-wide text-or-200">−{promo.percent} %</span>
                )}
              </div>
              {promo && <p className="mt-2 text-[13px] text-or-700">Vous économisez {formatPrice(promo.amount)}</p>}
              <div className="my-8 h-px bg-sable" />
              <AddToCart product={product} />

              <Guarantees className="mt-8" freeShipping={product.free_shipping !== false} />

              <div className="mt-10 border-t border-sable">
                <AccordionItem title="Description" defaultOpen>
                  <p>{product.description}</p>
                </AccordionItem>
                {product.details && (
                  <AccordionItem title="Détails">
                    <ul className="space-y-2">
                      {product.details.split("\n").filter(Boolean).map((line) => (
                        <li key={line} className="flex gap-3">
                          <span className="mt-2.5 h-px w-3 shrink-0 bg-or-500" aria-hidden />
                          {line}
                        </li>
                      ))}
                    </ul>
                  </AccordionItem>
                )}
                <AccordionItem title="Livraison et échange">
                  <p>
                    {product.free_shipping === false ? `Livraison partout au Maroc en 24 à 72 h pour ${SHIPPING_FEE} DH` : "Livraison offerte partout au Maroc, en 24 à 72 h"}, avec paiement à la
                    réception.
                  </p>
                  <p className="mt-3">
                    Flacon cassé ou erreur de parfum : prévenez-nous dans les 24 h avec une photo, nous l&apos;échangeons. Un parfum ouvert ne peut pas être
                    repris. Contactez-nous{STORE.phone ? " au " : "."}
                    {STORE.phone && (
                      <a href={STORE.phoneHref} className="text-foret-900 underline underline-offset-4">
                        {STORE.phone}
                      </a>
                    )}
                  </p>
                </AccordionItem>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container border-t border-sable py-20 md:py-24">
          <SectionHeading title="Dans le même esprit" />
          <Reveal className="mt-12">
            <ProductCarousel products={related} label="Dans le même esprit" />
          </Reveal>
        </section>
      )}
    </>
  );
}
