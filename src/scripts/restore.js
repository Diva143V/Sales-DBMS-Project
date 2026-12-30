import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const BACKUP_DIR = path.join(ROOT_DIR, 'backups');

const targetDb = process.env.DB_PATH || path.join(DATA_DIR, 'sales.db');
const arg = process.argv[2];

let sourceBackup;
if (arg) {
  sourceBackup = path.isAbsolute(arg) ? arg : path.join(BACKUP_DIR, arg);
} else {
  const files = fs.existsSync(BACKUP_DIR)
    ? fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.db')).sort()
    : [];
  if (!files.length) {
    console.error('No backup files found in backups/.');
    process.exit(1);
  }
  sourceBackup = path.join(BACKUP_DIR, files[files.length - 1]);
}

if (!fs.existsSync(sourceBackup)) {
  console.error(`Backup file not found: ${sourceBackup}`);
  process.exit(1);
}

fs.mkdirSync(DATA_DIR, { recursive: true });
for (const suffix of ['', '-wal', '-shm']) {
  const p = `${targetDb}${suffix}`;
  if (suffix && fs.existsSync(p)) fs.unlinkSync(p);
}
fs.copyFileSync(sourceBackup, targetDb);
console.log(`Restored ${targetDb} from ${sourceBackup}`);
