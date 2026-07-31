module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        "babel-preset-expo",
        { jsxImportSource: "nativewind" },
      ],
      "nativewind/babel",
    ],
    plugins: [
      // Reanimated plugin MUST strictly be listed LAST
      "react-native-reanimated/plugin",
    ],
  };
};