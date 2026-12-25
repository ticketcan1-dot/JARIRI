"use client";

import { ChevronDown } from "lucide-react";
import { createContext, useContext } from "react";
import { joinChoice, splitChoice } from "@/lib/choice";
import { cn } from "@/lib/cn";

/** Noms des parfums de la boutique, proposés dans les coffrets qui n'ont pas leur propre liste. */
const PerfumesContext = createContext<string[]>([]);
export const PerfumesProvider = PerfumesContext.Provider;

type Props = {
  id: string;
  count: number;
  /** Choix propres au coffret ; vide = tous les parfums */
  choices?: string[];
  value: string | null | undefined;
  onChange: (choice: string | null) => void;
  compact?: boolean;
  className?: string;
};

/** Coffret « au choix » : une liste par parfum. Une place vide reste possible, elle est précisée ensuite par téléphone. */
export function ChoiceFields({ id, count, choices, value, onChange, compact, className }: Props) {
  const perfumes = useContext(PerfumesContext);
  const options = choices?.length ? choices : perfumes;
  const own = Boolean(choices?.length);
  const parts = splitChoice(value, count);

  return (
    <div className={cn("grid", compact ? "gap-1.5" : "gap-2", className)}>
      {parts.map((part, i) => {
        const label = own ? (count > 1 ? `Choix ${i + 1}` : "Votre choix") : `Parfum ${i + 1}`;
        return (
          <span key={i} className="relative block min-w-0">
            <label htmlFor={`${id}-${i}`} className="sr-only">
              {label}
            </label>
            <select
              id={`${id}-${i}`}
              value={part}
              onChange={(e) => onChange(joinChoice(parts.map((p, k) => (k === i ? e.target.value : p))))}
              className={cn(
                "w-full cursor-pointer appearance-none truncate border bg-white pl-3 pr-9 focus:border-foret-900 focus:outline-none",
                compact ? "min-h-[40px] rounded-lg text-[16px] sm:text-[14px]" : "min-h-[50px] rounded-xl text-[16px]",
                part ? "border-foret-900 text-encre" : "border-sable text-taupe"
              )}
            >
              <option value="">{label} · à préciser</option>
              {part && !options.includes(part) && <option value={part}>{part}</option>}
              {options.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-or-700" strokeWidth={1.6} aria-hidden />
          </span>
        );
      })}
    </div>
  );
}
