const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The bundled Quran database ships as an asset, so Metro must treat .db as one.
config.resolver.assetExts.push('db');

module.exports = config;
