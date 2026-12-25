import { ArrowRight, Banknote, Clock, Gift, MapPin, MessageCircle, Phone, RefreshCw, Store, Truck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { WhatsAppIcon } from "@/components/ui/SocialIcons";
import { HAS_ADDRESS, SOCIAL_LINKS, STORE } from "@/lib/constants";
import { getHomeImages } from "@/lib/data";
import { imageStyle } from "@/lib/site-images";

export const metadata: Metadata = {
  title: "Notre maison",
  description: "Ahmed El Jariri, jeune maison de parfumerie marocaine : extraits de parfum concentrés, coffrets à composer et boutique au Maârif, à Casablanca.",
};

const SERVICES = [
  { icon: Truck, title: "Livraison offerte", text: "Partout au Maroc, en 24 à 72 h." },
  { icon: Banknote, title: "Paiement à la livraison", text: "Vous réglez votre commande à sa réception." },
  { icon: Gift, title: "Coffrets à composer", text: "Vous choisissez les parfums, nous préparons la boîte." },
  { icon: MessageCircle, title: "Conseil sur WhatsApp", text: "Dites-nous ce que vous aimez, nous vous guidons." },
  { icon: Store, title: "Essai en boutique", text: "Venez sentir les parfums avant de choisir." },
  { icon: RefreshCw, title: "Échange", text: "Flacon cassé ou erreur de parfum : prévenez-nous dans les 24 h avec une photo. Un parfum ouvert ne peut pas être repris." },
];

export const revalidate = 3600;

export default async function MaisonPage() {
  const { maison } = await getHomeImages();
  const whatsapp = SOCIAL_LINKS.find((s) => s.icon === "whatsapp")?.href;
  return (
    <>
      <section className="container grid items-center gap-10 py-12 md:py-20 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <h1 className="display text-[44px] text-foret-900 md:text-[68px]">Notre maison</h1>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-taupe">
            Ahmed El Jariri est une jeune maison de parfumerie marocaine. Elle défend une vision simple : le luxe doit être accessible. Ses extraits de parfum
            concentrés s&apos;inspirent des plus grandes maisons, pour elle, pour lui et à partager.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/boutique" className="btn-primary">
              Voir les parfums <ArrowRight className="h-4 w-4" />
            </Link>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-outline">
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> WhatsApp
              </a>
            )}
          </div>
        </Reveal>
        <Reveal delay={0.1} className="mx-auto w-full max-w-[460px]">
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full bg-foret-900">
            <Image src={maison.url} alt="Les flacons Ahmed El Jariri" fill priority sizes="(min-width:1024px) 460px, 90vw" className="object-cover" style={imageStyle(maison)} />
          </div>
        </Reveal>
      </section>

      <section id="services" className="scroll-mt-32 bg-ivoire py-16 md:py-24">
        <div className="container">
          <h2 className="display text-[34px] text-foret-900 md:text-[48px]">Nos services</h2>
          <RevealGroup className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map(({ icon: Icon, title, text }) => (
              <RevealItem key={title} className="flex gap-4">
                <Icon className="mt-1 h-6 w-6 shrink-0 text-or-600" strokeWidth={1.4} />
                <div>
                  <h3 className="font-serif text-[21px] leading-tight text-foret-900">{title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-taupe">{text}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {HAS_ADDRESS && (
        <section id="boutique" className="container scroll-mt-32 py-16 md:py-24">
          <div className="grid overflow-hidden rounded-[2rem] bg-foret-950 text-ivoire lg:grid-cols-2">
            <div className="p-7 md:p-14">
              <h2 className="display text-[34px] md:text-[48px]">La boutique</h2>
              <ul className="mt-8 space-y-4 text-[16px] text-or-100/90">
                <li className="flex gap-4">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-or-300" strokeWidth={1.6} />
                  <span>
                    {STORE.addressLine1}
                    <br />
                    {STORE.addressLine2}
                  </span>
                </li>
                {STORE.hours && (
                  <li className="flex gap-4">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-or-300" strokeWidth={1.6} /> Ouvert de {STORE.hours}
                  </li>
                )}
                <li className="flex gap-4">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-or-300" strokeWidth={1.6} />
                  <a href={STORE.phoneHref} className="tabular-nums hover:text-white">
                    {STORE.phone}
                  </a>
                </li>
              </ul>
              <div className="mt-10 flex flex-wrap gap-3">
                <a href={STORE.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-gold">
                  Itinéraire
                </a>
                <a href={STORE.phoneHref} className="btn-outline-light">
                  <Phone className="h-4 w-4" /> Appeler
                </a>
              </div>
            </div>
            <iframe
              src={STORE.mapsEmbed}
              title="Plan d'accès à la boutique Ahmed El Jariri"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-[340px] w-full border-0 lg:h-full lg:min-h-[480px]"
            />
          </div>
        </section>
      )}
    </>
  );
}
