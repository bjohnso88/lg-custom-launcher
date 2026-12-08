import { useEffect, useState } from 'react';
import type { Widget } from '../config/types';
import { feedLines } from './feed';
import { SportsBox, SportsTicker } from './Sports';
import { usePolledJson } from './usePolledJson';
import { describeWeather, parseWeather, weatherUrl } from './weather';

export function WidgetView({ widget }: { widget: Widget }) {
  switch (widget.type) {
    case 'clock':
      return <ClockWidget hour12={widget.hour12 ?? true} showDate={widget.showDate ?? true} />;
    case 'weather':
      return <WeatherWidget widget={widget} />;
    case 'feed':
      return <FeedWidget widget={widget} />;
    case 'sports':
      return widget.display === 'ticker' ? <SportsTicker widget={widget} /> : <SportsBox widget={widget} />;
  }
}

function useNow(stepMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), stepMs);
    return () => clearInterval(t);
  }, [stepMs]);
  return now;
}

export function ClockWidget({ hour12, showDate }: { hour12: boolean; showDate: boolean }) {
  const now = useNow(1000);
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12 });
  const date = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <div className="widget widget-clock">
      <div className="clock-time">{time}</div>
      {showDate && <div className="widget-sub">{date}</div>}
    </div>
  );
}

function WeatherWidget({ widget }: { widget: Extract<Widget, { type: 'weather' }> }) {
  const units = widget.units ?? 'imperial';
  const { data, error } = usePolledJson(weatherUrl(widget.lat, widget.lon, units), widget.refreshMin ?? 15);
  const w = data ? parseWeather(data) : null;
  const deg = units === 'imperial' ? '°F' : '°C';
  return (
    <div className="widget widget-weather">
      {widget.label && <div className="widget-title">{widget.label}</div>}
      {w ? (
        <>
          <div className="weather-temp">
            {Math.round(w.temp)}
            {deg}
          </div>
          <div className="widget-sub">
            {describeWeather(w.code)} · H {Math.round(w.high)}° L {Math.round(w.low)}°
          </div>
        </>
      ) : (
        <div className="widget-sub">{error ? `Weather unavailable (${error})` : data ? 'Weather unavailable' : 'Loading weather…'}</div>
      )}
    </div>
  );
}

function FeedWidget({ widget }: { widget: Extract<Widget, { type: 'feed' }> }) {
  const { data, error } = usePolledJson(widget.url, widget.refreshMin ?? 5);
  const result = data !== null ? feedLines(data, widget) : null;
  return (
    <div className="widget widget-feed">
      <div className="widget-title">{widget.title}</div>
      {result && 'lines' in result ? (
        <ul className="feed-lines">
          {result.lines.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      ) : (
        <div className="widget-sub">
          {result && 'error' in result ? result.error : error ? `Couldn't load (${error})` : 'Loading…'}
        </div>
      )}
    </div>
  );
}
