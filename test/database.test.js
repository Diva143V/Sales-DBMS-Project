import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SalesDatabase } from '../src/db/index.js';

describe('database constraints, triggers, and transactions', () => {
  it('enforces booking_status CHECK constraint at both API and DB layers', () => {
    const db = new SalesDatabase(':memory:');
    try {
      const contact = db.createContact({
        company_name: 'Amazon',
        full_name: 'Kirti',
        phones: ['9845011223']
      });

      assert.throws(() => {
        db.updateContact(contact.id, { booking_status: 'invalid_status' });
      }, /booking_status must be one of/);

      assert.throws(() => {
        db.db.prepare("UPDATE contacts SET booking_status = 'invalid_status' WHERE id = ?").run(contact.id);
      }, /CHECK constraint failed/);
    } finally {
      db.close();
    }
  });

  it('maintains contact_count via triggers on interaction insert and delete', () => {
    const db = new SalesDatabase(':memory:');
    try {
      const contact = db.createContact({
        company_name: 'Amazon',
        full_name: 'Kirti',
        phones: ['9845011223']
      });
      assert.equal(contact.contact_count, 0);

      const { interaction, contact: afterInsert } = db.logInteraction(contact.id, {
        handled_by: 'Sarah',
        outcome: 'Called',
        summary: 'Spoke about offsite'
      });
      assert.equal(afterInsert.contact_count, 1);
      assert.equal(afterInsert.first_contacted_by, 'Sarah');
      assert.equal(afterInsert.handled_by, 'Sarah');

      const afterDelete = db.deleteInteraction(interaction.id);
      assert.equal(afterDelete.contact.contact_count, 0);
    } finally {
      db.close();
    }
  });
});
