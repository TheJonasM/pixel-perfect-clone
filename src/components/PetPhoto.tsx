import type { ComponentProps } from "react";
import fallbackPhoto from "@/assets/pet-1.jpg";

type PetPhotoProps = Omit<ComponentProps<"img">, "src"> & { src: string };

export function PetPhoto({ src, onError, ...props }: PetPhotoProps) {
  return (
    <img
      {...props}
      src={src}
      onError={(event) => {
        onError?.(event);
        if (event.currentTarget.dataset["fallback"] !== "used") {
          event.currentTarget.dataset["fallback"] = "used";
          event.currentTarget.src = fallbackPhoto;
        }
      }}
    />
  );
}
