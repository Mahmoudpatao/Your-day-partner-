/**
 * ٦) The invoice amount starts empty.
 *
 * A pre-filled 25,000 meant that opening the form and pressing submit issued a
 * real tax invoice for a number nobody chose.
 */

import { describe, expect, it } from 'vitest';
import { INVOICE_AMOUNT_DEFAULT, parseInvoiceAmount } from './bookingUiPolicy';

describe('٦) no invented invoice amount', () => {
  it('the field default is empty, not a number', () => {
    expect(INVOICE_AMOUNT_DEFAULT).toBe('');
  });

  it('an untouched field parses to null, so nothing can be submitted', () => {
    expect(parseInvoiceAmount(INVOICE_AMOUNT_DEFAULT)).toBeNull();
    expect(parseInvoiceAmount('   ')).toBeNull();
    expect(parseInvoiceAmount('0')).toBeNull();
    expect(parseInvoiceAmount('abc')).toBeNull();
  });

  it('a real typed amount still parses', () => {
    expect(parseInvoiceAmount('25000')).toBe(25000);
    expect(parseInvoiceAmount('150.5')).toBe(150.5);
  });
});
