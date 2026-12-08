import { describe, expect, it } from 'vitest';
import { normalizeInputId, parseInputStatus } from './inputs';

describe('HDMI input status', () => {
  it('reads connected flags for HDMI inputs', () => {
    const s = parseInputStatus({
      returnValue: true,
      devices: [
        { id: 'HDMI_1', connected: false, label: 'Xbox' },
        { id: 'HDMI2', connected: true },
        { id: 'hdmi_3' }, // no flag: unknown, left out
        { id: 'COMP_1', connected: true }, // not HDMI
      ],
    });
    expect([...s.entries()]).toEqual([
      ['HDMI_1', false],
      ['HDMI_2', true],
    ]);
  });

  it('treats a reply without devices as unknown', () => {
    expect(parseInputStatus({ returnValue: true }).size).toBe(0);
  });

  it('normalizes input ids', () => {
    expect(normalizeInputId('HDMI_4')).toBe('HDMI_4');
    expect(normalizeInputId('hdmi1')).toBe('HDMI_1');
    expect(normalizeInputId('AV_1')).toBeNull();
    expect(normalizeInputId(undefined)).toBeNull();
  });
});
