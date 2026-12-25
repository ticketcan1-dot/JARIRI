"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CART_BUMP_EVENT, cartItem, flyToCart } from "@/components/ui/QuickAdd";
import { LogoShape } from "@/components/ui/Logo";
import { COLORS } from "@/content/brand";
import { filmImage } from "@/content/film";
import { useCart } from "@/lib/cart";
import { BRAND } from "@/lib/constants";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { LENGTH, SCENES, openAt, progressAt, restAt, sceneAt, timeAt } from "./timeline";
import styles from "./Hero.module.css";

export type FilmScene = { key: string; name: string; href: string; count: number; product: Product | null };

/** Largeur du logo selon sa forme : haut et étroit, il prend autant de place qu'un logo large. */
const LOGO_SCALE = Math.sqrt(962 / 626 / 4.7);

const COLOR_VARS = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [`--${k}`, v]));

/**
 * Ouverture de l'accueil : le film avance avec le défilement et montre une collection par scène.
 * Le film suit le doigt, il ne bouge pas tout seul : il marche aussi quand l'iPhone a « Réduire les animations ».
 * Sans WebGL, il est dessiné plus simplement ; sur un très vieux téléphone, la première image reste.
 */
export function FilmHero({ scenes }: { scenes: FilmScene[] }) {
  const { add } = useCart();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const logo = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const captions = useRef<HTMLOListElement>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"film" | "simple" | "still">("film");
  const [active, setActive] = useState<string | null>(SCENES[0].key);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let player: any;
    let closed = false;
    const cleanups: (() => void)[] = [];
    const fail = () => {
      if (closed) return;
      setReady(false);
      setMode(mode === "film" ? "simple" : "still");
    };

    (async () => {
      if (mode === "still") return;
      if (!window.createImageBitmap) return setMode("still");
      const { default: Player } = await import("./player");
      const box = root.current;
      const view = stage.current;
      if (closed || !box || !view) return;
      const network = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      // Les textes et le logo suivent l'image affichée, pas le doigt : tout bouge ensemble
      const paint = (progress: number) => {
        const set = (name: string, value: number) => view.style.setProperty(name, value.toFixed(3));
        set("--away", Math.min(1, (progress * LENGTH) / 24));
        set("--open", openAt(timeAt(progress)));
        set("--end", Math.max(0, 1 - ((1 - progress) * LENGTH) / 24));
        setActive(sceneAt(progress));
      };
      try {
        player = new Player(canvas.current, {
          poster: poster.current,
          logo: logo.current,
          captions: captions.current,
          simple: mode === "simple",
          onFail: fail,
          onReady: () => setReady(true),
          onMove: (shown: number) => paint(shown),
          coarse: Boolean(network?.saveData || /2g/.test(network?.effectiveType || "")),
        });
      } catch {
        return fail();
      }

      const progressNow = () => {
        const r = box.getBoundingClientRect();
        return -r.top / (r.height - view.offsetHeight);
      };
      const onScroll = () => player.setProgress(Math.min(1, Math.max(0, progressNow())));
      onScroll();
      player.shown = player.progress; // page rouverte au milieu du film : pas de retour en arrière
      paint(player.progress);

      // Doigt levé entre deux produits : la page finit le chemin toute seule jusqu'au suivant
      let last = window.scrollY;
      let direction = 1;
      let fingers = 0;
      let timer = 0;
      const settle = () => {
        const progress = progressNow();
        if (fingers || progress <= 0 || progress >= 1) return;
        const target = restAt(progress, direction);
        if (target !== null) window.scrollTo({ top: box.offsetTop + target * (box.offsetHeight - view.offsetHeight), behavior: "smooth" });
      };
      const wait = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(settle, 110);
      };
      const onMove = () => {
        if (Math.abs(window.scrollY - last) > 1) direction = window.scrollY > last ? 1 : -1;
        last = window.scrollY;
        onScroll();
        wait();
      };
      const onTouch = (e: TouchEvent) => {
        fingers = e.touches.length;
        if (!fingers) wait();
      };
      const touches = ["touchstart", "touchend", "touchcancel"] as const;
      for (const name of touches) window.addEventListener(name, onTouch, { passive: true });
      const visible = new IntersectionObserver(([entry]) => (entry.isIntersecting && !document.hidden ? player.start() : player.stop()));
      visible.observe(box);
      const size = new ResizeObserver(() => {
        player.resize();
        onScroll();
      });
      for (const el of [canvas.current, poster.current, captions.current]) if (el) size.observe(el);
      const onVisibility = () => {
        const r = box.getBoundingClientRect();
        if (document.hidden) player.stop();
        else if (r.bottom > 0 && r.top < window.innerHeight) player.start();
      };
      const onPointer = (e: PointerEvent) => {
        if (e.pointerType === "mouse") player.setTilt((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      };
      window.addEventListener("scroll", onMove, { passive: true });
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      cleanups.push(() => {
        visible.disconnect();
        size.disconnect();
        window.clearTimeout(timer);
        window.removeEventListener("scroll", onMove);
        for (const name of touches) window.removeEventListener(name, onTouch);
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", onVisibility);
      });
    })();

    return () => {
      closed = true;
      cleanups.forEach((c) => c());
      player?.dispose();
    };
  }, [mode]);

  const jump = (i: number) => {
    const box = root.current;
    const view = stage.current;
    if (!box || !view) return;
    const [from, to] = SCENES[i].hold;
    window.scrollTo({ top: box.offsetTop + (i ? progressAt((from + to) / 2) : 0) * (box.offsetHeight - view.offsetHeight), behavior: "smooth" });
  };

  const quickAdd = (product: Product, from: HTMLElement) => {
    const item = cartItem(product);
    flyToCart(from, item.image, () => {
      add(item, 1, { open: false });
      window.dispatchEvent(new Event(CART_BUMP_EVENT));
    });
  };

  const [left, top, right, bottom] = SCENES[0].box;

  return (
    <section
      ref={root}
      id="film"
      className={styles.hero}
      data-mode={mode}
      style={{ ...COLOR_VARS, "--length": LENGTH, "--logo-scale": LOGO_SCALE.toFixed(3) } as React.CSSProperties}
      aria-label={BRAND.name}
    >
      <div ref={stage} className={styles.stage} data-ready={ready || undefined} data-scene={active || undefined}>
        {/* La première image est là dès la première seconde ; le film démarre exactement dessus */}
        <div className={styles.table}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={poster}
            className={styles.poster}
            src={filmImage(0)}
            alt="Flacon Ahmed El Jariri"
            fetchPriority="high"
            style={{ "--left": left, "--top": top, "--right": right, "--bottom": bottom, "--tall": 16 / 9 } as React.CSSProperties}
          />
        </div>
        <canvas key={mode} ref={canvas} className={styles.canvas} aria-hidden="true" />
        <div className={styles.shade} aria-hidden="true" />
        <div className={styles.veil} aria-hidden="true" />

        <h1 className={styles.brand}>
          <span ref={logo} className={styles.logo}>
            <LogoShape name="full" label={`${BRAND.name} Perfumes`} className="w-full text-or-300" />
          </span>
          <span className={styles.motto}>{BRAND.motto}</span>
        </h1>

        <ol ref={captions} className={styles.scenes}>
          {scenes.map((scene) => {
            const on = active === scene.key;
            const { product } = scene;
            return (
              <li key={scene.key} data-key={scene.key} className={styles.scene} data-on={on || undefined}>
                <h2>{scene.name}</h2>
                {product && (
                  <Link href={`/produit/${product.slug}`} className={styles.dish} tabIndex={on ? 0 : -1}>
                    {product.name}, <strong>{formatPrice(product.price)}</strong>
                  </Link>
                )}
                <div className={styles.buy}>
                  <Link href={scene.href} className="btn-gold" tabIndex={on ? 0 : -1}>
                    {scene.count > 1 ? `Voir les ${scene.count} ${scene.key === "coffrets" ? "coffrets" : "parfums"}` : "Découvrir"}
                  </Link>
                  {product &&
                    (product.choice_count ? (
                      <Link href={`/produit/${product.slug}`} className="btn-outline-light" tabIndex={on ? 0 : -1}>
                        Composer
                      </Link>
                    ) : (
                      <button type="button" className="btn-outline-light" tabIndex={on ? 0 : -1} aria-label={`Ajouter ${product.name} au panier`} onClick={(e) => quickAdd(product, e.currentTarget)}>
                        <Plus className="h-[18px] w-[18px]" aria-hidden /> Ajouter
                      </button>
                    ))}
                </div>
              </li>
            );
          })}
        </ol>

        {scenes.length > 1 && (
          <nav className={styles.steps} aria-label="Collections du film">
            {scenes.map((scene) => (
              <button key={scene.key} type="button" aria-current={active === scene.key || undefined} onClick={() => jump(SCENES.findIndex((s) => s.key === scene.key))}>
                <LogoShape name="mark" />
                <span>{scene.name}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
