import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type express from 'express';
import type { InstalledPlugin } from './contracts';
import { loadInstalledPlugins } from './pluginLoader';

import type { AuthMode } from '../auth/contracts';

function parseBoolEnv(name: string, defaultValue = false): boolean {
  const raw = (process.env[name] || '').trim().toLowerCase();
  if (!raw) return defaultValue;
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on';
}

function parseAllowedServerPluginIdsFromEnv(): Set<string> {
  const raw = (process.env.RW_ALLOWED_SERVER_PLUGIN_IDS || '').trim();
  const ids = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set(ids);
}

function assertServerPluginExecutionAllowedOrThrow(pluginId: string) {
  // Default deny: server-side plugin execution is an RCE boundary and must be explicitly enabled.
  const enabled = parseBoolEnv('RW_ENABLE_SERVER_PLUGINS', false);
  if (!enabled) {
    throw new Error(
      'Server plugin execution is disabled by default. To enable, set RW_ENABLE_SERVER_PLUGINS=true and (recommended) configure RW_ALLOWED_SERVER_PLUGIN_IDS.'
    );
  }

  const allowAll = parseBoolEnv('RW_ALLOW_ALL_SERVER_PLUGINS', false);
  if (allowAll) return;

  const allowed = parseAllowedServerPluginIdsFromEnv();
  if (!allowed.size || !allowed.has(pluginId)) {
    throw new Error(
      `Server plugin execution blocked by policy for plugin id "${pluginId}". Allowlist with RW_ALLOWED_SERVER_PLUGIN_IDS or set RW_ALLOW_ALL_SERVER_PLUGINS=true (not recommended).`
    );
  }
}

function resolvePluginEntryPath(pluginRootDir: string, entry: string): string {
  const rawEntry = String(entry || '').trim();
  if (!rawEntry) {
    throw new Error('Invalid plugin server entry: empty');
  }
  if (path.isAbsolute(rawEntry)) {
    throw new Error('Invalid plugin server entry: absolute paths are not allowed');
  }
  const normalizedEntry = rawEntry.replace(/\\/g, '/');
  if (normalizedEntry.includes('\u0000') || normalizedEntry.includes('\0') || normalizedEntry.includes('\x00')) {
    throw new Error('Invalid plugin server entry: NUL byte');
  }
  if (normalizedEntry.split('/').some((seg) => seg === '..')) {
    throw new Error('Invalid plugin server entry: path traversal is not allowed');
  }
  if (!/^[a-zA-Z0-9_./-]+$/.test(normalizedEntry)) {
    throw new Error('Invalid plugin server entry: contains illegal characters');
  }
  // Defense-in-depth: only allow importing JavaScript module types.
  if (!/\.(mjs|cjs|js)$/i.test(normalizedEntry)) {
    throw new Error('Invalid plugin server entry: only .js/.mjs/.cjs entrypoints are allowed');
  }
  const resolvedRoot = path.resolve(pluginRootDir);
  const resolvedEntryPath = path.resolve(resolvedRoot, normalizedEntry);
  const rel = path.relative(resolvedRoot, resolvedEntryPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Invalid plugin server entry: resolves outside plugin root');
  }
  return resolvedEntryPath;
}

export type ServerPluginContext = {
  app: express.Express;
  authMode: AuthMode;
};

export type ServerPluginModule = {
  registerServer?: (ctx: ServerPluginContext) => void | Promise<void>;
};

export async function registerServerPlugins(args: {
  app: express.Express;
  projectRoot: string;
  authMode: AuthMode;
  plugins?: InstalledPlugin[];
}): Promise<{ loaded: Array<{ id: string; version: string; kind: string }> }> {
  const plugins = args.plugins || loadInstalledPlugins({ projectRoot: args.projectRoot });
  const loaded: Array<{ id: string; version: string; kind: string }> = [];

  for (const plugin of plugins) {
    const entry = plugin.manifest.server?.entry;
    if (!entry) continue;

    assertServerPluginExecutionAllowedOrThrow(plugin.id);

    const entryPath = resolvePluginEntryPath(plugin.rootDir, entry);
    const mod = (await import(pathToFileURL(entryPath).href)) as ServerPluginModule;
    if (typeof mod?.registerServer === 'function') {
      await mod.registerServer({ app: args.app, authMode: args.authMode });
      loaded.push({ id: plugin.id, version: plugin.version, kind: plugin.kind });
    }
  }

  return { loaded };
}
