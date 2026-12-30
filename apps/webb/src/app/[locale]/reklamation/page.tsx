import { Lagtavla } from "@/text/Lagtavla";
import { textsida } from "@/text/Textsida";

const { Sida, meta } = textsida("reklamation", "/reklamation", { bolag: true, sist: Lagtavla });
export const generateMetadata = meta;
export default Sida;
