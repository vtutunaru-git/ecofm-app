const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
if (process.env.EXPO_PUBLIC_DEMO !== '1') {
  config.resolver.resolveRequest = (ctx, name, platform) =>
    /(^|\/)demo$/.test(name) && ctx.originModulePath.startsWith(path.join(__dirname, 'src'))
      ? { type: 'sourceFile', filePath: path.join(__dirname, 'src/demo.empty.ts') }
      : ctx.resolveRequest(ctx, name, platform);
}
module.exports = config;
