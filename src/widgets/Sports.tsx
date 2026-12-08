import { useEffect, useState } from 'react';
import type { Widget } from '../config/types';
import { filterTeams, gameLine, parseScoreboard, scoreboardUrl, sortGames, type Game } from './sports';

type SportsWidget = Extract<Widget, { type: 'sports' }>;

interface Scores {
  games: Game[] | null;
  error: string | null;
}

/** Polls every league in the widget and merges the games. A league that fails keeps its last games. */
function useScores(w: SportsWidget): Scores {
  const leagues = w.leagues.join(',');
  const [state, setState] = useState<Scores>({ games: null, error: null });

  useEffect(() => {
    let live = true;
    const last = new Map<string, Game[]>();
    const load = () => {
      Promise.all(
        leagues.split(',').map((lg) =>
          fetch(scoreboardUrl(lg as Game['league']))
            .then((r) => {
              if (!r.ok) throw new Error(`HTTP ${r.status}`);
              return r.json();
            })
            .then(
              (data) => {
                last.set(lg, parseScoreboard(lg as Game['league'], data));
                return null;
              },
              (e: Error) => e.message || 'request failed',
            ),
        ),
      ).then((errors) => {
        if (!live) return;
        const games = ([] as Game[]).concat(...Array.from(last.values()));
        const error = errors.find((e) => e) ?? null;
        setState({ games: last.size ? games : null, error });
      });
    };
    load();
    const timer = setInterval(load, Math.max(1, w.refreshMin ?? 2) * 60_000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [leagues, w.refreshMin]);

  return state;
}

function useGames(w: SportsWidget) {
  const { games, error } = useScores(w);
  const shown = games ? sortGames(filterTeams(games, w.teams)) : null;
  return { shown, error };
}

function emptyText(w: SportsWidget, shown: Game[] | null, error: string | null): string {
  if (shown) return w.teams?.length ? 'No games today for your teams' : 'No games today';
  return error ? `Scores unavailable (${error})` : 'Loading scores…';
}

/** A box in the widget area listing games. */
export function SportsBox({ widget }: { widget: SportsWidget }) {
  const { shown, error } = useGames(widget);
  const list = shown?.slice(0, widget.maxGames ?? 5) ?? [];
  return (
    <div className="widget widget-sports">
      <div className="widget-title">{widget.title ?? 'Scores'}</div>
      {list.length ? (
        <ul className="feed-lines">
          {list.map((g) => (
            <li key={`${g.league}-${g.id}`} className={`game ${g.state}`}>
              {g.state === 'in' && <span className="live-dot" />}
              {gameLine(g)}
            </li>
          ))}
        </ul>
      ) : (
        <div className="widget-sub">{emptyText(widget, shown, error)}</div>
      )}
    </div>
  );
}

/** A strip along the bottom of the screen that scrolls through every game. */
export function SportsTicker({ widget }: { widget: SportsWidget }) {
  const { shown, error } = useGames(widget);
  const list = shown?.slice(0, widget.maxGames ?? 30) ?? [];
  const items = list.map((g) => (
    <span key={`${g.league}-${g.id}`} className={`ticker-item game ${g.state}`}>
      <b>{g.league.toUpperCase()}</b>
      {g.state === 'in' && <span className="live-dot" />}
      {gameLine(g)}
    </span>
  ));
  // Seconds per full pass, so the speed stays the same whatever the number of games.
  const duration = Math.max(20, list.length * 6);
  return (
    <div className="ticker">
      <div className="ticker-label">{widget.title ?? 'Scores'}</div>
      <div className="ticker-window">
        {list.length ? (
          // Two copies side by side; sliding left by one copy's width loops seamlessly.
          <div className="ticker-track" style={{ animationDuration: `${duration}s` }}>
            <div className="ticker-copy">{items}</div>
            <div className="ticker-copy" aria-hidden="true">
              {items}
            </div>
          </div>
        ) : (
          <div className="ticker-empty">{emptyText(widget, shown, error)}</div>
        )}
      </div>
    </div>
  );
}
