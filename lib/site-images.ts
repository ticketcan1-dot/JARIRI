import type { CSSProperties } from "react";
import { isImageUrl } from "./image-url";

/** Une photo du site : son adresse, le point de cadrage (en %) et le zoom (1 = photo entière dans le cadre, jusqu'à 3). */
export type SiteImage = { url: string; x: number; y: number; z: number; showFullImage?: boolean };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

export type SlotKey = "maison" | "compte";
export type HomeImages = Record<SlotKey, SiteImage>;

/** Un cadre d'affichage réel (largeur × hauteur en px) pour l'aperçu dans l'admin. */
export type Frame = { label: string; w: number; h: number };

/** Emplacements modifiables dans Admin → Photos du site, avec les proportions réelles des cadres. */
export const IMAGE_SLOTS: { key: SlotKey; title: string; where: string; frames: Frame[]; allowFullImage?: boolean }[] = [
  {
    key: "maison",
    title: "Photo « La maison »",
    where: "Accueil, section « La maison », et page Notre maison",
    frames: [{ label: "Ordinateur et téléphone", w: 280, h: 350 }],
  },
  {
    key: "compte",
    title: "Photo « Espace client »",
    where: "Pages Connexion et Créer un compte (sur ordinateur)",
    frames: [{ label: "Ordinateur", w: 320, h: 360 }],
  },
];

export const DEFAULT_HOME_IMAGES: HomeImages = {
  maison: { url: "/collections/unisexe.webp", x: 50, y: 50, z: 1 },
  compte: { url: "/collections/femmes.webp", x: 50, y: 50, z: 1 },
};

const clamp = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 50);

/** Fusionne les réglages enregistrés avec les valeurs par défaut (champs manquants ou invalides ignorés). */
export function normalizeHomeImages(value: unknown): HomeImages {
  const v = (value && typeof value === "object" ? value : {}) as Partial<Record<SlotKey, Partial<SiteImage>>>;
  const out = { ...DEFAULT_HOME_IMAGES };
  for (const { key, allowFullImage } of IMAGE_SLOTS) {
    const s = v[key];
    if (s && isImageUrl(s.url)) {
      const z = typeof s.z === "number" && Number.isFinite(s.z) ? Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s.z)) : 1;
      out[key] = {
        url: s.url,
        x: clamp(s.x),
        y: clamp(s.y),
        z,
        ...(allowFullImage && s.showFullImage === true ? { showFullImage: true } : {}),
      };
    }
  }
  return out;
}

/** Valeur CSS object-position du cadrage choisi. */
export const focus = (img: SiteImage) => `${img.x}% ${img.y}%`;

/**
 * Style à poser sur l'image (dans un cadre overflow-hidden) : cadrage + zoom.
 * Le zoom part du point de cadrage, la photo couvre donc toujours tout le cadre.
 * Utilisé à l'identique dans l'admin et sur la boutique : l'aperçu est exact.
 */
export const imageStyle = (img: SiteImage): CSSProperties =>
  img.showFullImage
    ? { objectFit: "contain", objectPosition: "center", transform: "none" }
    : {
        objectPosition: focus(img),
        transform: img.z > 1 ? `scale(${img.z})` : undefined,
        transformOrigin: focus(img),
      };
