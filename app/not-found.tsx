import Link from "next/link";
import { LogoFull } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-foret-900 px-6 text-center">
      <LogoFull tone="light" className="w-[200px]" />
      <p className="mt-10 text-[90px] font-semibold leading-none text-or-400">404</p>
      <h1 className="mt-4 font-serif text-3xl text-ivoire">Cette page s’est égarée</h1>
      <p className="mt-3 max-w-sm text-[15px] text-or-100/80">Le parfum ou la page que vous cherchez n&apos;existe pas ou n&apos;est plus disponible.</p>
      <Link href="/" className="btn-gold mt-10">
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
