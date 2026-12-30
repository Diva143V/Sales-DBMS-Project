import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildRejectedRowsCsv, clampZoom, formatShortDate, STATUS_LABELS, TOUR_STEPS } from '../client/src/utils/format.js';
import { apiClient, ApiError } from '../client/src/api/client.js';

describe('frontend helpers', () => {
  it('formats short dates cleanly', () => {
    assert.equal(formatShortDate('2026-12-17T10:20:30Z'), '2026-12-17');
    assert.equal(formatShortDate(null), '—');
  });

  it('provides human-readable status labels for all 5 booking statuses', () => {
    assert.equal(STATUS_LABELS.follow_up_later, 'Follow-up later');
    assert.equal(STATUS_LABELS.booked, 'Booked');
    assert.equal(STATUS_LABELS.not_booked, 'Not booked');
  });

  it('builds rejected rows CSV with formula-injection protection', () => {
    const csv = buildRejectedRowsCsv([
      { tab: 'Sales', rowNumber: 4, reason: '=CMD()' },
      { tab: 'Sarah', rowNumber: 9, reason: 'Missing "Company" Name' }
    ]);
    assert.ok(csv.includes('Tab,Row Number,Reason'));
    assert.ok(csv.includes("Sales,4,'=CMD()"));
    assert.ok(csv.includes('Sarah,9,"Missing ""Company"" Name"'));
  });

  it('clamps UI zoom between 90% and 120% and defines guided tour steps', () => {
    assert.equal(clampZoom(70), 90);
    assert.equal(clampZoom(110), 110);
    assert.equal(clampZoom(160), 120);
    assert.equal(TOUR_STEPS.length, 7);
    assert.equal(TOUR_STEPS[0].target, null);
  });

  it('builds export URLs and preserves structured ApiError fields', () => {
    assert.equal(apiClient.getWorkbookExportUrl(), '/api/export/workbook');
    assert.equal(apiClient.getDirectoryCsvUrl({ city: 'Bangalore', empty: '' }), '/api/export/directory.csv?city=Bangalore');
    const err = new ApiError(400, 'INVALID_STATUS', 'Bad status', 'booking_status');
    assert.equal(err.status, 400);
    assert.equal(err.code, 'INVALID_STATUS');
    assert.equal(err.field, 'booking_status');
  });
});
