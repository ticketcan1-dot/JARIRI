import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { SortSelect } from "@/components/shop/SortSelect";
import { Reveal } from "@/components/ui/Reveal";
import { getCollection, getProducts } from "@/lib/data";
import { focusStyle } from "@/lib/image-focus";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ tri?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "Collection introuvable" };
  return {
    title: collection.name,
    description: collection.description ?? undefined,
    openGraph: collection.image_url ? { images: [collection.image_url] } : undefined,
  };
}

export default async function CollectionPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ slug }, { tri }] = await Promise.all([params, searchParams]);
  const collection = await getCollection(slug);
  if (!collection) notFound();
  const products = await getProducts({ collectionId: collection.id, sort: tri });
  const banner = collection.banner_url;

  return (
    <>
      {banner ? (
        /* Photo horizontale choisie dans l'admin : grand bandeau */
        <section className="relative flex h-[50svh] min-h-[370px] items-end overflow-hidden bg-foret-950 md:h-[68vh] md:min-h-[420px]">
          <Image src={banner} alt="" fill priority sizes="100vw" className="object-cover opacity-80" style={focusStyle(banner)} />
          <div className="absolute inset-0 bg-gradient-to-t from-foret-950/90 via-foret-950/30 to-foret-950/10" />
          <div className="container relative pb-10 text-ivoire md:pb-20">
            <CollectionTitle name={collection.name} description={collection.description} />
          </div>
        </section>
      ) : (
        /* Sinon : la photo de la collection, entière, à côté du titre */
        <section className="overflow-hidden bg-foret-950 text-ivoire">
          <div className="container grid grid-cols-[1.15fr_1fr] items-center gap-5 py-8 md:grid-cols-2 md:gap-16 md:py-14">
            <CollectionTitle name={collection.name} description={collection.description} />
            {collection.image_url && (
              <div className="relative ml-auto aspect-[4/5] w-full max-w-[400px] overflow-hidden rounded-2xl">
                <Image src={collection.image_url} alt="" fill priority sizes="(min-width:768px) 400px, 45vw" className="object-cover" style={focusStyle(collection.image_url)} />
              </div>
            )}
          </div>
        </section>
      )}

      <section className="container py-10 md:py-14">
        <div className="mb-10 flex flex-col gap-6 border-b border-sable pb-6 md:flex-row md:items-center md:justify-between">
          <Breadcrumbs items={[{ label: "Collections", href: "/collections" }, { label: collection.name }]} />
          <div className="flex items-center justify-between gap-8">
            <span className="text-[12px] tabular-nums text-taupe">
              {products.length} {slug === "coffrets" ? "coffret" : "parfum"}{products.length > 1 ? "s" : ""}
            </span>
            <Suspense>
              <SortSelect />
            </Suspense>
          </div>
        </div>
        <ProductGrid products={products} />
      </section>
    </>
  );
}
function CollectionTitle({ name, description }: { name: string; description: string | null }) {
  return (
    <Reveal className="max-w-2xl">
      <h1 className="display text-[clamp(34px,9.4vw,44px)] md:text-[84px]">{name}</h1>
      {description && <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-or-100/90 md:mt-6 md:text-[17px]">{description}</p>}
    </Reveal>
  );
}

