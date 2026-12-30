import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SalesDatabase } from '../db/index.js';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const BACKUP_DIR = path.join(ROOT_DIR, 'backups');
const LOGS_DIR = path.join(ROOT_DIR, 'logs');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUP_DIR, { recursive: true });
fs.mkdirSync(LOGS_DIR, { recursive: true });

const dbPath = process.env.DB_PATH || path.join(DATA_DIR, 'sales.db');
const port = Number(process.env.PORT || 3000);

const salesDb = new SalesDatabase(dbPath, { backupDir: BACKUP_DIR });
salesDb.ensureDailyBackup();

const allowTunnelHost = process.env.ALLOW_TUNNEL === 'true';
const app = createApp(salesDb, {
  logFile: path.join(LOGS_DIR, 'server.log'),
  allowTunnelHost
});

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`Resort Sales DBMS listening on http://localhost:${port} (127.0.0.1${allowTunnelHost ? ', tunnel host allowed' : ' only'})`);
});

process.on('SIGINT', () => {
  server.close(() => {
    salesDb.close();
    process.exit(0);
  });
});
