const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The bundled Quran database ships as an asset, so Metro must treat .db as one.
// `wasm` is needed only by the web target, where expo-sqlite runs on wa-sqlite.
config.resolver.assetExts.push('db', 'wasm');

module.exports = config;
