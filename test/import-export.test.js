import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { SalesDatabase } from '../src/db/index.js';
import {
  commitImport,
  EXPECTED_HEADERS,
  exportWorkbookBuffer,
  previewImport,
  rollbackBatch
} from '../src/importer/index.js';

async function buildFixtureWorkbook() {
  const wb = new ExcelJS.Workbook();
  const sheets = {
    Sales: [
      ['1', 'Amazon', 'Kirti', '9845011223', 'Events', 'kirti@amazon.example.com', 'WTC', 'Bangalore', 'Sarah', 'Monica', 'Interested', '2026-12-22', 'Caution: call afternoon', ''],
      ['2', '', '', '', '', '', '', '', '', '', '', '', '', ''], // empty row -> rejected
      ['3', 'Niraamaya', 'Poonam', '9972283708/8045104548', 'Procurement', 'poonam@niraamaya.example.com', 'MG Road', 'BANGALORE', 'Dolly', 'Kavita', 'Niraamya is a resort', '', '', '']
    ],
    Sarah: [
      ['1', 'Zomato', 'Ananya', '', 'Brand', 'ananya@zomato.example.com', 'Cyber Hub', 'HARYANA', 'Sarah', 'Kaushik', 'Not answered the call', '', '', ''] // empty phone allowed
    ],
    Dolly: [
      ['1', 'Niraamya', 'Deepak', '9847011223', 'Desk', 'deepak@niraamya.example.com', 'Kovalam', 'Trivandrum', 'Dolly', 'Monica', 'Follow up', '', '', ''] // near-duplicate of Niraamaya
    ],
    Sheet1: [
      ['1', 'Flipkart', 'Vikram', '9811122334', 'Ops', 'vikram@flipkart.example.com', 'ORR', 'Bangalore', 'Sarah', 'Kavita', 'Sent quote', '', '', '']
    ],
    'AYS Inquiries': [
      ['1', 'AYS Weddings', 'Rhea', '9820990011', 'Planner', 'rhea@ays.example.com', 'Bandra', 'Mumbai', 'Dolly', 'Kaushik', 'Buyout inquiry', '', '', '']
    ]
  };

  for (const [name, rows] of Object.entries(sheets)) {
    const ws = wb.addWorksheet(name);
    ws.addRow(EXPECTED_HEADERS);
    for (const r of rows) ws.addRow(r);
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe('import, export round-trip, and batch rollback', () => {
  it('reconciles rowsRead = rowsImported + rowsRejected per tab and handles split/empty phones', async () => {
    const db = new SalesDatabase(':memory:');
    try {
      const buffer = await buildFixtureWorkbook();
      const preview = await previewImport(db, buffer, { fileName: 'fixture.xlsx' });

      for (const tab of preview.tabs) {
        assert.equal(tab.rowsRead, tab.rowsImported + tab.rowsRejected, `Reconciliation failed for ${tab.tabName}`);
      }
      assert.equal(preview.rowsRead, 7);
      assert.equal(preview.rowsImported, 6);
      assert.equal(preview.rowsRejected, 1);

      const commit = await commitImport(db, buffer, { fileName: 'fixture.xlsx' });
      assert.equal(commit.insertedContacts, 6);

      // Verify split phone for Poonam through SalesDatabase's interface
      const poonam = db.findContactByName('Poonam');
      assert.equal(poonam.phones.length, 2);
      assert.equal(poonam.phones[0].phone_digits, '9972283708');
      assert.equal(poonam.phones[0].is_primary, 1);
      assert.equal(poonam.phones[1].phone_digits, '8045104548');
    } finally {
      db.close();
    }
  });

  it('round-trips exported workbook without duplicating or changing records', async () => {
    const db = new SalesDatabase(':memory:');
    try {
      const buffer = await buildFixtureWorkbook();
      await commitImport(db, buffer, { fileName: 'fixture.xlsx' });
      const beforeCount = db.getContactCount();

      const exported = await exportWorkbookBuffer(db);
      const reimport = await commitImport(db, exported, { fileName: 'exported.xlsx' });

      assert.equal(reimport.insertedContacts, 0);
      assert.equal(reimport.skippedExisting, beforeCount);
      assert.equal(db.getContactCount(), beforeCount);
    } finally {
      db.close();
    }
  });

  it('rolls back a batch while keeping and listing edited contacts', async () => {
    const db = new SalesDatabase(':memory:');
    try {
      const buffer = await buildFixtureWorkbook();
      const commit = await commitImport(db, buffer, { fileName: 'fixture.xlsx' });

      // Edit Kirti after import
      const kirti = db.findContactByName('Kirti');
      db.updateContact(kirti.id, { booking_status: 'in_progress' });

      const rb = rollbackBatch(db, commit.batchId);
      assert.equal(rb.keptContacts.length, 1);
      assert.equal(rb.keptContacts[0].id, kirti.id);
      assert.equal(rb.deletedContacts, 5);

      assert.equal(db.getContactCount(), 1);
    } finally {
      db.close();
    }
  });
});
