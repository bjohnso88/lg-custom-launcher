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
  away: TeamSide;
  home: TeamSide;
}

export interface TeamSide {
  abbr: string;
  name: string;
  score?: string;
  /** Team logo URL from ESPN. */
  logo?: string;
}

interface RawCompetitor {
  homeAway?: string;
  score?: string;
  team?: {
    abbreviation?: string;
    displayName?: string;
    shortDisplayName?: string;
    logo?: string;
  };
}

interface RawEvent {
  id?: string;
  date?: string;
  status?: { type?: { state?: string; shortDetail?: string; detail?: string } };
  competitions?: { competitors?: RawCompetitor[] }[];
}

function team(c: RawCompetitor | undefined): TeamSide {
  const t = c?.team ?? {};
  return {
    abbr: t.abbreviation ?? '?',
    name: t.displayName ?? t.shortDisplayName ?? t.abbreviation ?? '?',
    score: c?.score,
    logo: typeof t.logo === 'string' && /^https:\/\//.test(t.logo) ? t.logo : undefined,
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

const matches = (want: string, side: TeamSide) =>
  want === side.abbr.toLowerCase() || side.name.toLowerCase().includes(want);

/**
 * Where a game ranks among `teams` (abbreviations or names, any case): 0 for a
 * game with the first team, 1 for the second, …; -1 when it has none of them.
 */
export function teamRank(g: Game, teams: string[] | undefined): number {
  const want = (teams ?? []).map((t) => t.trim().toLowerCase());
  return want.findIndex((w) => matches(w, g.away) || matches(w, g.home));
}

/** Keeps games involving one of `teams`; all games when the list is empty. */
export function filterTeams(games: Game[], teams: string[] | undefined): Game[] {
  if (!teams?.length) return games;
  return games.filter((g) => teamRank(g, teams) >= 0);
}

const ORDER: Record<GameState, number> = { in: 0, pre: 1, post: 2 };

/**
 * Live games first, then upcoming, then finished. Within each, games with
 * teams earlier in `teams` come first, then by start time (soonest first).
 */
export function sortGames(games: Game[], teams?: string[]): Game[] {
  const rank = (g: Game) => {
    const r = teamRank(g, teams);
    return r < 0 ? Number.MAX_SAFE_INTEGER : r;
  };
  return games.slice().sort((a, b) => ORDER[a.state] - ORDER[b.state] || rank(a) - rank(b) || a.start - b.start);
}

export function gameLine(g: Game): string {
  if (g.state === 'pre') return `${g.away.abbr} @ ${g.home.abbr} · ${g.status}`;
  return `${g.away.abbr} ${g.away.score ?? 0} – ${g.home.score ?? 0} ${g.home.abbr} · ${g.status}`;
}
