import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SalesDatabase } from '../db/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const BACKUP_DIR = path.join(ROOT_DIR, 'backups');

const dbPath = process.env.DB_PATH || path.join(DATA_DIR, 'sales.db');
const salesDb = new SalesDatabase(dbPath, { backupDir: BACKUP_DIR });
try {
  const snapshot = salesDb.backupSnapshot('manual');
  console.log(`Backup created: ${snapshot}`);
} finally {
  salesDb.close();
}
