import Image from "next/image";
import { Terrain } from "@/components/terrain";

type PhotoProps = {
  image: { src: string; alt: string; subject: string; illustrative?: boolean };
  variant: number;
  sizes?: string;
  className?: string;
};

export function Photo({
  image,
  variant,
  sizes = "(max-width: 850px) 88vw, 48vw",
  className
}: PhotoProps) {
  return (
    <div className={className ? `photo-frame ${className}` : "photo-frame"}>
      {image.src ? (
        <Image src={image.src} alt={image.alt} fill sizes={sizes} />
      ) : (
        <Terrain variant={variant} label={image.alt} />
      )}
    </div>
  );
}
