import { textsida } from "@/text/Textsida";

const { Sida, meta } = textsida("om", "/om-oss", { bild: "verkstad", bolag: true });
export const generateMetadata = meta;
export default Sida;
