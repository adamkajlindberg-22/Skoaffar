import { textsida } from "@/text/Textsida";

const { Sida, meta } = textsida("frakt", "/frakt-och-retur", { bild: "paket" });
export const generateMetadata = meta;
export default Sida;
