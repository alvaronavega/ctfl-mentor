import type express from 'express';
import { PDFParse } from 'pdf-parse';
import multer from 'multer';

import { getDatabase } from '../db/database';
import { assertAdminRouteAllowed } from '../auth/admin';
import {
  applySyllabusImport,
  createSyllabusImportJob,
  getImportJob,
  saveExtractedJson,
} from '../services/syllabusImportService';
import { validateExtractedDoc } from '../services/syllabusValidation';
import {
  computeVersionFingerprint,
  getActiveSyllabusVersionId,
  publishSyllabusVersion,
} from '../services/syllabusPublishService';

const upload = multer({ storage: multer.memoryStorage() });

import type { AuthMode } from '../auth/contracts';

export async function registerServer(ctx: { app: express.Express; authMode: AuthMode }) {
  const { app, authMode } = ctx;

  // --- Admin: Syllabus Import ---
  app.post('/api/admin/syllabus/import', upload.single('file'), async (req, res) => {
    try {
      assertAdminRouteAllowed(null, authMode);
      if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
      const parser = new PDFParse({ data: req.file.buffer });
      const data = await parser.getText();
      await parser.destroy();

      const db = await getDatabase();
      const job = await createSyllabusImportJob(db, {
        pdfName: req.file.originalname,
        pdfBytes: req.file.buffer,
        extractedText: data.text,
      });
      res.json({ success: true, job });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/syllabus/extract/:jobId', async (req, res) => {
    try {
      assertAdminRouteAllowed(null, authMode);
      const { jobId } = req.params;
      const { provider, model } = req.body || {};

      const db = await getDatabase();
      const job = await getImportJob(db, jobId);
      if (!job) return res.status(404).json({ error: 'Job não encontrado.' });
      if (!job.extractedText) return res.status(400).json({ error: 'Job sem texto extraído.' });

      const resolvedProvider = typeof provider === 'string' ? provider : 'openai';
      const resolvedModel = typeof model === 'string' && model.trim() ? model.trim() : 'gpt-4o-mini';

      const extractedJson = await (await import('../services/aiExtractors')).extractSyllabusJson({
        provider: resolvedProvider as any,
        model: resolvedModel,
        extractedText: job.extractedText,
      });

      const saved = await saveExtractedJson(db, jobId, extractedJson as any, {
        provider: resolvedProvider,
        model: resolvedModel,
      });

      res.json({ success: true, job: saved });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/admin/syllabus/preview/:jobId', async (req, res) => {
    try {
      assertAdminRouteAllowed(null, authMode);
      const { jobId } = req.params;
      const db = await getDatabase();
      const job = await getImportJob(db, jobId);
      if (!job) return res.status(404).json({ error: 'Job não encontrado.' });
      if (!job.extractedJson) return res.status(400).json({ error: 'Job sem JSON extraído.' });

      const parsed = JSON.parse(job.extractedJson);
      const { preview } = validateExtractedDoc(parsed);

      res.json({ success: true, jobId, preview });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/syllabus/apply/:jobId', async (req, res) => {
    try {
      assertAdminRouteAllowed(null, authMode);
      const { jobId } = req.params;
      const db = await getDatabase();
      const job = await getImportJob(db, jobId);
      if (!job) return res.status(404).json({ error: 'Job não encontrado.' });
      if (!job.extractedJson) return res.status(400).json({ error: 'Job sem JSON extraído.' });

      const parsed = JSON.parse(job.extractedJson);
      const { doc, preview } = validateExtractedDoc(parsed);
      if (!doc) {
        return res.status(400).json({ error: 'JSON extraído inválido.', preview });
      }

      const result = await applySyllabusImport(db, jobId);
      const fingerprint = await computeVersionFingerprint(db, result.versionId);

      res.json({ success: true, preview, fingerprint, ...result });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/admin/syllabus/active', async (_req, res) => {
    try {
      assertAdminRouteAllowed(null, authMode);
      const db = await getDatabase();
      const activeId = await getActiveSyllabusVersionId(db);
      res.json({ success: true, activeVersionId: activeId });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/syllabus/publish/:versionId', async (req, res) => {
    try {
      assertAdminRouteAllowed(null, authMode);
      const { versionId } = req.params;
      const db = await getDatabase();
      const result = await publishSyllabusVersion(db, versionId);
      const fingerprint = await computeVersionFingerprint(db, versionId);
      res.json({ success: true, fingerprint, ...result });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
}
