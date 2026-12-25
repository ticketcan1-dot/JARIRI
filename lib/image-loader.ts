"use client";

type LoaderArgs = { src: string; width: number; quality?: number };

/**
 * Photos du stockage Supabase : redimensionnement automatique (WebP léger) seulement si le projet
 * Supabase est en plan Pro et que NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORM=1 ; sinon l'image originale
 * est servie (elle est déjà compressée à l'envoi dans l'admin).
 */
const SUPABASE_PUBLIC = "/storage/v1/object/public/";
const SUPABASE_RENDER = "/storage/v1/render/image/public/";

export default function imageLoader({ src: raw, width, quality }: LoaderArgs) {
  // Le cadrage (#f=…) ne sert qu'à l'affichage : on charge l'image sans
  const src = raw.split("#")[0];
  // Ex. 2,2 Mo en PNG → ~10 Ko en WebP pour une vignette : divise la bande passante Supabase
  if (src.includes(".supabase.co" + SUPABASE_PUBLIC)) {
    if (process.env.NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORM !== "1") return src;
    const url = new URL(src.replace(SUPABASE_PUBLIC, SUPABASE_RENDER));
    url.searchParams.set("width", String(Math.min(width, 2000)));
    url.searchParams.set("quality", String(quality || 70));
    url.searchParams.set("resize", "contain");
    return url.toString();
  }
  // Photos fournies avec le site : une version de 500 px existe pour les vignettes
  if (width <= 640 && /^\/(produits|collections)\/[a-z0-9-]+\.webp$/.test(src)) return src.replace(".webp", "-500.webp");
  const sep = src.includes("?") ? "&" : "?";
  return `${src}${sep}w=${width}`;
}
