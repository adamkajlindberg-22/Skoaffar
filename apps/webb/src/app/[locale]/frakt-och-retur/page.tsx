import { textsida } from "@/text/Textsida";

const { Sida, meta } = textsida("frakt", "/frakt-och-retur", { bild: "paket", block: true });
export const generateMetadata = meta;
export default Sida;
