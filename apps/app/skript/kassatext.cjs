const { AndroidConfig, withStringsXml } = require("expo/config-plugins");

/* Shopifys kassa på Android har bara ett engelskt namn på stängknappen. Skärmläsaren läser upp det. Den svenska texten ligger i texter/system.sv.json,
   och Android kräver att samma text också finns utan språk. */
module.exports = (config) =>
  withStringsXml(config, (c) => {
    c.modResults = AndroidConfig.Strings.setStringItem([{ $: { name: "checkout_close", translatable: "true" }, _: "Close checkout" }], c.modResults);
    return c;
  });
