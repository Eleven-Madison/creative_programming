const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.sourceExts.push('geojson');
config.transformer.babelTransformerPath = require.resolve('./geojson-transformer');

module.exports = config;
