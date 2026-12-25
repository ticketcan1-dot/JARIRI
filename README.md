# Ahmed El Jariri Perfumes : boutique en ligne

Next.js 15 · Supabase · Tailwind. Film d'accueil au défilement, panier, commande express (paiement à la livraison),
coffrets à composer, espace client et administration (produits, collections, commandes, livraisons, statistiques).

## Installation

1. `npm install`
2. Copier `.env.example` en `.env.local` et renseigner l'URL et les clés Supabase.
3. Supabase → **SQL Editor** : exécuter `supabase/installation.sql` (peut être relancé sans rien effacer).
4. Créer le compte administrateur : `npm run create-admin` (utilise `ADMIN_EMAIL` / `ADMIN_PASSWORD` de `.env.local`).
5. `npm run dev` puis http://localhost:3000. L'admin est sur `/admin`.

Sans clés Supabase, le site s'affiche avec `data/catalog.json`, mais on ne peut pas commander.

## Changer quelque chose

- Produits, prix, stock, photos, coffrets à composer, collections, ordre de l'accueil : dans `/admin`
- Téléphone, adresse, réseaux sociaux : `lib/constants.ts`
- Film de l'accueil : `public/film` et `content/film.js` (une scène par collection)
- Photos : format vertical 4:5, 1080 × 1350 px, produit entier au milieu

## Déploiement (Vercel)

Variables : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`
(+ `SMTP_USER`, `SMTP_PASS` pour les e-mails de confirmation, `NEXT_PUBLIC_META_PIXEL_ID` si besoin).
Ne jamais mettre la clé secrète (`sb_secret_…`) sur Vercel ni dans le code.
