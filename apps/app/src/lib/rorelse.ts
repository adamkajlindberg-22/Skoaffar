import { rorelse } from "@kardua/design";
import { Easing } from "react-native-reanimated";

/** Kurvan för allt som börjar fort och landar mjukt. Samma som på sajten. */
export const kurva = Easing.bezier(...rorelse.kurva);
/** Det som släpps med fingret fjädrar tillbaka. */
export const fjader = { duration: 400, dampingRatio: 0.8 } as const;
