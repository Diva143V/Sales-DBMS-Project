import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { AppError } from '../db/index.js';
import {
  commitImport,
  exportDirectoryCsv,
  exportWorkbookBuffer,
  previewImport,
  rollbackBatch
} from '../importer/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../../public');

function isAllowedHost(hostHeader) {
  if (!hostHeader) return false;
  const host = String(hostHeader).toLowerCase().split(':')[0];
  return host === 'localhost' || host === '127.0.0.1';
}

function parseImportPayload(req) {
  const headerName = req.headers['x-file-name'];
  if (Buffer.isBuffer(req.body)) {
    const fileName = headerName ? decodeURIComponent(String(headerName)) : 'upload.xlsx';
    const csvSheetName = req.headers['x-source-sheet']
      ? decodeURIComponent(String(req.headers['x-source-sheet']))
      : 'Sheet1';
    const fillBlanksOnly = req.headers['x-fill-blanks'] === 'true';
    return { buffer: req.body, fileName, csvSheetName, fillBlanksOnly };
  }

  if (req.body && typeof req.body === 'object' && req.body.base64) {
    return {
      buffer: Buffer.from(req.body.base64, 'base64'),
      fileName: req.body.fileName || 'upload.xlsx',
      csvSheetName: req.body.csvSheetName || 'Sheet1',
      fillBlanksOnly: Boolean(req.body.fillBlanksOnly)
    };
  }

  throw new AppError(400, 'INVALID_UPLOAD', 'Upload an .xlsx or .csv file', 'file');
}

function validateUploadExtension(fileName) {
  const lower = String(fileName || '').toLowerCase();
  if (!lower.endsWith('.xlsx') && !lower.endsWith('.csv')) {
    throw new AppError(400, 'UNSUPPORTED_FILE', 'Only .xlsx and .csv files are supported', 'file');
  }
}

export function createApp(salesDb, options = {}) {
  const app = express();
  const logFile = options.logFile || null;
  const allowTunnelHost = Boolean(options.allowTunnelHost);

  app.disable('x-powered-by');

  // Host header guard: localhost / 127.0.0.1 only unless tunnel mode is explicitly enabled
  app.use((req, res, next) => {
    if (!allowTunnelHost && !isAllowedHost(req.headers.host)) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN_HOST', message: 'Host header must be localhost or 127.0.0.1', field: 'host' }
      });
    }
    next();
  });

  // Minimal request logger (never logs contact details or query params)
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      if (logFile) {
        const line = `${new Date().toISOString()} ${req.method} ${req.path} ${res.statusCode} ${Date.now() - start}ms\n`;
        fs.appendFile(logFile, line, () => {});
      }
    });
    next();
  });

  // Raw body for file uploads on /api/import/* (20 MB limit)
  app.use('/api/import/preview', express.raw({ type: ['application/octet-stream', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'], limit: '20mb' }));
  app.use('/api/import/commit', express.raw({ type: ['application/octet-stream', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'], limit: '20mb' }));
  app.use(express.json({ limit: '20mb' }));

  const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

  // Search & company drawer
  app.get('/api/search', (req, res) => {
    const { q = '', limit = 25, offset = 0 } = req.query;
    res.json(salesDb.searchCompanies({ q, limit, offset }));
  });

  app.get('/api/companies/:id', (req, res) => {
    res.json(salesDb.getCompanyDrawer(req.params.id));
  });

  // Directory & contacts
  app.get('/api/contacts', (req, res) => {
    res.json(salesDb.listContacts(req.query));
  });

  app.post('/api/contacts', (req, res) => {
    const created = salesDb.createContact(req.body || {});
    res.status(201).json(created);
  });

  app.get('/api/contacts/:id', (req, res) => {
    res.json(salesDb.getContact(req.params.id));
  });

  app.patch('/api/contacts/:id', (req, res) => {
    res.json(salesDb.updateContact(req.params.id, req.body || {}));
  });

  app.delete('/api/contacts/:id', (req, res) => {
    res.json(salesDb.deleteContact(req.params.id));
  });

  // Phones
  app.post('/api/contacts/:id/phones', (req, res) => {
    const phone = req.body?.phone_number ?? req.body?.phone ?? '';
    res.status(201).json(salesDb.addPhone(req.params.id, phone));
  });

  app.patch('/api/phones/:id', (req, res) => {
    res.json(salesDb.updatePhone(req.params.id, req.body || {}));
  });

  app.delete('/api/phones/:id', (req, res) => {
    res.json(salesDb.deletePhone(req.params.id));
  });

  // Interactions
  app.post('/api/contacts/:id/interactions', (req, res) => {
    res.status(201).json(salesDb.logInteraction(req.params.id, req.body || {}));
  });

  app.delete('/api/interactions/:id', (req, res) => {
    res.json(salesDb.deleteInteraction(req.params.id));
  });

  // Notes
  app.post('/api/contacts/:id/notes', (req, res) => {
    res.status(201).json(salesDb.addNote(req.params.id, req.body || {}));
  });

  app.patch('/api/notes/:id', (req, res) => {
    res.json(salesDb.updateNote(req.params.id, req.body || {}));
  });

  // KPIs & lookups
  app.get('/api/kpis', (_req, res) => {
    res.json(salesDb.getKpis());
  });

  app.get('/api/lookups', (_req, res) => {
    res.json(salesDb.getLookups());
  });

  // Import & rollback
  app.post('/api/import/preview', asyncHandler(async (req, res) => {
    const { buffer, fileName, csvSheetName } = parseImportPayload(req);
    validateUploadExtension(fileName);
    const report = await previewImport(salesDb, buffer, { fileName, csvSheetName });
    res.json(report);
  }));

  app.post('/api/import/commit', asyncHandler(async (req, res) => {
    const { buffer, fileName, csvSheetName, fillBlanksOnly } = parseImportPayload(req);
    validateUploadExtension(fileName);
    const result = await commitImport(salesDb, buffer, { fileName, csvSheetName, fillBlanksOnly });
    res.status(201).json(result);
  }));

  app.get('/api/import/batches', (_req, res) => {
    res.json({ batches: salesDb.listImportBatches() });
  });

  app.post('/api/import/:batchId/rollback', (req, res) => {
    res.json(rollbackBatch(salesDb, req.params.batchId));
  });

  // Exports
  app.get('/api/export/workbook', asyncHandler(async (_req, res) => {
    const buffer = await exportWorkbookBuffer(salesDb);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Sales_Database_Export.xlsx"');
    res.send(buffer);
  }));

  app.get('/api/export/directory.csv', (req, res) => {
    const csv = exportDirectoryCsv(salesDb, req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Sales_Directory_Export.csv"');
    res.send(csv);
  });

  // Static frontend (cache hashed Vite assets aggressively for fast tunnel loads)
  if (fs.existsSync(PUBLIC_DIR)) {
    app.use('/assets', express.static(path.join(PUBLIC_DIR, 'assets'), {
      maxAge: '365d',
      immutable: true
    }));
    app.use(express.static(PUBLIC_DIR));
  }

  // Error handler
  app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({
        error: { code: err.code, message: err.message, field: err.field }
      });
    }
    if (err.type === 'entity.too.large') {
      return res.status(400).json({
        error: { code: 'FILE_TOO_LARGE', message: 'Upload exceeds the 20 MB limit', field: 'file' }
      });
    }
    if (logFile) {
      fs.appendFile(logFile, `${new Date().toISOString()} ERROR ${err.message}\n`, () => {});
    }
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error', field: null }
    });
  });

  return app;
}
