import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type express from 'express';
import type { InstalledPlugin } from './contracts';
import { loadInstalledPlugins } from './pluginLoader';

import type { AuthMode } from '../auth/contracts';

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

    const entryPath = path.join(plugin.rootDir, entry);
    const mod = (await import(pathToFileURL(entryPath).href)) as ServerPluginModule;
    if (typeof mod?.registerServer === 'function') {
      await mod.registerServer({ app: args.app, authMode: args.authMode });
      loaded.push({ id: plugin.id, version: plugin.version, kind: plugin.kind });
    }
  }

  return { loaded };
}
