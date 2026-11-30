import { describe, expect, it } from 'vitest';
import { readSendResult, rsvpText, toMsisdn } from '../../supabase/functions/_shared/sms';

describe('toMsisdn', () => {
  it.each([
    ['081 768 1463', '264817681463'],
    ['0812083295', '264812083295'],
    ['+264 81 208 3295', '264812083295'],
    ['00264-81-208-3295', '264812083295'],
    ['(081) 208 3295', '264812083295'],
    ['812083295', '264812083295'],
    ['+27 82 123 4567', '27821234567'],
  ])('reads %s as %s', (input, expected) => {
    expect(toMsisdn(input)).toBe(expected);
  });

  it.each([[''], ['   '], ['hello'], ['061 234 567'], ['+264 61 234 5678'], ['0812'], ['+1234567890123456'], ['081 768 146']])(
    'rejects %j',
    (input) => {
      expect(toMsisdn(input)).toBeNull();
    },
  );
});

describe('rsvpText', () => {
  it('confirms seats for a guest who is coming, using their first name', () => {
    const text = rsvpText({ name: 'Werner Alweendo', attending: true, guests: 2 });
    expect(text).toContain('Hi Werner!');
    expect(text).toContain('2 seats');
    expect(text).toContain('30 Jul 2027');
    expect(text.length).toBeLessThanOrEqual(160);
  });

  it('says one seat in the singular', () => {
    expect(rsvpText({ name: 'Anna', attending: true, guests: 1 })).toContain('1 seat ');
  });

  it('thanks a guest who cannot come', () => {
    const text = rsvpText({ name: 'Anna', attending: false, guests: 0 });
    expect(text).toContain('Hi Anna');
    expect(text).toContain('missed');
    expect(text).not.toContain('seat');
  });

  it('keeps the text plain so it stays a single, cheap SMS', () => {
    const text = rsvpText({ name: 'Zoë-Émilie Iyambo', attending: true, guests: 2 });
    expect(text).toMatch(/^[\x20-\x7E]+$/);
    expect(text.startsWith('Hi Zoe-Emilie!')).toBe(true);
    expect(rsvpText({ name: '李雷', attending: false, guests: 0 }).startsWith('Hi there')).toBe(true);
  });
});

describe('readSendResult', () => {
  const okBody = { cost: 0.3, remainingBalance: 99, eventId: 1, messages: 1, parts: 1, errorReport: { faults: [] } };

  it('accepts a queued message', () => {
    expect(readSendResult(200, okBody, false)).toEqual({ ok: true });
    expect(readSendResult(200, { statusCode: 200, sendResponse: okBody, errors: [] }, false)).toEqual({ ok: true });
  });

  it('treats an HTTP error as a failure', () => {
    const r = readSendResult(403, { errors: [{ errorCode: 'InsufficientCredits' }] }, false);
    expect(r.ok).toBe(false);
  });

  it('catches a number rejected inside a 200 response', () => {
    const body = { ...okBody, messages: 0, errorReport: { faults: [{ rawDestination: '2648', status: 'Invalid', errorMessage: 'DestinationAddress.Invalid' }] } };
    const r = readSendResult(200, body, false);
    expect(r).toEqual({ ok: false, error: 'Invalid DestinationAddress.Invalid' });
  });

  it('fails when nothing was queued outside test mode, but not in test mode', () => {
    const body = { ...okBody, messages: 0 };
    expect(readSendResult(200, body, false).ok).toBe(false);
    expect(readSendResult(200, body, true).ok).toBe(true);
  });
});
