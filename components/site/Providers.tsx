"use client";

import { MotionConfig } from "framer-motion";
import { PerfumesProvider } from "@/components/shop/ChoiceFields";
import { CartProvider } from "@/lib/cart";

export function Providers({ perfumes, children }: { perfumes: string[]; children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="never">
      <PerfumesProvider value={perfumes}>
        <CartProvider>{children}</CartProvider>
      </PerfumesProvider>
    </MotionConfig>
  );
}
