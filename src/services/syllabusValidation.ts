import crypto from 'node:crypto';

import type { SyllabusExtractedDoc } from './syllabusImportService';

export interface SyllabusValidationIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
  path?: string;
}

export interface SyllabusPreview {
  ok: boolean;
  version: string | null;
  itemCount: number;
  issues: SyllabusValidationIssue[];
  summary: {
    modules: number;
    lessons: number;
    objectives: number;
    questions: number;
  };
  fingerprint: string | null;
}

export function validateExtractedDoc(raw: any): { doc: SyllabusExtractedDoc | null; preview: SyllabusPreview } {
  const issues: SyllabusValidationIssue[] = [];

  if (!raw || typeof raw !== 'object') {
    issues.push({ level: 'error', code: 'invalid_root', message: 'JSON raiz inválido.' });
    return { doc: null, preview: emptyPreview(issues) };
  }

  const version = typeof raw.version === 'string' ? raw.version.trim() : '';
  if (!version) {
    issues.push({ level: 'error', code: 'missing_version', message: 'Campo version ausente.' });
  }

  const items = Array.isArray(raw.items) ? raw.items : null;
  if (!items) {
    issues.push({ level: 'error', code: 'missing_items', message: 'Campo items ausente ou não é array.' });
  }

  const counts = { modules: 0, lessons: 0, objectives: 0, questions: 0 };
  const idSet = new Set<string>();
  const parentMap = new Map<string, string[]>();

  if (items) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const basePath = `items[${i}]`;
      if (!it || typeof it !== 'object') {
        issues.push({ level: 'error', code: 'invalid_item', message: 'Item inválido.', path: basePath });
        continue;
      }
      const id = typeof it.id === 'string' ? it.id.trim() : '';
      const type = typeof it.type === 'string' ? it.type.trim() : '';
      const parentId = typeof it.parentId === 'string' ? it.parentId.trim() : '';

      if (!id) issues.push({ level: 'error', code: 'missing_id', message: 'id ausente.', path: basePath });
      if (!type) issues.push({ level: 'error', code: 'missing_type', message: 'type ausente.', path: basePath });

      if (id) {
        if (idSet.has(id)) {
          issues.push({ level: 'error', code: 'duplicate_id', message: `id duplicado: ${id}`, path: basePath });
        }
        idSet.add(id);
      }

      if (parentId) {
        parentMap.set(parentId, [...(parentMap.get(parentId) || []), id]);
      }

      if (type === 'module') counts.modules++;
      else if (type === 'lesson') counts.lessons++;
      else if (type === 'objective') counts.objectives++;
      else if (type === 'question') counts.questions++;
      else if (type) {
        issues.push({ level: 'warning', code: 'unknown_type', message: `type desconhecido: ${type}`, path: basePath });
      }

      if (it.payload === undefined) {
        issues.push({ level: 'warning', code: 'missing_payload', message: 'payload ausente.', path: basePath });
      }
    }

    for (const [parentId, children] of parentMap.entries()) {
      if (!idSet.has(parentId)) {
        issues.push({
          level: 'warning',
          code: 'orphan_parent',
          message: `parentId não encontrado: ${parentId} (referenciado por ${children.slice(0, 3).join(', ')}${children.length > 3 ? '…' : ''})`,
        });
      }
    }
  }

  const ok = issues.every((i) => i.level !== 'error');
  const fingerprint = ok ? sha256(JSON.stringify({ version, count: items?.length || 0, ids: Array.from(idSet).sort() })) : null;

  const preview: SyllabusPreview = {
    ok,
    version: version || null,
    itemCount: items?.length || 0,
    issues,
    summary: counts,
    fingerprint,
  };

  return { doc: ok ? (raw as SyllabusExtractedDoc) : null, preview };
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function emptyPreview(issues: SyllabusValidationIssue[]): SyllabusPreview {
  return {
    ok: false,
    version: null,
    itemCount: 0,
    issues,
    summary: { modules: 0, lessons: 0, objectives: 0, questions: 0 },
    fingerprint: null,
  };
}
