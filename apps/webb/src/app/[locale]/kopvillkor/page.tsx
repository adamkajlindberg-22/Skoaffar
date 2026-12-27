import { textsida } from "@/text/Textsida";

const { Sida, meta } = textsida("villkor", "/kopvillkor", { bolag: true });
export const generateMetadata = meta;
export default Sida;
