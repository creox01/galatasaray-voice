import { NextResponse } from "next/server";

// ESPN free public API - no key needed
// Galatasaray ID: 432, Turkish Super Lig: tur.1
const GS_ID = "432";
const LEAGUES = [
  { slug: "tur.1", name: "Super Lig" },
  { slug: "uefa.champions", name: "Champions League" },
  { slug: "uefa.europa", name: "Europa League" },
  { slug: "uefa.europa.conf", name: "Conference League" },
];

const ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer";

interface ESPNEvent {
  id: string;
  date: string;
  name: string;
  shortName: string;
  competitions: Array<{
    id: string;
    status: {
      type: {
        name: string;
        state: string;
        description: string;
        detail: string;
        shortDetail: string;
      };
      displayClock?: string;
    };
    competitors: Array<{
      id: string;
      homeAway: string;
      team: {
        id: string;
        displayName: string;
        shortDisplayName: string;
        abbreviation: string;
        logos?: Array<{ href: string }>;
      };
      score?: { value?: number; displayValue?: string } | string;
    }>;
    venue?: {
      fullName?: string;
      city?: string;
    };
  }>;
  league?: {
    abbreviation?: string;
  };
}

// In-memory cache: 10 min TTL
let cache: { data: unknown; timestamp: number } | null = null;
const CACHE_TTL = 10 * 60 * 1000;

// Override ESPN abbreviations with Turkish-friendly short names
const ABBR_MAP: Record<string, string> = {
  "GAL": "GS",
  "FEN": "FB",
  "BES": "BJK",
  "TRAB": "TS",
  "IBFK": "BAS",
  "ANT": "ANT",
  "SVS": "SVS",
  "KON": "KON",
  "KOC": "KOC",
  "KAS": "KAS",
  "GOZ": "GOZ",
  "SAM": "SAM",
  "GEN": "GEN",
  "LIV": "LIV",
  "BAR": "BAR",
  "RMA": "RMA",
  "BAY": "BAY",
  "MCI": "MCI",
  "PSG": "PSG",
  "JUV": "JUV",
  "BVB": "BVB",
  "ATM": "ATM",
  "INT": "INT",
};

function shortName(abbr: string): string {
  return ABBR_MAP[abbr] || abbr;
}

function getScore(competitor: ESPNEvent["competitions"][0]["competitors"][0]): number | null {
  const s = competitor.score;
  if (s == null) return null;
  if (typeof s === "string") {
    const n = parseInt(s, 10);
    return isNaN(n) ? null : n;
  }
  if (typeof s === "object") {
    if (s.value != null) return s.value;
    if (s.displayValue != null) return parseInt(s.displayValue, 10);
  }
  return null;
}

function parseEvent(event: ESPNEvent, leagueName: string) {
  const comp = event.competitions[0];
  const homeTeam = comp.competitors.find((c) => c.homeAway === "home") || comp.competitors[0];
  const awayTeam = comp.competitors.find((c) => c.homeAway === "away") || comp.competitors[1];

  const statusState = comp.status?.type?.state || "";
  const statusName = comp.status?.type?.name || "";
  const statusDetail = comp.status?.type?.shortDetail || comp.status?.type?.detail || "";

  // ESPN marks postponed/cancelled as state "post" too, so check name first
  const isPostponed = statusName === "STATUS_POSTPONED";
  const isCancelled = statusName === "STATUS_CANCELLED";
  const isLive = statusState === "in";
  const isFinished = statusState === "post" && !isPostponed && !isCancelled;

  let statusText: string | null = null;
  if (isPostponed) {
    statusText = "Ertelendi";
  } else if (isCancelled) {
    statusText = "Iptal";
  } else if (isLive) {
    statusText = statusDetail || "Canli";
  } else if (isFinished) {
    statusText = "Bitti";
    if (statusName === "STATUS_FULL_TIME_AET") statusText = "Uzatma Sonrasi";
    if (statusName === "STATUS_FULL_TIME_PEN") statusText = "Penaltilar";
  }

  const isGsHome = homeTeam.team.id === GS_ID;

  return {
    id: event.id,
    homeTeam: homeTeam.team.displayName,
    awayTeam: awayTeam.team.displayName,
    homeShort: shortName(homeTeam.team.abbreviation) || homeTeam.team.shortDisplayName,
    awayShort: shortName(awayTeam.team.abbreviation) || awayTeam.team.shortDisplayName,
    homeLogo: homeTeam.team.logos?.[0]?.href || `https://a.espncdn.com/i/teamlogos/soccer/500/${homeTeam.team.id}.png`,
    awayLogo: awayTeam.team.logos?.[0]?.href || `https://a.espncdn.com/i/teamlogos/soccer/500/${awayTeam.team.id}.png`,
    date: event.date,
    time: new Date(event.date).toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Istanbul",
    }),
    competition: leagueName,
    competitionLogo: "",
    round: "",
    venue: comp.venue?.fullName || null,
    city: comp.venue?.city || null,
    isGsHome,
    isLive,
    isFinished,
    status: statusName,
    statusText,
    elapsed: isLive ? (comp.status?.displayClock || null) : null,
    scoreHome: (isLive || isFinished) ? getScore(homeTeam) : null,
    scoreAway: (isLive || isFinished) ? getScore(awayTeam) : null,
  };
}

