export interface WeatherNow {
  temp: number;
  high: number;
  low: number;
  code: number;
}

export function weatherUrl(lat: number, lon: number, units: 'imperial' | 'metric' = 'imperial'): string {
  const q = [
    `latitude=${lat}`,
    `longitude=${lon}`,
    'current=temperature_2m,weather_code',
    'daily=temperature_2m_max,temperature_2m_min',
    'forecast_days=1',
    'timezone=auto',
    `temperature_unit=${units === 'imperial' ? 'fahrenheit' : 'celsius'}`,
  ];
  return `https://api.open-meteo.com/v1/forecast?${q.join('&')}`;
}

/** Pulls today's numbers out of an Open-Meteo response; null if it isn't shaped as expected. */
export function parseWeather(data: unknown): WeatherNow | null {
  const d = data as {
    current?: { temperature_2m?: number; weather_code?: number };
    daily?: { temperature_2m_max?: number[]; temperature_2m_min?: number[] };
  };
  const temp = d?.current?.temperature_2m;
  const code = d?.current?.weather_code;
  const high = d?.daily?.temperature_2m_max?.[0];
  const low = d?.daily?.temperature_2m_min?.[0];
  if ([temp, code, high, low].some((n) => typeof n !== 'number')) return null;
  return { temp: temp!, code: code!, high: high!, low: low! };
}

/** Plain-words description of a WMO weather code (what Open-Meteo returns). */
export function describeWeather(code: number): string {
  if (code === 0) return 'Clear';
  if (code === 1) return 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Cloudy';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Showers';
  if (code === 85 || code === 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorms';
  return 'Unknown';
}
