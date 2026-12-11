import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import type { InstalledPlugin, PluginManifestV1 } from './contracts';
import { getPluginsDir, loadInstalledPlugins } from './pluginLoader';

export type InstallPluginPackArgs = {
  projectRoot: string;
  packFilePath: string;
  expectedSha256?: string;
  pluginsDir?: string;
};

function normalizeSha256(x: string) {
  return x.trim().toLowerCase().replace(/^sha256:/, '');
}

function sha256File(filePath: string) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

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

export function installPluginPack({
  projectRoot,
  packFilePath,
  expectedSha256,
  pluginsDir,
}: InstallPluginPackArgs): InstalledPlugin {
  if (!fs.existsSync(packFilePath)) {
    throw new Error(`Plugin pack não encontrado: ${packFilePath}`);
  }

  if (expectedSha256) {
    const actual = sha256File(packFilePath);
    if (normalizeSha256(actual) !== normalizeSha256(expectedSha256)) {
      throw new Error(`SHA256 do pack não confere. esperado=${expectedSha256} atual=${actual}`);
    }
  }

  const pluginsRoot = getPluginsDir(projectRoot, pluginsDir);
  fs.mkdirSync(pluginsRoot, { recursive: true });

  const stageDir = path.join(pluginsRoot, `.stage-${Date.now()}-${crypto.randomUUID()}`);
  fs.mkdirSync(stageDir, { recursive: true });

  try {
    // Expect pack root contains manifest.json at top-level
    execFileSync('tar', ['-xzf', packFilePath, '-C', stageDir], {
      stdio: 'ignore',
    });

    const manifestPath = path.join(stageDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      throw new Error('manifest.json não encontrado na raiz do pack (esperado na raiz do .tar.gz)');
    }

    const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    if (!isPluginManifestV1(raw)) {
      throw new Error('manifest.json inválido (manifestVersion=1)');
    }

    const destDir = path.join(pluginsRoot, raw.id);
    if (fs.existsSync(destDir)) {
      fs.rmSync(destDir, { recursive: true, force: true });
    }

    fs.renameSync(stageDir, destDir);

    const installed = loadInstalledPlugins({ projectRoot, pluginsDir }).find((p) => p.id === raw.id);
    if (!installed) {
      throw new Error('Falha ao instalar plugin (não apareceu no scan após mover).');
    }
    return installed;
  } catch (err) {
    // cleanup stage
    try {
      if (fs.existsSync(stageDir)) fs.rmSync(stageDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup failure
    }
    throw err;
  }
}
