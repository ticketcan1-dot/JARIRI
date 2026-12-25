import { cleanChoice } from "@/lib/choice";
import { formatPrice } from "@/lib/format";

/** Vide tant que le numéro de la boutique n'est pas renseigné : les boutons WhatsApp sont alors masqués. */
export const WHATSAPP_NUMBER = "212665315815";

type Line = { name: string; quantity: number; price: number; choice?: string | null };

/**
 * Lien WhatsApp avec un message de commande pré-rempli (français / arabe).
 * Les parfums choisis d'un coffret sont indiqués ; les champs vides restent
 * à compléter par le client.
 */
export function whatsappOrderUrl({
  lines,
  orderNumber,
  shipping = 0,
  name = "",
  city = "",
  address = "",
  phone = "",
}: {
  lines: Line[];
  orderNumber?: string;
  shipping?: number;
  name?: string;
  city?: string;
  address?: string;
  phone?: string;
}) {
  const total = lines.reduce((n, l) => n + l.price * l.quantity, 0) + shipping;
  const message = [
    "السلام عليكم، أريد تأكيد طلبي",
    orderNumber ? `Bonjour Ahmed El Jariri, je souhaite confirmer ma commande ${orderNumber} :` : "Bonjour Ahmed El Jariri, je souhaite commander :",
    "",
    ...lines.map((l) => `• ${l.name} × ${l.quantity}${cleanChoice(l.choice) ? ` (${cleanChoice(l.choice)})` : ""} · ${formatPrice(l.price * l.quantity)}`),
    `Livraison / التوصيل : ${shipping > 0 ? formatPrice(shipping) : "Offerte / مجاني"}`,
    `Total : ${formatPrice(total)} (paiement à la livraison)`,
    "",
    `Nom complet / الاسم الكامل : ${name.trim()}`,
    `Ville / المدينة : ${city.trim()}`,
    `Adresse / العنوان : ${address.trim()}`,
    `Téléphone / الهاتف : ${phone.trim()}`,
  ].join("\n");
  return WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}` : "";
}
