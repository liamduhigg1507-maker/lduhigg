import { userFrom, isAdmin, json } from '../../../../lib/server.js';
import { LEVELS } from '../../../../lib/practice.js';

const BASE = 'https://api.elevenlabs.io/v1/convai/conversations';
const val = (o) => (o && typeof o === 'object' ? (o.value !== undefined ? o.value : o.rationale) : o);

// Admin only. Pulls recent practice calls and their feedback from ElevenLabs.
export async function GET(req) {
  const user = await userFrom(req);
  if (!user || !isAdmin(user.email)) return json({ error: 'Admin only' }, 403);
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return json({ keyMissing: true, calls: [] });
  const h = { 'xi-api-key': key };
  try {
    const lists = await Promise.all(LEVELS.map(async (l) => {
      const r = await fetch(`${BASE}?agent_id=${l.agent}&page_size=8`, { headers: h });
      if (!r.ok) throw new Error('ElevenLabs said ' + r.status);
      const d = await r.json();
      return (d.conversations || []).map((c) => ({ ...c, level: l.level, who: l.name }));
    }));
    const recent = lists.flat().sort((a, b) => b.start_time_unix_secs - a.start_time_unix_secs).slice(0, 12);
    const calls = await Promise.all(recent.map(async (c) => {
      let d = {};
      try { const r = await fetch(`${BASE}/${c.conversation_id}`, { headers: h }); if (r.ok) d = await r.json(); } catch (e) {}
      const a = d.analysis || {};
      const dc = a.data_collection_results || {};
      const ec = a.evaluation_criteria_results || {};
      const score = ec.setup_quality ? ec.setup_quality.rationale : null;
      return {
        id: c.conversation_id, level: c.level, who: c.who, start: c.start_time_unix_secs, secs: c.call_duration_secs,
        summary: a.transcript_summary || c.transcript_summary || '',
        score: dc.setup_quality ? val(dc.setup_quality) : (ec.setup_quality ? ec.setup_quality.result : null),
        why: score,
        stepsMissed: val(dc.steps_missed), best: val(dc.best_moment), better: val(dc.better_line),
        transcript: (d.transcript || []).filter((t) => t.message).map((t) => ({ role: t.role, text: t.message })).slice(0, 80),
      };
    }));
    return json({ calls });
  } catch (e) { return json({ error: e.message, calls: [] }, 502); }
}
