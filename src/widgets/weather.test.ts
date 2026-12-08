import { describe, expect, it } from 'vitest';
import { describeWeather, parseWeather, weatherUrl } from './weather';

describe('weather widget helpers', () => {
  it('asks Open-Meteo for the right units', () => {
    expect(weatherUrl(44.98, -93.27)).toContain('latitude=44.98&longitude=-93.27');
    expect(weatherUrl(1, 2)).toContain('temperature_unit=fahrenheit');
    expect(weatherUrl(1, 2, 'metric')).toContain('temperature_unit=celsius');
  });

  it("reads today's numbers and rejects odd responses", () => {
    const res = {
      current: { temperature_2m: 21.4, weather_code: 3 },
      daily: { temperature_2m_max: [25.1], temperature_2m_min: [12.9] },
    };
    expect(parseWeather(res)).toEqual({ temp: 21.4, code: 3, high: 25.1, low: 12.9 });
    expect(parseWeather({ current: {} })).toBeNull();
    expect(parseWeather(null)).toBeNull();
  });

  it('describes weather codes in plain words', () => {
    expect(describeWeather(0)).toBe('Clear');
    expect(describeWeather(63)).toBe('Rain');
    expect(describeWeather(73)).toBe('Snow');
    expect(describeWeather(96)).toBe('Thunderstorms');
  });
});
