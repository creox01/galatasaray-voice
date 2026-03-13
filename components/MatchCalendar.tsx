"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeShort: string;
  awayShort: string;
  homeLogo: string;
  awayLogo: string;
  date: string;
  time: string;
  competition: string;
  competitionLogo: string;
  round: string;
  venue: string | null;
  city: string | null;
  isGsHome: boolean;
  isLive: boolean;
  isFinished: boolean;
  status: string;
  statusText: string | null;
  elapsed: number | null;
  scoreHome: number | null;
  scoreAway: number | null;
}

type Tab = "upcoming" | "recent";

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const days = ["Paz", "Pzt", "Sal", "Car", "Per", "Cum", "Cmt"];
  const months = [
    "Oca", "Sub", "Mar", "Nis", "May", "Haz",
    "Tem", "Agu", "Eyl", "Eki", "Kas", "Ara",
  ];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}`;
}

function getRelativeDay(dateStr: string): string | null {
  const matchDate = new Date(dateStr);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const matchStart = new Date(matchDate.getFullYear(), matchDate.getMonth(), matchDate.getDate());
  const diffDays = Math.round((matchStart.getTime() - todayStart.getTime()) / 86400000);

  if (diffDays === 0) return "Bugun";
  if (diffDays === 1) return "Yarin";
  if (diffDays === -1) return "Dun";
  return null;
}

function MatchCard({ match, index }: { match: Match; index: number }) {
  const relDay = getRelativeDay(match.date);
  const isGS = (name: string) => name.toLowerCase().includes("galatasaray");

  return (
    <motion.div
      key={match.id}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06 }}
      className={`glass-card p-3 transition-all ${
        match.isLive ? "!border-gs-yellow/30 glow-yellow" : ""
      }`}
    >
      {/* Live badge */}
      {match.isLive && (
        <div className="flex items-center gap-1.5 mb-2">
          <div className="w-1.5 h-1.5 rounded-full bg-red-500 pulse-live" />
          <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">
            Canli {match.statusText || ""}
          </span>
        </div>
      )}

      <div className="flex items-center gap-3">
        {/* Date/Time column */}
        <div className="flex flex-col items-center w-14 flex-shrink-0">
          {relDay ? (
            <span className={`text-[10px] font-semibold ${relDay === "Bugun" ? "text-gs-yellow" : "text-gs-text-muted"}`}>
              {relDay}
            </span>
          ) : (
            <span className="text-[10px] text-gs-text-muted leading-tight text-center">
              {formatDate(match.date)}
            </span>
          )}
          <span className="text-sm font-bold text-gs-yellow">{match.time}</span>
        </div>

        {/* Teams */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            {/* Home team */}
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              {match.homeLogo && (
                <img src={match.homeLogo} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
              )}
              <span className={`text-sm font-medium truncate ${isGS(match.homeTeam) ? "text-gs-yellow" : "text-white"}`}>
                {match.homeShort}
              </span>
            </div>

            {/* Score or "vs" */}
            {match.isLive || match.isFinished ? (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 flex-shrink-0">
                <span className={`text-sm font-bold ${isGS(match.homeTeam) ? "text-gs-yellow" : "text-white"}`}>
                  {match.scoreHome ?? "-"}
                </span>
                <span className="text-[10px] text-gs-text-muted">-</span>
                <span className={`text-sm font-bold ${isGS(match.awayTeam) ? "text-gs-yellow" : "text-white"}`}>
                  {match.scoreAway ?? "-"}
                </span>
              </div>
            ) : (
              <span className="text-gs-text-muted text-[10px] flex-shrink-0 px-1">vs</span>
            )}

            {/* Away team */}
            <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-end">
              <span className={`text-sm font-medium truncate ${isGS(match.awayTeam) ? "text-gs-yellow" : "text-white"}`}>
                {match.awayShort}
              </span>
              {match.awayLogo && (
                <img src={match.awayLogo} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
              )}
            </div>
          </div>

          {/* Competition + venue */}
          <div className="flex items-center gap-1 mt-0.5">
            {match.competitionLogo && (
              <img src={match.competitionLogo} alt="" className="w-3 h-3 object-contain" />
            )}
            <span className="text-[10px] text-gs-text-muted truncate">
              {match.competition}
              {match.venue ? ` \u00B7 ${match.venue}` : ""}
            </span>
          </div>
        </div>
      </div>

      {/* Status badge */}
      {match.isFinished && (
        <div className="mt-1.5 flex justify-end">
          <span className="text-[9px] text-gs-text-muted bg-white/5 px-1.5 py-0.5 rounded">
            {match.statusText || "Bitti"}
          </span>
        </div>
      )}
      {(match.status === "STATUS_POSTPONED" || match.status === "STATUS_CANCELLED") && (
        <div className="mt-1.5 flex justify-end">
          <span className={`text-[9px] px-1.5 py-0.5 rounded ${
            match.status === "STATUS_POSTPONED"
              ? "text-yellow-400 bg-yellow-400/10"
              : "text-red-400 bg-red-400/10"
          }`}>
            {match.statusText}
          </span>
        </div>
      )}
    </motion.div>
  );
}

export default function MatchCalendar() {
  const [upcoming, setUpcoming] = useState<Match[]>([]);
  const [recent, setRecent] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("upcoming");
  const hasLiveRef = useRef(false);

  const fetchMatches = useCallback(async () => {
    try {
      const res = await fetch("/api/matches");
      const data = await res.json();

      if (data.error) {
        setError(data.error);
      } else {
        setUpcoming(data.upcoming || []);
        setRecent(data.recent || []);
        setUpdatedAt(data.updatedAt || null);
        hasLiveRef.current = (data.upcoming || []).some((m: Match) => m.isLive);
        setError(null);
      }
    } catch {
      setError("Baglanti hatasi");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches();
    // Live mac varsa 60s, yoksa 5dk'da bir yenile
    const interval = setInterval(fetchMatches, hasLiveRef.current ? 60000 : 300000);
    return () => clearInterval(interval);
  }, [fetchMatches]);

  const currentMatches = tab === "upcoming" ? upcoming : recent;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-gs-yellow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <h3 className="text-sm font-semibold text-white">Fikstur</h3>
        </div>
        {updatedAt && (
          <span className="text-[9px] text-gs-text-muted">
            {new Date(updatedAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
          </span>
        )}
      </div>

      {/* Tabs */}
      {!loading && !error && (
        <div className="flex gap-1 p-0.5 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
          <button
            onClick={() => setTab("upcoming")}
            className={`flex-1 py-1.5 rounded-md text-[11px] font-medium transition-all ${
              tab === "upcoming"
                ? "bg-gs-yellow/15 text-gs-yellow"
                : "text-gs-text-muted hover:text-white"
            }`}
          >
            Yaklasan ({upcoming.length})
          </button>
          <button
            onClick={() => setTab("recent")}
            className={`flex-1 py-1.5 rounded-md text-[11px] font-medium transition-all ${
              tab === "recent"
                ? "bg-gs-yellow/15 text-gs-yellow"
                : "text-gs-text-muted hover:text-white"
            }`}
          >
            Sonuclar ({recent.length})
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card p-3 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-14 h-8 bg-white/5 rounded" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 bg-white/5 rounded w-2/3" />
                  <div className="h-3 bg-white/5 rounded w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-gs-text-muted mb-2">Fikstur yuklenemedi</p>
          <button
            onClick={fetchMatches}
            className="text-[10px] text-gs-yellow hover:underline"
          >
            Tekrar dene
          </button>
        </div>
      )}

      {/* Match list */}
      {!loading && !error && (
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-2"
          >
            {currentMatches.length > 0 ? (
              currentMatches.map((match, i) => (
                <MatchCard key={match.id} match={match} index={i} />
              ))
            ) : (
              <div className="glass-card p-4 text-center">
                <p className="text-xs text-gs-text-muted">
                  {tab === "upcoming" ? "Yaklasan mac bulunamadi" : "Son sonuc bulunamadi"}
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Source attribution */}
      {!loading && !error && (upcoming.length > 0 || recent.length > 0) && (
        <p className="text-[8px] text-gs-text-muted/50 text-center pt-1">
          espn.com
        </p>
      )}
    </div>
  );
}
