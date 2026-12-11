import type { AssetsManifestV1, AssetPackManifestEntry } from './assetsManifest';
import semver from 'semver';

export function isAssetsManifestV1(x: any): x is AssetsManifestV1 {
  return (
    x &&
    typeof x === 'object' &&
    x.manifestVersion === 1 &&
    typeof x.generatedAt === 'string' &&
    Array.isArray(x.packs)
  );
}

export function pickCompatiblePack(args: {
  manifest: AssetsManifestV1;
  packId: string;
  appVersion: string;
}): AssetPackManifestEntry | null {
  const appV = semver.coerce(args.appVersion)?.version;
  if (!appV) return null;

  const candidates = args.manifest.packs.filter((p) => p.id === args.packId);
  const compatible = candidates.filter((p) => {
    if (p.appRange) {
      return semver.satisfies(appV, p.appRange, { includePrerelease: true });
    }
    const minV = p.minAppVersion ? semver.coerce(p.minAppVersion)?.version : null;
    const maxV = p.maxAppVersion ? semver.coerce(p.maxAppVersion)?.version : null;
    if (minV && semver.lt(appV, minV)) return false;
    if (maxV && semver.gt(appV, maxV)) return false;
    return true;
  });

  if (compatible.length === 0) return null;
  // pick highest pack version
  return compatible
    .slice()
    .sort((a, b) => semver.rcompare(semver.coerce(a.version)?.version || '0.0.0', semver.coerce(b.version)?.version || '0.0.0'))[0];
}
