import Image from "next/image";
import { imageStyle, type SiteImage } from "@/lib/site-images";
import { Reveal } from "@/components/ui/Reveal";

/** Mise en page écran partagé : photo à gauche, formulaire à droite. */
export function AuthShell({ image, children }: { image: SiteImage; children: React.ReactNode }) {
  return (
    <div className="grid min-h-[calc(100svh-36px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-foret-950 lg:block">
        <Image src={image.url} style={imageStyle(image)} alt="" fill priority sizes="50vw" className="object-cover" />
      </div>
      <div className="flex items-center justify-center px-5 py-14 md:px-12">
        <Reveal className="w-full max-w-md" y={20}>
          {children}
        </Reveal>
      </div>
    </div>
  );
}
