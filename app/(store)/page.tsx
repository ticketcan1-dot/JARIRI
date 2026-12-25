import { ArrowRight, Banknote, Clock, Gift, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FilmHero, type FilmScene } from "@/components/home/hero/FilmHero";
import { ProductCard } from "@/components/ui/ProductCard";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { InstagramIcon } from "@/components/ui/SocialIcons";
import { SCENES } from "@/content/film";
import { HAS_ADDRESS, SOCIAL_LINKS, STORE } from "@/lib/constants";
import { getBestSellers, getCollections, getHomeImages, getNewArrivals, getProducts } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { focusStyle } from "@/lib/image-focus";
import { imageStyle } from "@/lib/site-images";

export const revalidate = 3600;

const PROMISES = [
  { icon: Truck, title: "Livraison offerte", text: "Partout au Maroc, en 24 à 72 h." },
  { icon: Banknote, title: "Paiement à la livraison", text: "Vous réglez votre commande quand vous la recevez." },
  { icon: Gift, title: "Coffrets à composer", text: "Vous choisissez les parfums de votre coffret." },
  { icon: MessageCircle, title: "Conseil personnalisé", text: "Une hésitation ? Appelez-nous ou écrivez sur WhatsApp." },
];

const MARQUEE = ["Extraits de parfum concentrés", "Livraison offerte partout au Maroc", "Paiement à la livraison", "Maison de parfum marocaine", "Maârif · Casablanca"];

