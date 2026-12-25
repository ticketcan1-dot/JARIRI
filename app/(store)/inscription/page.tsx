import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { getHomeImages } from "@/lib/data";

export const metadata: Metadata = { title: "Créer un compte" };

export default async function SignupPage() {
  const { compte } = await getHomeImages();
  return (
    <AuthShell image={compte}>
      <p className="eyebrow text-or-700">Inscription</p>
      <h1 className="display mt-4 text-[40px] text-foret-900 md:text-[48px]">Créer votre compte</h1>
      <p className="mb-10 mt-3 text-[15px] text-taupe">Suivez vos commandes et commandez plus rapidement.</p>
      <SignupForm />
    </AuthShell>
  );
}
