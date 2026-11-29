
import { createClient } from '@supabase/supabase-js';
import {
  createHmac,
  timingSafeEqual,
  randomBytes
} from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command
} from '@aws-sdk/client-s3';
import sharp from 'sharp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const cookie = 'laka_admin';
const FREE_STORAGE = 10_000_000_000;
const MAX_STORAGE = 8_000_000_000;
const MAX_PHOTOS = 50;

const json = (v, status = 200) =>
  NextResponse.json(v, {
    status,
    headers: { 'Cache-Control': 'no-store' }
  });

const eq = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));

  return x.length === y.length &&
    timingSafeEqual(x, y);
};

const sign = x =>
  createHmac('sha256', process.env.ADMIN_SESSION_SECRET)
    .update(x)
    .digest('hex');

function configured() {
  return (
    process.env.ADMIN_ACCESS_CODE?.length >= 16 &&
    process.env.ADMIN_SESSION_SECRET?.length >= 32 &&
    process.env.SUPABASE_SECRET_KEY &&
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
}

function authorized(r) {
  if (!configured()) return false;

  const [t, n, s] =
    (r.cookies.get(cookie)?.value || '').split('.');

  return !!s &&
    Number(t) > Date.now() &&
    eq(s, sign(t + '.' + n));
}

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

function sameOrigin(r) {
  const origin = r.headers.get('origin');

  return origin === new URL(r.url).origin ||
    origin === 'https://' + r.headers.get('host');
}

function r2Configured() {
  return [
    'R2_ENDPOINT',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_BUCKET_NAME',
    'R2_PUBLIC_URL'
  ].every(k => Boolean(process.env[k]));
}

function r2Client() {
  return new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
    }
  });
}

function publicBase() {
  return (process.env.R2_PUBLIC_URL || '')
    .replace(/\/+$/, '');
}

// STORAGE USAGE MONITOR

async function storageStats(client) {
  let total = 0;
  let count = 0;
  let token;

  do {
    const result = await client.send(
      new ListObjectsV2Command({
        Bucket: process.env.R2_BUCKET_NAME,
        ContinuationToken: token
      })
    );

    for (const object of result.Contents || []) {
      total += object.Size || 0;
      count++;
    }

    token = result.IsTruncated
      ? result.NextContinuationToken
      : undefined;

  } while (token);

  return {
    usedBytes: total,
    totalObjects: count,
    freeTierBytes: FREE_STORAGE,
    safetyLimitBytes: MAX_STORAGE,
    remainingBytes: Math.max(0, FREE_STORAGE - total),
    uploadRemainingBytes: Math.max(0, MAX_STORAGE - total),
    updatedAt: new Date().toISOString()
  };
}

// GET ACCOUNTS OR STORAGE STATS

export async function GET(r) {
  if (!authorized(r)) {
    return json({ error: 'Login required' }, 401);
  }

  try {
    const action = new URL(r.url)
      .searchParams.get('action');

    if (action === 'storage') {
      if (!r2Configured()) {
        return json({
          error: 'R2 configuration incomplete'
        }, 503);
      }

      const stats = await storageStats(r2Client());

      return json(stats);
    }

    const { data, error } = await db()
      .from('accounts')
      .select('*')
      .order('created_at', { ascending: false });

    return error
      ? json({ error: error.message }, 400)
      : json({ data });

  } catch (error) {
    console.error('GET error:', error.name);

    return json({
      error: 'Unable to load dashboard data'
    }, 500);
  }
}

// ADMIN ACTIONS