export default async function HomePage() {
  const [bestSellers, newest, collections, photos, products] = await Promise.all([getBestSellers(12), getNewArrivals(8), getCollections(), getHomeImages(), getProducts()]);
  const instagram = SOCIAL_LINKS.find((s) => s.icon === "instagram")?.href;
  const { maison } = photos;

  // Une scène du film par collection : le produit montré est sa première meilleure vente
  const scenes: FilmScene[] = SCENES.flatMap(({ key }) => {
    const collection = collections.find((c) => c.slug === key);
    if (!collection) return [];
    const own = products.filter((p) => p.collection_id === collection.id && p.stock > 0);
    return { key, name: collection.name, href: `/collections/${key}`, count: own.length, product: bestSellers.find((p) => p.collection_id === collection.id && p.stock > 0) ?? own[0] ?? null };
  });
  const gift = products.find((p) => p.slug === "coffret-signature") ?? products.find((p) => p.choice_count);

  return (
    <>
      {/* 1. Le film, qui avance avec le défilement */}
      <FilmHero scenes={scenes} />

      {/* 2. Bandeau défilant */}
      <div className="overflow-hidden border-y border-white/10 bg-foret-950 py-4 text-or-200" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((t, i) => (
            <span key={i} className="flex items-center gap-10 font-serif text-[19px]">
              {t} <span className="h-1 w-1 rounded-full bg-or-500" />
            </span>
          ))}
        </div>
      </div>

      {/* 3. Collections : photos entières, texte dessous */}
      {collections.length > 0 && (
        <section className="bg-ivoire py-16 md:py-28">
          <div className="container">
            <Reveal>
              <h2 className="display text-[38px] text-foret-900 md:text-[56px]">Nos collections</h2>
            </Reveal>
            <RevealGroup className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 md:mt-14 md:gap-x-6 lg:grid-cols-4">
              {collections.map((c) => (
                <RevealItem key={c.id}>
                  <Link href={`/collections/${c.slug}`} className="group block">
                    <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-foret-900">
                      {c.image_url && <Image src={c.image_url} alt="" fill sizes="(min-width:1024px) 24vw, 50vw" className="object-cover" style={focusStyle(c.image_url)} />}
                    </span>
                    <span className="mt-4 flex items-center justify-between gap-2 text-foret-900">
                      <span className="font-serif text-[24px] leading-tight md:text-[30px]">{c.name}</span>
                      <ArrowRight className="h-5 w-5 shrink-0 text-or-600 transition-transform duration-500 ease-luxe group-hover:translate-x-1" strokeWidth={1.6} />
                    </span>
                  </Link>
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </section>
      )}

      {/* 4. Les plus demandés */}
      {bestSellers.length > 0 && (
        <section className="py-16 md:py-28">
          <div className="container">
            <h2 className="display text-[38px] text-foret-900 md:text-[56px]">Les plus demandés</h2>
            <Reveal className="mt-9 md:mt-14">
              <ProductCarousel products={bestSellers} label="Les plus demandés" />
            </Reveal>
          </div>
        </section>
      )}

      {/* 5. Le coffret à composer */}
      {gift && (
        <section className="bg-foret-950 text-ivoire">
          <div className="container grid items-center gap-10 py-16 md:py-28 lg:grid-cols-2 lg:gap-20">
            <Reveal className="mx-auto w-full max-w-[520px]">
              <Link href={`/produit/${gift.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-foret-900">
                {gift.images[0] && <Image src={gift.images[0]} alt={gift.name} fill sizes="(min-width:1024px) 40vw, 90vw" className="object-cover" style={focusStyle(gift.images[0])} />}
              </Link>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="display text-[42px] md:text-[64px]">{gift.name}</h2>
              {gift.description && <p className="mt-6 max-w-md text-[16px] leading-relaxed text-or-100/85">{gift.description}</p>}
              <p className="mt-7 font-semibold text-[32px] text-or-300">{formatPrice(gift.price)}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={`/produit/${gift.slug}`} className="btn-gold px-8">
                  Composer mon coffret <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/collections/coffrets" className="btn-outline-light">
                  Tous les coffrets
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 6. Nouveautés */}
      {newest.length > 0 && (
        <section className="py-16 md:py-28">
          <div className="container">
            <h2 className="display text-[38px] text-foret-900 md:text-[56px]">Nouveautés</h2>
            <RevealGroup className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-14 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
              {newest.map((p) => (
                <RevealItem key={p.id}>
                  <ProductCard product={p} sizes="(min-width:1024px) 24vw, (min-width:768px) 33vw, 50vw" />
                </RevealItem>
              ))}
            </RevealGroup>
            <div className="mt-12 text-center">
              <Link href="/boutique" className="btn-outline px-9">
                Tous les parfums <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 7. La maison */}
      <section className="border-t border-sable bg-ivoire">
        <div className="container grid items-center gap-10 py-16 md:py-28 lg:grid-cols-2 lg:gap-20">
          <Reveal className="mx-auto w-full max-w-[460px] lg:order-2">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-full bg-foret-900">
              <Image src={maison.url} alt="Les flacons Ahmed El Jariri" fill sizes="(min-width:1024px) 36vw, 90vw" className="object-cover" style={imageStyle(maison)} />
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="display text-[38px] text-foret-900 md:text-[56px]">La maison El Jariri</h2>
            <p className="mt-7 max-w-lg text-[16px] leading-relaxed text-taupe">
              Jeune maison de parfumerie marocaine, Ahmed El Jariri défend un luxe accessible : des extraits de parfum concentrés, inspirés des plus grandes
              maisons, pour elle, pour lui et à partager.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/maison" className="btn-primary">
                Notre maison <ArrowRight className="h-4 w-4" />
              </Link>
              {instagram && (
                <a href={instagram} target="_blank" rel="noopener noreferrer" className="btn-outline">
                  <InstagramIcon className="h-4 w-4" /> {STORE.instagramHandle}
                </a>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. Nos engagements */}
      <section className="border-t border-sable bg-ivoire">
        <RevealGroup className="container grid grid-cols-1 gap-x-10 gap-y-8 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(({ icon: Icon, title, text }) => (
            <RevealItem key={title} className="flex gap-4">
              <Icon className="mt-1 h-6 w-6 shrink-0 text-or-600" strokeWidth={1.4} />
              <div>
                <h3 className="font-serif text-[21px] leading-tight text-foret-900">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-taupe">{text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </section>

      {/* 9. La boutique */}
      {HAS_ADDRESS && (
        <section className="container py-16 md:py-28">
          <div className="grid overflow-hidden rounded-[2rem] bg-champagne lg:grid-cols-2">
            <div className="p-7 md:p-14">
              <h2 className="display text-[36px] text-foret-900 md:text-[48px]">Venez nous voir</h2>
              <p className="mt-4 max-w-sm text-[16px] leading-relaxed text-taupe">Sentez les parfums sur place et laissez-vous conseiller.</p>
              <ul className="mt-8 space-y-4 text-[16px] text-encre">
                <li className="flex gap-3">
                  <MapPin className="mt-1 h-[18px] w-[18px] shrink-0 text-or-700" strokeWidth={1.6} />
                  <span>
                    {STORE.addressLine1}
                    <br />
                    {STORE.addressLine2}
                  </span>
                </li>
                {STORE.hours && (
                  <li className="flex items-center gap-3">
                    <Clock className="h-[18px] w-[18px] text-or-700" strokeWidth={1.6} /> Ouvert de {STORE.hours}
                  </li>
                )}
                {STORE.phone && (
                  <li className="flex items-center gap-3">
                    <Phone className="h-[18px] w-[18px] text-or-700" strokeWidth={1.6} />
                    <a href={STORE.phoneHref} className="font-semibold tabular-nums hover:text-or-700">
                      {STORE.phone}
                    </a>
                  </li>
                )}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <a href={STORE.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  Itinéraire <ArrowRight className="h-4 w-4" />
                </a>
                <a href={STORE.phoneHref} className="btn-outline">
                  <Phone className="h-4 w-4" /> Appeler
                </a>
              </div>
            </div>
            <iframe
              src={STORE.mapsEmbed}
              title="Plan d'accès à la boutique Ahmed El Jariri"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-[320px] w-full border-0 lg:h-full lg:min-h-[480px]"
            />
          </div>
        </section>
      )}
    </>
  );
}
