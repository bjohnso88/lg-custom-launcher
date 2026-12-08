/**
 * Live scores from ESPN's public scoreboard feed (no API key). One request per
 * league; each game becomes a short line like "KC 24 – 17 BUF · Q3 4:12".
 */

export const LEAGUES = {
  nfl: 'football/nfl',
  ncaaf: 'football/college-football',
  nba: 'basketball/nba',
  wnba: 'basketball/wnba',
  ncaab: 'basketball/mens-college-basketball',
  mlb: 'baseball/mlb',
  nhl: 'hockey/nhl',
  mls: 'soccer/usa.1',
  epl: 'soccer/eng.1',
} as const;

export type League = keyof typeof LEAGUES;

export function scoreboardUrl(league: League): string {
  return `https://site.api.espn.com/apis/site/v2/sports/${LEAGUES[league]}/scoreboard`;
}

export type GameState = 'pre' | 'in' | 'post';

export interface Game {
  league: League;
  id: string;
  state: GameState;
  /** "Q3 4:12", "Final", "Sun 1:00 PM", … as ESPN words it. */
  status: string;
  start: number;
  away: { abbr: string; name: string; score?: string };
  home: { abbr: string; name: string; score?: string };
}

interface RawCompetitor {
  homeAway?: string;
  score?: string;
  team?: {
    abbreviation?: string;
    displayName?: string;
    shortDisplayName?: string;
  };
}

interface RawEvent {
  id?: string;
  date?: string;
  status?: { type?: { state?: string; shortDetail?: string; detail?: string } };
  competitions?: { competitors?: RawCompetitor[] }[];
}

function team(c: RawCompetitor | undefined) {
  const t = c?.team ?? {};
  return {
    abbr: t.abbreviation ?? '?',
    name: t.displayName ?? t.shortDisplayName ?? t.abbreviation ?? '?',
    score: c?.score,
  };
}

/** Games in one league's scoreboard response. Skips anything malformed. */
export function parseScoreboard(league: League, data: unknown): Game[] {
  const events = (data as { events?: RawEvent[] } | null)?.events;
  if (!Array.isArray(events)) return [];
  const games: Game[] = [];
  for (const e of events) {
    const comps = e?.competitions?.[0]?.competitors;
    if (!Array.isArray(comps) || comps.length < 2) continue;
    const st = e.status?.type ?? {};
    const state: GameState = st.state === 'in' || st.state === 'post' ? st.state : 'pre';
    games.push({
      league,
      id: String(e.id ?? games.length),
      state,
      status: st.shortDetail ?? st.detail ?? '',
      start: e.date ? Date.parse(e.date) || 0 : 0,
      away: team(comps.find((c) => c.homeAway === 'away') ?? comps[1]),
      home: team(comps.find((c) => c.homeAway === 'home') ?? comps[0]),
    });
  }
  return games;
}

/** Keeps games involving one of `teams` (abbreviations or names, any case); all games when empty. */
export function filterTeams(games: Game[], teams: string[] | undefined): Game[] {
  if (!teams?.length) return games;
  const want = teams.map((t) => t.trim().toLowerCase());
  const hit = (s: { abbr: string; name: string }) =>
    want.some((w) => w === s.abbr.toLowerCase() || s.name.toLowerCase().includes(w));
  return games.filter((g) => hit(g.away) || hit(g.home));
}

const ORDER: Record<GameState, number> = { in: 0, pre: 1, post: 2 };

/** Live games first, then upcoming (soonest first), then finished. */
export function sortGames(games: Game[]): Game[] {
  return games.slice().sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.start - b.start);
}

export function gameLine(g: Game): string {
  if (g.state === 'pre') return `${g.away.abbr} @ ${g.home.abbr} · ${g.status}`;
  return `${g.away.abbr} ${g.away.score ?? 0} – ${g.home.score ?? 0} ${g.home.abbr} · ${g.status}`;
}
