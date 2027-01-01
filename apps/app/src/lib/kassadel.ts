/** Shopifys inbyggda kassa. Kastar ett fel där den saknas, som i Expo Go. */
export const kassadelen = () => require("@shopify/checkout-kit-react-native") as typeof import("@shopify/checkout-kit-react-native");
