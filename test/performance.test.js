import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SalesDatabase } from '../src/db/index.js';

describe('performance at 50,000 contacts', () => {
  it('returns search results in under 300 ms at 50,000 contacts', () => {
    const db = new SalesDatabase(':memory:');
    try {
      db.transaction(() => {
        const insertCompany = db.db.prepare(
          'INSERT INTO companies (name, normalized_name, city) VALUES (?, ?, ?)'
        );
        const insertContact = db.db.prepare(`
          INSERT INTO contacts (
            company_id, full_name, normalized_full_name, account_manager,
            first_contacted_by, handled_by, booking_status, source_sheet
          ) VALUES (?, ?, ?, ?, 'Sarah', 'Dolly', 'not_booked', 'Sales')
        `);
        const insertPhone = db.db.prepare(
          'INSERT INTO contact_phones (contact_id, phone_number, phone_digits, is_primary) VALUES (?, ?, ?, 1)'
        );

        const managers = ['Monica', 'Kavita', 'Kaushik'];
        const cities = ['Bangalore', 'Mumbai', 'New Delhi', 'Hyderabad', 'Chennai'];

        for (let i = 0; i < 10000; i++) {
          const cName = i === 4242 ? 'Amazon' : `Resort Client ${i}`;
          const cNorm = i === 4242 ? 'amazon' : `resort client ${i}`;
          const compInfo = insertCompany.run(cName, cNorm, cities[i % cities.length]);
          const compId = Number(compInfo.lastInsertRowid);

          for (let j = 0; j < 5; j++) {
            const pName = i === 4242 && j === 0 ? 'Kirti' : `Contact ${i}_${j}`;
            const pInfo = insertContact.run(
              compId,
              pName,
              pName.toLowerCase(),
              managers[(i + j) % managers.length]
            );
            const digits = `98${String(i).padStart(5, '0')}${String(j).padStart(3, '0')}`;
            insertPhone.run(Number(pInfo.lastInsertRowid), digits, digits);
          }
        }
      });

      const count = db.db.prepare('SELECT COUNT(*) AS cnt FROM contacts').get().cnt;
      assert.equal(count, 50000);

      const t0 = performance.now();
      const res = db.searchCompanies({ q: 'Kirti' });
      const elapsedMs = performance.now() - t0;

      assert.equal(res.companies[0].name, 'Amazon');
      assert.equal(res.companies[0].people_count, 5);
      assert.ok(elapsedMs < 300, `Expected search < 300 ms, got ${elapsedMs.toFixed(1)} ms`);
    } finally {
      db.close();
    }
  });
});
