// Small pure helpers for the friendly bits: follow-up progress, weekly stats, streaks.
import { FOLLOWUP_DAYS } from './followups.js';

// Steps shown on a quote: Draft, Sent, Day 2, Day 7, Day 14. Each { label, state: 'done'|'next'|'todo' }.
export function quoteSteps(q) {
  const labels = ['Draft', 'Sent'].concat(FOLLOWUP_DAYS.map((d) => 'Day ' + d));
  let done = 1;                                    // draft always exists
  if (q.sent_at || ['open', 'replied', 'won', 'lost'].includes(q.status)) done = 2 + (Number(q.followups_sent) || 0);
  const closed = ['replied', 'won', 'lost'].includes(q.status);
  return labels.map((label, i) => ({ label, state: i < done ? 'done' : (!closed && i === done ? 'next' : 'todo') }));
}

const DAY = 86400000;
const weekStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); const day = (x.getDay() + 6) % 7; return x.getTime() - day * DAY; };

// Weeks in a row (ending this week, or last week if nothing yet this week) with at least one quote made.
export function weekStreak(quotes, now = new Date()) {
  const weeks = new Set(quotes.map((q) => weekStart(q.created_at)));
  let w = weekStart(now); if (!weeks.has(w)) w -= 7 * DAY;
  let n = 0; while (weeks.has(w)) { n++; w -= 7 * DAY; }
  return n;
}

export function stats(quotes, now = new Date()) {
  const wk = weekStart(now);
  const thisWeek = quotes.filter((q) => new Date(q.created_at).getTime() >= wk).length;
  const decided = quotes.filter((q) => q.status === 'won' || q.status === 'lost');
  const won = quotes.filter((q) => q.status === 'won');
  const waiting = quotes.filter((q) => q.status === 'open').length;
  const drafts = quotes.filter((q) => q.status === 'draft').length;
  return {
    thisWeek, waiting, drafts, wonCount: won.length,
    wonValue: Math.round(won.reduce((s, q) => s + Number(q.total || 0), 0) * 100) / 100,
    winRate: decided.length ? Math.round((won.length / decided.length) * 100) : null,
    streak: weekStreak(quotes, now)
  };
}
