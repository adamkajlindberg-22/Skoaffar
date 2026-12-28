import Image, { type ImageProps } from "next/image";
import { ton } from "@/lib/ton";

/** Ett foto. Som next/image, men platsen har fotots egna toner tills det är hämtat. */
// eslint-disable-next-line jsx-a11y/alt-text -- alt krävs av typen
export const Foto = (p: ImageProps) => <Image {...p} style={{ ...ton(p.src), ...p.style }} />;
