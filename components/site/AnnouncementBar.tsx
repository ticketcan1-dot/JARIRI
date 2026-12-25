"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const MESSAGES = ["Livraison offerte partout au Maroc", "Paiement à la livraison", "Livré en 24 à 72 h", "Commandez par téléphone : 06 65 31 58 15"];

export function AnnouncementBar() {
  const pathname = usePathname();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setIndex((i) => (i + 1) % MESSAGES.length), 5000);
    return () => window.clearInterval(id);
  }, []);

  // Accueil : le film occupe tout l'écran dès le haut
  if (pathname === "/") return null;

  return (
    <div className="relative flex h-9 items-center justify-center overflow-hidden bg-foret-950 px-4 text-white">
      <AnimatePresence mode="wait">
        <motion.p
          key={index}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="truncate text-[12px] font-medium tracking-[0.04em]"
        >
          {MESSAGES[index]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
