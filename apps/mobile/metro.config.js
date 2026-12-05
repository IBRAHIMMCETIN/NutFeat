// Expo monorepo desteği (pnpm workspace) + NativeWind CSS derleyicisi.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
const sharedSrc = `${path.sep}packages${path.sep}shared${path.sep}src${path.sep}`;

// packages/shared NodeNext ESM kuralı gereği göreli importlarda `.js` uzantısı kullanır (kaynak `.ts`).
// Metro bunu kendiliğinden çözmez; shared kaynaklarında `./x.js` → `./x.ts` eşlemesi yapılır.
const upstreamResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName.startsWith(".") &&
    moduleName.endsWith(".js") &&
    context.originModulePath.includes(sharedSrc)
  ) {
    try {
      return context.resolveRequest(context, `${moduleName.slice(0, -3)}.ts`, platform);
    } catch {
      // .ts karşılığı yoksa varsayılan çözümlemeye düş.
    }
  }
  return (upstreamResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: "./global.css" });
