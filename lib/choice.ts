/**
 * Coffrets « au choix » : les parfums choisis sont gardés dans un seul texte, « Chance · Libre · Eros ».
 * Une place laissée vide (« Chance ·  · Eros ») sera précisée avec le client au téléphone ou sur WhatsApp.
 */
const SEP = " · ";

/** Texte enregistré -> une case par parfum. */
export function splitChoice(choice: string | null | undefined, count: number): string[] {
  const parts = (choice ?? "").split(SEP);
  return Array.from({ length: count }, (_, i) => parts[i]?.trim() ?? "");
}

/** Cases -> texte à enregistrer (rien si aucune case n'est remplie). */
export const joinChoice = (parts: string[]) => (parts.some(Boolean) ? parts.join(SEP) : null);

/** Texte à lire et à envoyer : seulement les parfums choisis. */
export const cleanChoice = (choice: string | null | undefined) =>
  (choice ?? "")
    .split("·")
    .map((p) => p.trim())
    .filter(Boolean)
    .join(SEP) || null;

/** Nombre de parfums encore à choisir. */
export const missingChoices = (choice: string | null | undefined, count: number | undefined) => (count ? splitChoice(choice, count).filter((p) => !p).length : 0);
