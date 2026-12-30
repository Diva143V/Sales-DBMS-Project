import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyExtraColumn,
  normalizeCity,
  normalizeCompanyName,
  normalizeEmail,
  splitPhones
} from '../src/cleaning/index.js';

describe('cleaning rules', () => {
  it('normalizes company names across casing, punctuation, and legal suffixes', () => {
    assert.equal(normalizeCompanyName('Amazon India Pvt. Ltd.'), 'amazon india');
    assert.equal(normalizeCompanyName('  NIRAAMAYA  '), 'niraamaya');
    assert.equal(normalizeCompanyName('Niraamaya'), 'niraamaya');
  });

  it('splits 9972283708/8045104548 into two phone rows with first marked primary', () => {
    const res = splitPhones('9972283708/8045104548');
    assert.equal(res.errors.length, 0);
    assert.equal(res.phones.length, 2);
    assert.equal(res.phones[0].phone_digits, '9972283708');
    assert.equal(res.phones[0].is_primary, 1);
    assert.equal(res.phones[1].phone_digits, '8045104548');
    assert.equal(res.phones[1].is_primary, 0);
  });

  it('allows empty phone cells and warns on fewer than 10 digits', () => {
    const empty = splitPhones('');
    assert.equal(empty.phones.length, 0);
    assert.equal(empty.errors.length, 0);

    const landline = splitPhones('080-223344');
    assert.equal(landline.errors.length, 0);
    assert.equal(landline.phones.length, 1);
    assert.ok(landline.phones[0].warning);

    const tooShort = splitPhones('12345');
    assert.equal(tooShort.errors.length, 1);
  });

  it('resolves Bangalore and BANGALORE to one city and flags HARYANA for review', () => {
    const c1 = normalizeCity('Bangalore');
    const c2 = normalizeCity('BANGALORE');
    assert.equal(c1.city, 'Bangalore');
    assert.equal(c2.city, 'Bangalore');
    assert.equal(c1.needsReview, false);

    const state = normalizeCity('HARYANA');
    assert.equal(state.city, 'HARYANA');
    assert.equal(state.needsReview, true);
    assert.equal(state.reason, 'state_in_city_column');
  });

  it('flags invalid emails without dropping them', () => {
    const bad = normalizeEmail('not-an-email');
    assert.equal(bad.email, 'not-an-email');
    assert.equal(bad.invalid, true);

    const good = normalizeEmail(' Kirti@Amazon.COM ');
    assert.equal(good.email, 'kirti@amazon.com');
    assert.equal(good.invalid, false);
  });

  it('classifies Column2..Column4 into dates, pinned cautions, remarks, and legacy_import', () => {
    const dt = classifyExtraColumn('2026-12-25');
    assert.equal(dt.kind, 'followup_date');
    assert.equal(dt.next_followup_at, '2026-12-25');

    const caution = classifyExtraColumn('Caution: do not call before 2 PM');
    assert.equal(caution.kind, 'caution');
    assert.equal(caution.is_pinned, 1);

    const remark = classifyExtraColumn('Prefers Coorg property');
    assert.equal(remark.kind, 'remark');
    assert.equal(remark.is_pinned, 0);

    const fallback = classifyExtraColumn('12345');
    assert.equal(fallback.kind, 'legacy_import');
  });
});
