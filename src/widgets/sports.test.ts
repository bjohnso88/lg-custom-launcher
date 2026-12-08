import { describe, expect, it } from 'vitest';
import { filterTeams, gameLine, parseScoreboard, scoreboardUrl, sortGames, teamRank } from './sports';

const team = (abbr: string, name: string, homeAway: string, score?: string) => ({
  homeAway,
  score,
  team: { abbreviation: abbr, displayName: name },
});
const event = (id: string, state: string, detail: string, date: string, away: unknown, home: unknown) => ({
  id,
  date,
  status: { type: { state, shortDetail: detail } },
  competitions: [{ competitors: [home, away] }],
});

const data = {
  events: [
    event(
      '1',
      'post',
      'Final',
      '2026-12-07T18:00Z',
      team('DAL', 'Dallas Cowboys', 'away', '20'),
      team('PHI', 'Philadelphia Eagles', 'home', '27'),
    ),
    event(
      '2',
      'pre',
      'Sun 7:20 PM',
      '2026-12-08T01:20Z',
      team('KC', 'Kansas City Chiefs', 'away'),
      team('BUF', 'Buffalo Bills', 'home'),
    ),
    event(
      '3',
      'in',
      'Q4 2:01',
      '2026-12-07T21:25Z',
      team('GB', 'Green Bay Packers', 'away', '14'),
      team('MIN', 'Minnesota Vikings', 'home', '10'),
    ),
    event(
      '4',
      'pre',
      'Mon 7:15 PM',
      '2026-12-09T00:15Z',
      team('NYJ', 'New York Jets', 'away'),
      team('MIA', 'Miami Dolphins', 'home'),
    ),
    { id: 'bad', competitions: [{ competitors: [] }] },
  ],
};

describe('sports scores', () => {
  it('builds the ESPN scoreboard URL for a league', () => {
    expect(scoreboardUrl('nfl')).toBe('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard');
    expect(scoreboardUrl('epl')).toBe('https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard');
  });

  it('reads games, skipping malformed ones', () => {
    const games = parseScoreboard('nfl', data);
    expect(games).toHaveLength(4);
    expect(games[0]).toMatchObject({
      state: 'post',
      status: 'Final',
      away: { abbr: 'DAL', score: '20' },
      home: { abbr: 'PHI' },
    });
    expect(parseScoreboard('nfl', null)).toEqual([]);
    expect(parseScoreboard('nfl', { events: 'nope' })).toEqual([]);
  });

  it('puts live games first, then upcoming by start time, then finished', () => {
    expect(sortGames(parseScoreboard('nfl', data)).map((g) => g.id)).toEqual(['3', '2', '4', '1']);
  });

  it('ranks games by the order of your teams within live / upcoming / finished', () => {
    const games = parseScoreboard('nfl', data);
    const teams = ['Dolphins', 'Bills', 'Eagles'];
    expect(teamRank(games[1], teams)).toBe(1);
    expect(teamRank(games[2], teams)).toBe(-1);
    // upcoming: MIA (rank 0) before BUF (rank 1) even though BUF starts first
    expect(sortGames(filterTeams(games, teams), teams).map((g) => g.id)).toEqual(['4', '2', '1']);
  });

  it('keeps only https team logos', () => {
    const withLogo = {
      events: [
        event(
          '9',
          'pre',
          'x',
          '2026-12-08T00:00Z',
          { homeAway: 'away', team: { abbreviation: 'A', logo: 'https://a.espncdn.com/a.png' } },
          { homeAway: 'home', team: { abbreviation: 'B', logo: 'javascript:alert(1)' } },
        ),
      ],
    };
    const [g] = parseScoreboard('nhl', withLogo);
    expect(g.away.logo).toBe('https://a.espncdn.com/a.png');
    expect(g.home.logo).toBeUndefined();
  });

  it('filters by team abbreviation or name, any case', () => {
    const games = parseScoreboard('nfl', data);
    expect(filterTeams(games, ['kc', 'Vikings']).map((g) => g.id)).toEqual(['2', '3']);
    expect(filterTeams(games, [])).toHaveLength(4);
  });

  it('writes one line per game', () => {
    const [post, pre, live] = parseScoreboard('nfl', data);
    expect(gameLine(post)).toBe('DAL 20 – 27 PHI · Final');
    expect(gameLine(pre)).toBe('KC @ BUF · Sun 7:20 PM');
    expect(gameLine(live)).toBe('GB 14 – 10 MIN · Q4 2:01');
  });
});