// Generate date strings for a range (YYYYMMDD format)
function dateRange(startDaysFromNow: number, endDaysFromNow: number): string[] {
  const dates: string[] = [];
  const now = new Date();
  for (let i = startDaysFromNow; i <= endDaysFromNow; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    dates.push(`${y}${m}${day}`);
  }
  return dates;
}

async function fetchGSMatches(): Promise<{ upcoming: ReturnType<typeof parseEvent>[]; recent: ReturnType<typeof parseEvent>[] }> {
  const upcoming: ReturnType<typeof parseEvent>[] = [];
  const recent: ReturnType<typeof parseEvent>[] = [];

  // Scan: past 7 days for recent results + next 45 days for upcoming
  // ESPN scoreboard accepts date ranges like ?dates=YYYYMMDD-YYYYMMDD
  const pastStart = dateRange(-7, -7)[0];
  const pastEnd = dateRange(-1, -1)[0];
  const futureStart = dateRange(0, 0)[0];
  const futureEnd = dateRange(45, 45)[0];

  const fetches: Promise<void>[] = [];

  for (const league of LEAGUES) {
    // Past matches (recent results)
    fetches.push(
      fetch(`${ESPN_BASE}/${league.slug}/scoreboard?dates=${pastStart}-${pastEnd}`)
        .then((r) => r.json())
        .then((data) => {
          for (const event of data.events || []) {
            const comp = event.competitions?.[0];
            if (!comp?.competitors) continue;
            const isGS = comp.competitors.some(
              (c: { team: { id: string } }) => c.team.id === GS_ID
            );
            if (isGS) {
              recent.push(parseEvent(event, league.name));
            }
          }
        })
        .catch(() => {})
    );

    // Upcoming matches
    fetches.push(
      fetch(`${ESPN_BASE}/${league.slug}/scoreboard?dates=${futureStart}-${futureEnd}`)
        .then((r) => r.json())
        .then((data) => {
          for (const event of data.events || []) {
            const comp = event.competitions?.[0];
            if (!comp?.competitors) continue;
            const isGS = comp.competitors.some(
              (c: { team: { id: string } }) => c.team.id === GS_ID
            );
            if (isGS) {
              upcoming.push(parseEvent(event, league.name));
            }
          }
        })
        .catch(() => {})
    );
  }

  await Promise.all(fetches);

  // Sort: upcoming by date ascending, recent by date descending
  upcoming.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  recent.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return { upcoming, recent: recent.slice(0, 5) };
}

export async function GET() {
  // Return cached data if fresh
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) {
    return NextResponse.json(cache.data);
  }

  try {
    const { upcoming, recent } = await fetchGSMatches();

    const result = {
      upcoming,
      recent,
      updatedAt: new Date().toISOString(),
    };

    cache = { data: result, timestamp: Date.now() };
    return NextResponse.json(result);
  } catch (error) {
    console.error("ESPN API error:", error);

    if (cache) {
      return NextResponse.json({ ...(cache.data as object), stale: true });
    }

    return NextResponse.json(
      { upcoming: [], recent: [], error: "Fikstur yuklenemedi" },
      { status: 500 }
    );
  }
}
