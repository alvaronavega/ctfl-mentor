import fs from 'node:fs';
import path from 'node:path';
import type { InstalledPlugin, PluginManifestV1 } from './contracts';

export type LoadInstalledPluginsOptions = {
  projectRoot: string;
  pluginsDir?: string;
};

function isPluginManifestV1(x: any): x is PluginManifestV1 {
  return (
    x &&
    typeof x === 'object' &&
    x.manifestVersion === 1 &&
    typeof x.id === 'string' &&
    typeof x.kind === 'string' &&
    typeof x.title === 'string' &&
    typeof x.version === 'string'
  );
}

export function getPluginsDir(projectRoot: string, pluginsDir?: string) {
  return pluginsDir || path.join(projectRoot, 'plugins');
}

export function loadInstalledPlugins(opts: LoadInstalledPluginsOptions): InstalledPlugin[] {
  const pluginsRoot = getPluginsDir(opts.projectRoot, opts.pluginsDir);
  if (!fs.existsSync(pluginsRoot)) return [];

  const entries = fs.readdirSync(pluginsRoot, { withFileTypes: true });
  const plugins: InstalledPlugin[] = [];

  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const rootDir = path.join(pluginsRoot, ent.name);
    const manifestPath = path.join(rootDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) continue;

    let raw: any;
    try {
      raw = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    } catch {
      continue;
    }

    if (!isPluginManifestV1(raw)) continue;

    plugins.push({
      id: raw.id,
      kind: raw.kind,
      title: raw.title,
      version: raw.version,
      rootDir,
      manifest: raw,
    });
  }

  return plugins;
}
