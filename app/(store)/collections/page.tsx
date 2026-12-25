import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { getCollections } from "@/lib/data";
import { focusStyle } from "@/lib/image-focus";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <>
      <section className="border-b border-sable bg-ivoire">
        <div className="container py-10 md:py-16">
          <Breadcrumbs items={[{ label: "Collections" }]} />
          <Reveal className="mx-auto mt-8 max-w-2xl text-center">
            <h1 className="display text-[44px] text-foret-900 md:text-[64px]">Nos collections</h1>
            <p className="mt-5 text-[15px] leading-relaxed text-taupe md:text-base">
              Pour elle, pour lui, à partager ou à offrir.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="container py-14 md:py-20">
        {collections.length === 0 ? (
          <p className="py-20 text-center font-serif text-2xl text-foret-900">Les collections arrivent bientôt.</p>
        ) : (
          <RevealGroup className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
            {collections.map((c, i) => (
              <RevealItem key={c.id}>
                <Link href={`/collections/${c.slug}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-foret-900">
                    {c.image_url && (
                      <Image
                        src={c.image_url}
                        alt={c.name}
                        fill
                        priority={i < 2}
                        sizes="(min-width:1024px) 24vw, 50vw"
                        className="object-cover"
                        style={focusStyle(c.image_url)}
                      />
                    )}
                  </div>
                  <div className="mt-5">
                    <h2 className="font-serif text-[26px] text-foret-900 md:text-[34px]">{c.name}</h2>
                    {c.description && <p className="mt-2 text-[15px] leading-relaxed text-taupe">{c.description}</p>}
                    <span className="link-underline mt-4 text-or-700">Découvrir</span>
                  </div>
                </Link>
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      </section>
    </>
  );
}
