const appJson = require("./app.json");

const mapboxDownloadToken =
  process.env.MAPBOX_TOKEN ||
  process.env.RNMAPBOX_MAPS_DOWNLOAD_TOKEN ||
  process.env.MAPBOX_DOWNLOADS_TOKEN ||
  "";

if (process.env.EAS_BUILD && !mapboxDownloadToken) {
  throw new Error(
    "Missing MAPBOX_TOKEN. Create an EAS secret named MAPBOX_TOKEN with your Mapbox secret download token.",
  );
}

module.exports = {
  ...appJson.expo,
  plugins: appJson.expo.plugins.map((plugin) => {
    if (Array.isArray(plugin) && plugin[0] === "@rnmapbox/maps") {
      return [
        plugin[0],
        {
          ...plugin[1],
          RNMapboxMapsImpl: "mapbox",
          RNMapboxMapsDownloadToken: mapboxDownloadToken,
        },
      ];
    }

    return plugin;
  }),
};
