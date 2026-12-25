import type { OrderStatus } from "./types";

export const BRAND = {
  name: "Ahmed El Jariri",
  motto: "Parfums d’exception, accessibles à tous",
  email: "ahmedeljariri.infos@gmail.com",
};

/** Réseaux sociaux. Un lien vide n'est pas affiché. */
export const SOCIAL_LINKS: { label: string; href: string; icon: "instagram" | "facebook" | "tiktok" | "whatsapp" }[] = [
  { label: "Instagram", href: "https://www.instagram.com/eljaririperfumes/", icon: "instagram" },
  { label: "Facebook", href: "https://www.facebook.com/eljaririperfumes/", icon: "facebook" },
  { label: "TikTok", href: "", icon: "tiktok" },
  { label: "WhatsApp", href: "https://wa.me/212665315815", icon: "whatsapp" },
];

const STORE_ADDRESS = "35 Rue Atlas, Maârif, Casablanca 20250";

/** Boutique et contact. Un champ vide masque la partie du site qui l'utilise. */
export const STORE = {
  tagline: "Maison de parfum marocaine",
  instagramHandle: "@eljaririperfumes",
  storeName: "Ahmed El Jariri",
  addressLine1: "35 Rue Atlas, Maârif",
  addressLine2: "Casablanca 20250",
  hours: "",
  closed: "",
  contactName: "",
  phone: "06 65 31 58 15",
  phoneHref: "tel:+212665315815",
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE_ADDRESS)}`,
  mapsEmbed: `https://www.google.com/maps?q=${encodeURIComponent(STORE_ADDRESS)}&output=embed`,
};

export const HAS_ADDRESS = Boolean(STORE_ADDRESS);
export const HAS_PHONE = Boolean(STORE.phone);

export const SORT_OPTIONS = [
  { value: "", label: "Recommandés" },
  { value: "nouveautes", label: "Nouveautés" },
  { value: "prix-asc", label: "Prix croissant" },
  { value: "prix-desc", label: "Prix décroissant" },
] as const;

export const ORDER_STATUSES: Record<OrderStatus, { label: string; tone: string }> = {
  pending: { label: "En attente", tone: "bg-or-100 text-or-800 ring-or-300" },
  confirmed: { label: "Confirmée", tone: "bg-foret-50 text-foret-700 ring-foret-200" },
  postponed: { label: "Reportée", tone: "bg-sky-50 text-sky-800 ring-sky-200" },
  shipped: { label: "Expédiée", tone: "bg-sable text-encre ring-or-200" },
  delivered: { label: "Livrée", tone: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  cancelled: { label: "Annulée", tone: "bg-neutral-100 text-neutral-600 ring-neutral-300" },
};
