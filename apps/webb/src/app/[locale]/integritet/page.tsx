import { textsida } from "@/text/Textsida";

const { Sida, meta } = textsida("integritet", "/integritet", { bolag: true });
export const generateMetadata = meta;
export default Sida;
