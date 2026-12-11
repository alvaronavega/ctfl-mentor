export type AssetPackManifestEntry = {
  id: string;
  version: string;
  url: string;
  sha256?: string;
  appRange?: string; // semver range, e.g. ">=0.4.0 <0.5.0"
  minAppVersion?: string;
  maxAppVersion?: string;
};

export type AssetsManifestV1 = {
  manifestVersion: 1;
  generatedAt: string;
  packs: AssetPackManifestEntry[];
};
