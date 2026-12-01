
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

import {
  createHmac,
  timingSafeEqual,
  randomBytes,
  createHash
} from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const END = Date.parse('2026-12-02T20:28:00+05:30');
const HIDE = END + 48 * 3600000;

const json = (v, status = 200) =>
  NextResponse.json(v, {
    status,
    headers: {
      'Cache-Control': 'no-store'
    }
  });

const db = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    }
  );

function hashToken(token) {
  return createHash('sha256')
    .update(token)
    .digest('hex');
}

function newToken() {
  return 'LAKA-' +
    randomBytes(16).toString('hex').toUpperCase();
}

function normalizeToken(token) {
  return String(token || '').trim().toUpperCase();
}

function whatsapp(entry) {
  return 'https://wa.me/94765451547?text=' +
    encodeURIComponent(
      `LAKA Giveaway\n` +
      `Name: ${entry.name}\n` +
      `Members: ${entry.member_count}\n` +
      `Entry ID: ${entry.id}\n` +
      `Screenshot proof:`
    );
}

function auth(r) {

  const k = process.env.ADMIN_SESSION_SECRET;

  const [t, n, s] = (
    r.cookies.get('laka_admin')?.value || ''
  ).split('.');

  if (
    !k ||
    k.length < 32 ||
    !n ||
    !s ||
    !Number.isFinite(+t) ||
    +t <= Date.now()
  ) return false;

  const a = Buffer.from(s);

  const b = Buffer.from(
    createHmac('sha256', k)
      .update(t + '.' + n)
      .digest('hex')
  );

  return a.length === b.length &&
    timingSafeEqual(a, b);
}

async function settings(d) {

  const { data, error } = await d
    .from('giveaway_config')
    .select('winners_published,ends_at')
    .eq('id', 1)
    .single();

  if (error) throw error;

  return { ...data, winners_published: data.winners_published && Date.parse(data.ends_at) === END };
}

export async function GET(r) {

  try {

    const admin =
      new URL(r.url).searchParams.get('admin') === '1';

    if (admin && !auth(r)) {
      return json({ error: 'Login required' }, 401);
    }

    const now = Date.now();

    const base = {
      serverTime: now,
      endsAt: END,
      displayUntil: HIDE
    };

    if (!admin && now >= HIDE) {

      return json({
        ...base,
        phase: 'hidden',
        entries: []
      });

    }

    const d = db();
    const s = await settings(d);

    const phase =
      now < END
        ? 'active'
        : s.winners_published
          ? 'winners'
          : 'verifying';

    if (!admin && phase === 'verifying') {

      return json({
        ...base,
        phase,
        entries: []
      });

    }

    let q = d
      .from('giveaway_entries')
      .select('id,name,member_count,status,created_at')
      .order('member_count', { ascending: false })
      .order('created_at')
      .order('id');

    if (!admin) {

      q = phase === 'winners'
        ? q.eq('status', 'verified').limit(3)
        : q.neq('status', 'rejected').limit(100);

    } else {

      q = q.limit(1000);

    }

    const { data, error } = await q;

    if (error) throw error;

    return json({
      ...base,
      phase,
      entries: data,
      published: s.winners_published
    });

  } catch (e) {

    console.error(e.message);

    return json({
      error: 'Unable to load giveaway'
    }, 500);

  }
}

