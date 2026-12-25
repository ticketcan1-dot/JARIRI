import { cn } from "@/lib/cn";

/** Les trois formes du logo (fichiers SVG dans public/), dessinées dans la couleur du texte autour. */
const SHAPES = {
  full: { file: "/logo.svg", ratio: "962 / 626" },
  name: { file: "/logo-nom.svg", ratio: "962 / 214" },
  mark: { file: "/logo-monogramme.svg", ratio: "236 / 388" },
};

/** `className` donne la largeur (ou la hauteur) et la couleur. */
export function LogoShape({ name, className, label }: { name: keyof typeof SHAPES; className?: string; label?: string }) {
  const { file, ratio } = SHAPES[name];
  const mask = `url("${file}") center / contain no-repeat`;
  return (
    <span
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn("block bg-current", className)}
      style={{ aspectRatio: ratio, WebkitMask: mask, mask }}
    />
  );
}

/** Logo horizontal : monogramme à gauche, nom à droite (en-tête, menu mobile). */
export function Logo({ className, compact = false, tone = "dark" }: { className?: string; compact?: boolean; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex select-none items-center gap-2.5", tone === "dark" ? "text-foret-900" : "text-or-300", className)}>
      <LogoShape name="mark" className={cn("transition-all duration-500 ease-luxe", compact ? "h-9" : "h-9 lg:h-12", tone === "dark" && "text-or-600")} />
      <LogoShape name="name" className={cn("transition-all duration-500 ease-luxe", compact ? "w-[112px]" : "w-[112px] lg:w-[148px]")} />
    </span>
  );
}

/** Logo complet (monogramme au-dessus du nom) : pied de page, connexion, admin. */
export function LogoFull({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return <LogoShape name="full" label="Ahmed El Jariri Perfumes" className={cn("w-[180px]", tone === "dark" ? "text-foret-900" : "text-or-300", className)} />;
}
