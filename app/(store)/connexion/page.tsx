import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { getHomeImages } from "@/lib/data";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ suivant?: string }> }) {
  const [{ suivant }, { compte }] = await Promise.all([searchParams, getHomeImages()]);
  return (
    <AuthShell image={compte}>
      <p className="eyebrow text-or-700">Espace client</p>
      <h1 className="display mt-4 text-[40px] text-foret-900 md:text-[48px]">Bon retour parmi nous</h1>
      <p className="mb-10 mt-3 text-[15px] text-taupe">Connectez-vous pour suivre vos commandes.</p>
      <LoginForm next={suivant?.startsWith("/") ? suivant : "/compte"} />
    </AuthShell>
  );
}
