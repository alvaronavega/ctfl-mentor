import fs from 'node:fs';
import path from 'node:path';
import type { InstalledPlugin, PluginManifestV1 } from './contracts';

export type LoadInstalledPluginsOptions = {
  projectRoot: string;
  pluginsDir?: string;
  /**
   * When true, includes sensitive absolute filesystem paths (rootDir) and the full parsed manifest.
   * Defaults to false to reduce accidental exposure via HTTP responses/logging.
   */
  includeSensitivePaths?: boolean;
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
  const root = path.resolve(projectRoot);
  const baseDefault = path.resolve(root, 'plugins');

  const requested = pluginsDir ? path.resolve(root, pluginsDir) : baseDefault;

  // If the target exists, canonicalize both sides to defend against symlink tricks.
  let realRoot = root;
  try {
    realRoot = fs.realpathSync(root);
  } catch {
    // ignore; fall back to resolved path
  }

  let realRequested = requested;
  try {
    if (fs.existsSync(requested)) realRequested = fs.realpathSync(requested);
  } catch {
    // ignore; fall back to resolved path
  }

  const rootWithSep = realRoot.endsWith(path.sep) ? realRoot : realRoot + path.sep;
  if (!(realRequested === realRoot || realRequested.startsWith(rootWithSep))) {
    throw new Error('pluginsDir inválido: deve ficar dentro de projectRoot');
  }

  // Enforce that plugins live under <projectRoot>/plugins
  const defaultWithSep = baseDefault.endsWith(path.sep) ? baseDefault : baseDefault + path.sep;
  if (!(realRequested === baseDefault || realRequested.startsWith(defaultWithSep))) {
    throw new Error('pluginsDir inválido: deve ficar dentro de <projectRoot>/plugins');
  }

  return realRequested;
}

export function loadInstalledPlugins(opts: LoadInstalledPluginsOptions): InstalledPlugin[] {
  const pluginsRoot = getPluginsDir(opts.projectRoot, opts.pluginsDir);
  if (!fs.existsSync(pluginsRoot)) return [];

  const includeSensitivePaths = Boolean(opts.includeSensitivePaths);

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

    const base = {
      id: raw.id,
      kind: raw.kind,
      title: raw.title,
      version: raw.version,
    };

    if (includeSensitivePaths) {
      plugins.push({
        ...base,
        rootDir,
        manifest: raw,
      } as InstalledPlugin);
    } else {
      plugins.push(base as InstalledPlugin);
    }
  }

  return plugins;
}
