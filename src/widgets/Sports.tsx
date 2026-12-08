import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Widget } from '../config/types';
import { filterTeams, gameLine, parseScoreboard, scoreboardUrl, sortGames, type Game, type TeamSide } from './sports';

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
  const shown = games ? sortGames(filterTeams(games, w.teams), w.teams) : null;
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

function TeamRow({ side, showScore }: { side: TeamSide; showScore: boolean }) {
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <div className="bar-team">
      {side.logo && !logoFailed ? (
        <img className="bar-logo" src={side.logo} alt="" onError={() => setLogoFailed(true)} />
      ) : (
        <span className="bar-logo bar-logo-text">{side.abbr.slice(0, 3)}</span>
      )}
      <span className="bar-abbr">{side.abbr}</span>
      {showScore && <span className="bar-score">{side.score ?? 0}</span>}
    </div>
  );
}

function GameCard({ g }: { g: Game }) {
  const scored = g.state !== 'pre';
  // Highlight the winner of a finished game by dimming the loser.
  const a = Number(g.away.score),
    h = Number(g.home.score);
  const loser = g.state === 'post' && a !== h ? (a < h ? 'away' : 'home') : null;
  return (
    <div className={`bar-card game ${g.state}${loser ? ` loser-${loser}` : ''}`}>
      <div className="bar-status">
        {g.state === 'in' && <span className="live-dot" />}
        <span className="bar-league">{g.league.toUpperCase()}</span>
        {g.status}
      </div>
      <TeamRow side={g.away} showScore={scored} />
      <TeamRow side={g.home} showScore={scored} />
    </div>
  );
}

/**
 * A tall scoreboard bar across the bottom of the screen: one card per game.
 * When the cards don't fit, it scrolls through them slowly.
 */
export function SportsBar({ widget }: { widget: SportsWidget }) {
  const { shown, error } = useGames(widget);
  const list = shown?.slice(0, widget.maxGames ?? 30) ?? [];
  const windowRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState(false);
  const ids = list.map((g) => `${g.league}-${g.id}-${g.state}`).join(',');

  useLayoutEffect(() => {
    const win = windowRef.current,
      copy = copyRef.current;
    setScroll(!!win && !!copy && copy.scrollWidth > win.clientWidth);
  }, [ids]);

  const cards = list.map((g) => <GameCard key={`${g.league}-${g.id}`} g={g} />);
  // Seconds per full pass, so the speed stays the same whatever the number of games.
  const duration = Math.max(30, list.length * 8);
  return (
    <div className="sports-bar">
      <div className="bar-window" ref={windowRef}>
        {list.length ? (
          // While scrolling, two copies sit side by side; sliding left by one copy loops seamlessly.
          <div
            className={`bar-track${scroll ? ' scrolling' : ''}`}
            style={scroll ? { animationDuration: `${duration}s` } : undefined}
          >
            <div className="bar-copy" ref={copyRef}>
              {cards}
            </div>
            {scroll && (
              <div className="bar-copy" aria-hidden="true">
                {cards}
              </div>
            )}
          </div>
        ) : (
          <div className="bar-empty">
            <span className="bar-title">{widget.title ?? 'Scores'}</span>
            {emptyText(widget, shown, error)}
          </div>
        )}
      </div>
    </div>
  );
}
