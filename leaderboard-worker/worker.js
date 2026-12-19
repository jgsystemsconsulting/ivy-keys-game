const ALLOWED_GAMES = new Set(['ivy-keys', 'ivy-sparkle']);
const ALLOWED_ORIGINS = new Set([
  'https://jgsystemsconsulting.github.io',
  'http://127.0.0.1:4193',
  'http://127.0.0.1:4197',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

// Kid-safe filter for short nicknames (checked against normalized alphanumeric text)
const BLOCKED_TERMS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'damn', 'crap', 'dick', 'cock',
  'pussy', 'cunt', 'slut', 'whore', 'porn', 'sex', 'nazi', 'kill', 'hate', 'idiot',
  'stupid', 'dumb', 'poop', 'butt', 'fag', 'nigger', 'nigga', 'retard', 'rape',
];

// Ephemeral in-memory rate limit (zero IPs written to DB or logs)
const recentPosts = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_POSTS = 10;

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  } else {
    headers['Access-Control-Allow-Origin'] = 'https://jgsystemsconsulting.github.io';
  }
  return headers;
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(request),
    },
  });
}

function cleanNickname(raw) {
  if (typeof raw !== 'string') return { error: 'Enter a nickname!' };
  const cleaned = raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^A-Za-z0-9 _'!-]/g, '')
    .slice(0, 14)
    .trim();
  if (cleaned.length < 1) return { error: 'Enter a nickname (letters or numbers)!' };
  const flat = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (BLOCKED_TERMS.some((term) => flat.includes(term))) {
    return { error: 'Please pick a kind nickname!' };
  }
  return { nickname: cleaned };
}

function allowPost(key) {
  const now = Date.now();
  const prev = (recentPosts.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_POSTS) {
    recentPosts.set(key, prev);
    return false;
  }
  prev.push(now);
  recentPosts.set(key, prev);
  if (recentPosts.size > 500) {
    const oldest = recentPosts.keys().next().value;
    if (oldest) recentPosts.delete(oldest);
  }
  return true;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (url.pathname === '/health' && method === 'GET') {
      return jsonResponse(request, { ok: true });
    }

    if (url.pathname === '/scores' && method === 'GET') {
      const game = url.searchParams.get('game') || 'ivy-keys';
      if (!ALLOWED_GAMES.has(game)) {
        return jsonResponse(request, { ok: false, error: 'Unknown game' }, 400);
      }
      const limitParam = Number(url.searchParams.get('limit') || '20');
      const limit = Number.isFinite(limitParam)
        ? Math.max(1, Math.min(50, Math.floor(limitParam)))
        : 20;

      try {
        const topRes = await env.DB.prepare(
          'SELECT id, nickname, stage, score, played_at FROM scores WHERE game = ? ORDER BY stage DESC, score DESC, played_at DESC LIMIT ?',
        )
          .bind(game, limit)
          .all();

        const recentRes = await env.DB.prepare(
          'SELECT id, nickname, stage, score, played_at FROM scores WHERE game = ? ORDER BY played_at DESC LIMIT 12',
        )
          .bind(game)
          .all();

        return jsonResponse(request, {
          ok: true,
          game,
          top: topRes.results || [],
          recent: recentRes.results || [],
        });
      } catch (err) {
        console.error(JSON.stringify({ event: 'scores_get_error', game, message: String(err) }));
        return jsonResponse(request, { ok: false, error: 'Could not load scores' }, 500);
      }
    }

    if (url.pathname === '/scores' && method === 'POST') {
      const rateKey = request.headers.get('CF-Connecting-IP') || 'anon';
      if (!allowPost(rateKey)) {
        return jsonResponse(request, { ok: false, error: 'Wait a moment and try again!' }, 429);
      }

      const rawText = await request.text();
      if (rawText.length > 512) {
        return jsonResponse(request, { ok: false, error: 'Request too large' }, 413);
      }

      let body;
      try {
        body = JSON.parse(rawText);
      } catch {
        return jsonResponse(request, { ok: false, error: 'Invalid JSON' }, 400);
      }

      const game = typeof body.game === 'string' ? body.game : '';
      if (!ALLOWED_GAMES.has(game)) {
        return jsonResponse(request, { ok: false, error: 'Unknown game' }, 400);
      }

      const nick = cleanNickname(body.nickname);
      if (nick.error) {
        return jsonResponse(request, { ok: false, error: nick.error }, 400);
      }

      const maxStage = 99999;
      const stage = Number.isFinite(Number(body.stage))
        ? Math.max(1, Math.min(maxStage, Math.floor(Number(body.stage))))
        : 1;
      const score = Number.isFinite(Number(body.score))
        ? Math.max(0, Math.min(999999, Math.floor(Number(body.score))))
        : 0;
      const runId =
        typeof body.run_id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(body.run_id)
          ? body.run_id
          : null;

      try {
        let inserted;
        if (runId) {
          inserted = await env.DB.prepare(
            `INSERT INTO scores (game, nickname, stage, score, run_id, played_at)
             VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
             ON CONFLICT(run_id) WHERE run_id IS NOT NULL DO UPDATE SET
               nickname = excluded.nickname,
               stage = MAX(scores.stage, excluded.stage),
               score = MAX(scores.score, excluded.score),
               played_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
             RETURNING id, game, nickname, stage, score, played_at`,
          )
            .bind(game, nick.nickname, stage, score, runId)
            .first();
        } else {
          inserted = await env.DB.prepare(
            'INSERT INTO scores (game, nickname, stage, score) VALUES (?, ?, ?, ?) RETURNING id, game, nickname, stage, score, played_at',
          )
            .bind(game, nick.nickname, stage, score)
            .first();
        }

        console.log(JSON.stringify({ event: 'score_saved', game, stage, score, upsert: Boolean(runId) }));
        return jsonResponse(request, { ok: true, entry: inserted }, 201);
      } catch (err) {
        console.error(JSON.stringify({ event: 'scores_post_error', game, message: String(err) }));
        return jsonResponse(request, { ok: false, error: 'Could not save score' }, 500);
      }
    }

    return jsonResponse(request, { ok: false, error: 'Not found' }, 404);
  },
};
