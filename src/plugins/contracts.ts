export type PluginKind = 'admin';

export type PluginManifestV1 = {
  manifestVersion: 1;
  id: string;
  kind: PluginKind;
  title: string;
  description?: string;
  version: string;
  server?: {
    entry: string;
  };
  ui?: {
    entry: string;
  };
};

export type InstalledPlugin = {
  id: string;
  kind: PluginKind;
  title: string;
  version: string;
  rootDir: string;
  manifest: PluginManifestV1;
};