export async function POST(r) {
  if (!sameOrigin(r)) {
    return json({ error: 'Invalid origin' }, 403);
  }

  if (!configured()) {
    return json({
      error: 'Server configuration incomplete'
    }, 503);
  }

  try {
    const type = r.headers.get('content-type') || '';

    // IMAGE UPLOAD

    if (type.includes('multipart/form-data')) {
      if (!authorized(r)) {
        return json({ error: 'Unauthorized' }, 401);
      }

      if (!r2Configured()) {
        return json({
          error: 'R2 configuration incomplete'
        }, 503);
      }

      const form = await r.formData();
      const f = form.get('image');

      if (
        !f ||
        typeof f.arrayBuffer !== 'function' ||
        !['image/jpeg', 'image/png', 'image/webp']
          .includes(f.type) ||
        f.size === 0 ||
        f.size > 4 * 1024 * 1024
      ) {
        return json({
          error: 'JPEG/PNG/WebP only. Maximum 4 MB.'
        }, 400);
      }

      const original = Buffer.from(
        await f.arrayBuffer()
      );

      let compressed;

      // AUTOMATIC WEBP COMPRESSION

      try {
        compressed = await sharp(original, {
          limitInputPixels: 40000000
        })
          .rotate()
          .resize({
            width: 1600,
            height: 1600,
            fit: 'inside',
            withoutEnlargement: true
          })
          .webp({
            quality: 78,
            effort: 4
          })
          .toBuffer();

      } catch {
        return json({
          error: 'Invalid or unsupported image'
        }, 400);
      }

      const client = r2Client();

      // STORAGE SAFETY CHECK

      const stats = await storageStats(client);

      if (
        stats.usedBytes + compressed.length >
        MAX_STORAGE
      ) {
        return json({
          error: '8 GB storage safety limit reached'
        }, 507);
      }

      const path =
        'accounts/' +
        randomBytes(16).toString('hex') +
        '.webp';

      await client.send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: path,
          Body: compressed,
          ContentType: 'image/webp',
          CacheControl: 'public, max-age=86400'
        })
      );

      return json({
        url: publicBase() + '/' + path,
        originalSize: original.length,
        compressedSize: compressed.length
      });
    }

    const b = await r.json();

    // LOGIN

    if (b.action === 'login') {
      if (!eq(b.code, process.env.ADMIN_ACCESS_CODE)) {
        return json({ error: 'Invalid code' }, 401);
      }

      const t = Date.now() + 3600000;
      const n = randomBytes(16).toString('hex');

      const res = json({ ok: true });

      res.cookies.set(
        cookie,
        t + '.' + n + '.' + sign(t + '.' + n),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/',
          maxAge: 3600
        }
      );

      return res;
    }

    if (!authorized(r)) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // LOGOUT

    if (b.action === 'logout') {
      const res = json({ ok: true });
      res.cookies.delete(cookie);
      return res;
    }

    let result;

    // DELETE LISTING

    if (b.action === 'delete') {
      if (!b.id) {
        return json({ error: 'Missing listing ID' }, 400);
      }

      result = await db()
        .from('accounts')
        .delete()
        .eq('id', b.id);
    }

    // SAVE OR UPDATE LISTING

    else if (b.action === 'save') {
      const a = b.account;

      if (!a || typeof a.title !== 'string') {
        return json({ error: 'Invalid listing' }, 400);
      }

      const price = Number(a.price);
      const level = Number(a.level);
      const evo = Number(a.evo);

      if (
        !a.title.trim() ||
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isInteger(level) ||
        level < 0 ||
        !Number.isInteger(evo) ||
        evo < 0 ||
        !['Available', 'Reserved', 'Sold Out']
          .includes(a.status)
      ) {
        return json({
          error: 'Invalid listing details'
        }, 400);
      }

      // SUPPORT OLD SUPABASE AND NEW R2 PHOTOS

      const oldBase =
        process.env.NEXT_PUBLIC_SUPABASE_URL +
        '/storage/v1/object/public/account-images/';

      const newBase = publicBase();

      const images = Array.isArray(a.images)
        ? a.images
        : [];

      if (images.length > MAX_PHOTOS) {
        return json({
          error: 'Maximum 50 photos per listing'
        }, 400);
      }

      const validImages = images.every(x =>
        typeof x === 'string' &&
        (
          x.startsWith(oldBase) ||
          (
            newBase &&
            x.startsWith(newBase + '/accounts/')
          )
        )
      );

      if (!validImages) {
        return json({
          error: 'Invalid image URL'
        }, 400);
      }

      const row = {
        title: a.title.trim().slice(0, 150),
        price,
        level,
        evo,
        rank: String(a.rank || '').slice(0, 80),
        description: String(a.description || '')
          .slice(0, 3000),
        status: a.status,
        images
      };

      result = a.id
        ? await db()
            .from('accounts')
            .update(row)
            .eq('id', a.id)
        : await db()
            .from('accounts')
            .insert(row);
    }

    else {
      return json({ error: 'Unknown action' }, 400);
    }

    return result.error
      ? json({ error: result.error.message }, 400)
      : json({ ok: true });

  } catch (error) {
    console.error('Admin API error:', error.name);

    return json({
      error: 'Request failed. Check server configuration.'
    }, 500);
  }
}
