import path from "node:path";
import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Un autre package-lock.json existe dans le dossier parent : on fixe la racine du projet
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  images: {
    // Loader maison : Supabase Storage sert l'original, les photos du site ont une petite version.
    // Évite de consommer le quota d'optimisation d'images de Vercel.
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
  },
  eslint: { ignoreDuringBuilds: true },
  async headers() {
    const year = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    const month = [{ key: "Cache-Control", value: "public, max-age=2592000" }];
    return [
      // L'adresse des images du film change avec le film : elles peuvent rester un an sur le téléphone
      { source: "/film/:path*", headers: year },
      { source: "/:dir(produits|collections)/:path*", headers: month },
    ];
  },
};

export default nextConfig;
