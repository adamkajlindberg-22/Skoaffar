const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const paket = path.resolve(__dirname, "../../paket");
const config = getDefaultConfig(__dirname);

/*
 * Appen ligger utanför rotens npm-arbetsyta eftersom sajten har en annan React.
 * Metro ser därför bara den här mappen och paket/. Rotens node_modules bevakas inte, så React kan aldrig komma därifrån.
 */
config.watchFolders = [paket];
config.resolver.nodeModulesPaths = [path.join(__dirname, "node_modules")];
config.resolver.extraNodeModules = Object.fromEntries(["design", "passform", "shopify", "texter"].map((n) => [`@kardua/${n}`, path.join(paket, n)]));

module.exports = config;