export async function POST(r) {

  const origin = r.headers.get('origin');

  if (
    !origin ||
    (
      origin !== new URL(r.url).origin &&
      origin !== 'https://' + r.headers.get('host')
    )
  ) {
    return json({ error: 'Invalid origin' }, 403);
  }

  try {

    const raw = await r.text();

    if (raw.length > 4096) {
      return json({ error: 'Request too large' }, 413);
    }

    let b;

    try {
      b = JSON.parse(raw);
    } catch {
      return json({ error: 'Invalid request' }, 400);
    }

    const d = db();
    const action = b.action;

    const count = Number(b.member_count);

    const validCount =
      Number.isInteger(count) &&
      count >= 1 &&
      count <= 100000;

    const name = String(b.name || '')
      .trim()
      .replace(/\s+/g, ' ');

    const validName =
      name.length >= 2 &&
      name.length <= 40;

    // NEW ENTRY

    if (action === 'submit') {

      if (Date.now() >= END) {
        return json({ error: 'Giveaway ended' }, 403);
      }

      if (!validName || !validCount) {
        return json({ error: 'Invalid name or count' }, 400);
      }

      const token = newToken();

      const { data, error } = await d
        .from('giveaway_entries')
        .insert({
          name,
          member_count: count,
          status: 'pending',
          edit_token_hash: hashToken(token)
        })
        .select('id,name,member_count,status')
        .single();

      if (error) throw error;

      return json({
        entry: data,
        edit_code: token,
        whatsapp: whatsapp(data)
      }, 201);

    }

    // LOAD OR UPDATE OWN ENTRY

    if (
      action === 'load_my_entry' ||
      action === 'update_my_entry'
    ) {

      if (Date.now() >= END) {
        return json({ error: 'Editing period ended' }, 403);
      }

      const token = normalizeToken(b.edit_code);

      if (!/^LAKA-[0-9A-F]{32}$/.test(token)) {
        return json({ error: 'Invalid private edit code' }, 400);
      }

      const hash = hashToken(token);

      const { data: entry, error } = await d
        .from('giveaway_entries')
        .select('id,name,member_count,status')
        .eq('edit_token_hash', hash)
        .maybeSingle();

      if (error) throw error;

      if (!entry) {
        return json({ error: 'Invalid private edit code' }, 404);
      }

      if (entry.status === 'rejected') {
        return json({
          error: 'Contact admin about this entry'
        }, 403);
      }

      if (action === 'load_my_entry') {
        return json({ entry });
      }

      if (!validName || !validCount) {
        return json({
          error: 'Invalid name or member count'
        }, 400);
      }

      if (Date.now() >= END) {
        return json({ error: 'Editing period ended' }, 403);
      }

      const { data, error: updateError } = await d
        .from('giveaway_entries')
        .update({
          name,
          member_count: count,
          status: 'pending',
          updated_at: new Date().toISOString()
        })
        .eq('id', entry.id)
        .eq('edit_token_hash', hash)
        .neq('status', 'rejected')
        .select('id,name,member_count,status')
        .maybeSingle();

      if (updateError) throw updateError;

      if (!data) {
        return json({ error: 'Entry unavailable' }, 409);
      }

      return json({
        success: true,
        entry: data,
        whatsapp: whatsapp(data)
      });

    }

    // ADMIN AUTHENTICATION

    if (!auth(r)) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const s = await settings(d);

    if (
      s.winners_published &&
      action !== 'unpublish'
    ) {

      return json({
        error: 'Unpublish before editing'
      }, 409);

    }

    let result;

    // WINNER PUBLISHING

    if (
      action === 'publish' ||
      action === 'unpublish'
    ) {

      if (action === 'publish') {

        if (
          Date.now() < END ||
          Date.now() >= HIDE
        ) {
          return json({
            error: 'Outside publishing period'
          }, 403);
        }

        const { count, error } = await d
          .from('giveaway_entries')
          .select('id', {
            count: 'exact',
            head: true
          })
          .eq('status', 'verified');

        if (error) throw error;

        if (count < 3) {
          return json({
            error: 'Verify at least three entries'
          }, 400);
        }

      }

      result = await d
        .from('giveaway_config')
        .update({
          winners_published: action === 'publish',
          ends_at: new Date(END).toISOString(),
          display_until: new Date(HIDE).toISOString()
        })
        .eq('id', 1);

    } else {

      if (
        !/^[0-9a-f-]{36}$/i.test(String(b.id))
      ) {
        return json({ error: 'Invalid ID' }, 400);
      }

      if (action === 'delete') {

        result = await d
          .from('giveaway_entries')
          .delete()
          .eq('id', b.id);

      } else if (
        action === 'verify' ||
        action === 'reject' ||
        (action === 'edit' && validCount)
      ) {

        result = await d
          .from('giveaway_entries')
          .update(
            action === 'edit'
              ? {
                  member_count: count,
                  status: 'pending',
                  updated_at: new Date().toISOString()
                }
              : {
                  status: action === 'verify'
                    ? 'verified'
                    : 'rejected'
                }
          )
          .eq('id', b.id)
          .select('id')
          .single();

      } else {

        return json({ error: 'Invalid action' }, 400);

      }
    }

    if (result.error) throw result.error;

    return json({ success: true });

  } catch (e) {

    console.error(e.message);

    return json({
      error: 'Request failed'
    }, 500);

  }
}
