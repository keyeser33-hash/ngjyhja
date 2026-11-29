// The 3D scene ships as one self-contained HTML file; Metro must treat .html as an asset so it can be bundled and loaded at run time.
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('html');
module.exports = config;
