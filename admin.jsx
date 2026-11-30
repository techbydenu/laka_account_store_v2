
'use client';

import { useEffect, useState } from 'react';

import GiveawayAdmin from './giveaway-admin';

const blank = {
  title: '',
  price: 0,
  level: 0,
  evo: 0,
  rank: '',
  description: '',
  status: 'Available',
  images: []
};

const MAX_PHOTOS = 50;

const panel = {
  background: '#0B1729',
  border: '1px solid #243B55',
  borderRadius: '16px',
  padding: '20px',
  margin: '18px 0',
  color: '#FFFFFF'
};

const metric = {
  background: '#13243A',
  border: '1px solid #29415C',
  borderRadius: '12px',
  padding: '15px'
};

function formatSize(bytes) {
  if (bytes >= 1000000000) {
    return (bytes / 1000000000).toFixed(2) + ' GB';
  }

  if (bytes >= 1000000) {
    return (bytes / 1000000).toFixed(2) + ' MB';
  }

  if (bytes >= 1000) {
    return (bytes / 1000).toFixed(2) + ' KB';
  }

  return bytes + ' B';
}

async function readResponse(r) {
  const j = await r.json().catch(() => ({}));

  if (!r.ok) {
    throw new Error(j.error || `Request failed (${r.status})`);
  }

  return j;
}

// STORAGE MONITOR

function StorageMonitor({ version }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function refresh() {
    setLoading(true);
    setError('');

    try {
      const r = await fetch(
        '/api/admin?action=storage',
        { cache: 'no-store' }
      );

      const j = await readResponse(r);

      if (!Number.isFinite(j.usedBytes)) {
        throw new Error('Storage API unavailable');
      }

      setStats(j);

    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, [version]);

  const used = stats?.usedBytes || 0;

  const percent = stats
    ? used / stats.freeTierBytes * 100
    : 0;

  const blocked = stats
    ? used >= stats.safetyLimitBytes
    : false;

  const warning = used >= 7000000000;

  const color = blocked
    ? '#EF4444'
    : warning
      ? '#F59E0B'
      : '#22D3EE';

  return (
    <section style={{
      ...panel,
      background:
        'linear-gradient(135deg,#091426,#10243D)',
      border: '1px solid #164E63'
    }}>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>

        <div>
          <small style={{
            color: '#22D3EE',
            letterSpacing: '2px'
          }}>
            CLOUDFLARE R2 STORAGE
          </small>

          <h2 style={{ margin: '8px 0' }}>
            Cloud Storage Monitor
          </h2>

          <small style={{ color: '#94A3B8' }}>
            LAKA ACCOUNT STORE
          </small>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refresh}
          style={{
            background: '#123049',
            color: '#67E8F9',
            border: '1px solid #22D3EE',
            borderRadius: '8px',
            padding: '10px 16px'
          }}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>

      </div>

      {error && (
        <p role="alert" style={{ color: '#F87171' }}>
          {error}
          {stats && ' — showing last successful reading.'}
        </p>
      )}

      {!stats && (
        <p>
          {loading
            ? 'Loading storage usage...'
            : 'Storage usage unavailable'}
        </p>
      )}

      {stats && (
        <>

          <p style={{
            color: '#94A3B8',
            marginBottom: '5px'
          }}>
            Current Storage Used
          </p>

          <div style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '8px'
          }}>

            <strong style={{
              fontSize: '34px',
              color
            }}>
              {formatSize(used)}
            </strong>

            <span style={{ color: '#94A3B8' }}>
              / 10 GB
            </span>

          </div>

          <div
            role="progressbar"
            aria-label="Storage usage"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, percent)}
            style={{
              height: '14px',
              background: '#243449',
              borderRadius: '20px',
              overflow: 'hidden',
              marginTop: '14px'
            }}
          >

            <div style={{
              height: '100%',
              width: Math.min(100, percent) + '%',
              background: color,
              borderRadius: '20px',
              transition: 'width 0.4s ease'
            }}/>

          </div>

          <p style={{
            color: '#94A3B8',
            fontSize: '13px'
          }}>
            {percent.toFixed(2)}% of 10 GB reference capacity
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit,minmax(130px,1fr))',
            gap: '12px'
          }}>

            <div style={metric}>
              <small>Used Storage</small>
              <h2 style={{ color }}>
                {formatSize(used)}
              </h2>
            </div>

            <div style={metric}>
              <small>Remaining to 10 GB</small>
              <h2 style={{ color: '#4ADE80' }}>
                {formatSize(stats.remainingBytes)}
              </h2>
            </div>

            <div style={metric}>
              <small>Total Stored Files</small>
              <h2>
                {stats.totalObjects.toLocaleString()}
              </h2>
            </div>

            <div style={metric}>
              <small>Upload Safety Limit</small>
              <h2>8 GB</h2>
            </div>

            <div style={metric}>
              <small>Upload Capacity Left</small>
              <h2 style={{ color: '#4ADE80' }}>
                {formatSize(stats.uploadRemainingBytes)}
              </h2>
            </div>

            <div style={metric}>
              <small>Storage Status</small>
              <h3 style={{ color }}>
                {blocked
                  ? 'Limit Reached'
                  : warning
                    ? 'Warning'
                    : 'Normal'}
              </h3>
            </div>

          </div>

          {warning && (
            <p style={{
              background: blocked
                ? '#451A1A'
                : '#3B2510',
              color: blocked
                ? '#FCA5A5'
                : '#FCD34D',
              padding: '14px',
              borderRadius: '10px'
            }}>
              {blocked
                ? '8 GB safety limit reached. New uploads are blocked.'
                : 'Warning: Storage usage has reached 7 GB.'}
            </p>
          )}

          <p style={{
            color: '#94A3B8',
            fontSize: '12px'
          }}>
            Last updated: {
              new Date(stats.updatedAt).toLocaleString()
            }
          </p>

          <small style={{ color: '#94A3B8' }}>
            Current R2 bucket usage only.
            Monthly billing, API operations and Supabase
            storage are not included.
          </small>

        </>
      )}

    </section>
  );
}

// MAIN ADMIN DASHBOARD

export default function Admin() {
  const [items, S] = useState([]);
  const [code, C] = useState('');
  const [logged, L] = useState(false);
  const [a, A] = useState(blank);
  const [msg, M] = useState('');
  const [busy, B] = useState(false);
  const [checking, setChecking] = useState(true);
  const [version, setVersion] = useState(0);
  const [progress, setProgress] = useState(null);
  const [search, setSearch] = useState('');

  async function load() {
    const r = await fetch('/api/admin', {
      cache: 'no-store'
    });

    if (r.status === 401) {
      L(false);
      S([]);
      return;
    }

    const j = await readResponse(r);

    S(j.data || []);
    L(true);
  }

  useEffect(() => {
    load()
      .catch(e => M(e.message))
      .finally(() => setChecking(false));
  }, []);

  async function post(body) {
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    return readResponse(r);
  }

  async function run(fn) {
    B(true);
    M('');

    try {
      await fn();
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
      setProgress(null);
    }
  }

  function makeDisplayPhoto(index) {
    A(old => {
      const images = [...old.images];
      const selected = images.splice(index, 1)[0];
      images.unshift(selected);

      return { ...old, images };
    });
  }

  function uploadPhotos(files) {
    if (!files.length) return;

    if (a.images.length + files.length > MAX_PHOTOS) {
      M('Maximum 50 photos per listing');
      return;
    }

    if (files.some(f => f.size > 4 * 1024 * 1024)) {
      M('Each photo must be smaller than 4 MB');
      return;
    }

    run(async () => {
      let uploaded = 0;

      try {
        for (let i = 0; i < files.length; i++) {
          setProgress({
            current: i,
            total: files.length
          });

          M(`Uploading ${i + 1} of ${files.length}...`);

          const form = new FormData();
          form.append('image', files[i]);

          const r = await fetch('/api/admin', {
            method: 'POST',
            body: form
          });

          const j = await readResponse(r);

          A(old => ({
            ...old,
            images: [...old.images, j.url]
          }));

          uploaded++;

          setProgress({
            current: uploaded,
            total: files.length
          });
        }

        M(`${uploaded} photos uploaded successfully`);

      } finally {
        if (uploaded > 0) {
          setVersion(v => v + 1);
        }
      }
    });
  }

  const filtered = items.filter(x =>
    `${x.title} ${x.rank} ${x.status} ${x.level}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main>

      <h1>Admin Dashboard</h1>

      <p role="status" style={{
        color: '#67E8F9',
        overflowWrap: 'anywhere'
      }}>
        {msg}
      </p>

      {checking ? (

        <p>Checking admin session...</p>

      ) : !logged ? (

        <form onSubmit={e => {
          e.preventDefault();

          run(async () => {
            await post({
              action: 'login',
              code
            });

            C('');
            await load();
          });
        }}>

          <h2>Secure Admin Login</h2>

          <label>
            Access Code

            <input
              type="password"
              required
              disabled={busy}
              value={code}
              onChange={e => C(e.target.value)}
            />
          </label>

          <button disabled={busy}>
            {busy ? 'Logging in...' : 'Login'}
          </button>

        </form>

      ) : (

        <>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px'
          }}>

            <p style={{ color: '#4ADE80' }}>
              Admin session active
            </p>

            <button
              disabled={busy}
              onClick={() => run(async () => {
                await post({ action: 'logout' });
                L(false);
                S([]);
                A(blank);
              })}
            >
              Logout
            </button>

          </div>

          {/* STORAGE DASHBOARD */}

          <StorageMonitor version={version} />

          <GiveawayAdmin />

          {/* ACCOUNT STATISTICS */}

          <div className="grid">

            <div className="card">
              Total Accounts
              <h2>{items.length}</h2>
            </div>

            {[
              'Available',
              'Reserved',
              'Sold Out'
            ].map(s => (

              <div className="card" key={s}>

                {s}

                <h2>
                  {items.filter(
                    x => x.status === s
                  ).length}
                </h2>

              </div>

            ))}

          </div>

          <div style={panel}>

            <small>Sold Listing Value</small>

            <h2 style={{ color: '#4ADE80' }}>
              Rs. {
                items
                  .filter(x => x.status === 'Sold Out')
                  .reduce(
                    (n, x) => n + Number(x.price),
                    0
                  )
                  .toLocaleString()
              }
            </h2>

            <small>
              Listing value only. Not verified revenue.
            </small>

          </div>

          {/* ADD OR EDIT LISTING */}

          <form
            id="listing-editor"
            onSubmit={e => {
              e.preventDefault();

              run(async () => {
                await post({
                  action: 'save',
                  account: a
                });

                A(blank);
                await load();
                M('Listing saved successfully');
              });
            }}
          >

            <h2>
              {a.id ? 'Edit Listing' : 'Add New Listing'}
            </h2>

            {[
              'title',
              'price',
              'level',
              'evo',
              'rank'
            ].map(k => (

              <label key={k}>

                {k.charAt(0).toUpperCase() + k.slice(1)}

                <input
                  disabled={busy}
                  required={k !== 'rank'}
                  type={
                    ['price', 'level', 'evo'].includes(k)
                      ? 'number'
                      : 'text'
                  }
                  step={k === 'price' ? '0.01' : '1'}
                  min="0"
                  value={a[k] ?? ''}
                  onChange={e =>
                    A(old => ({
                      ...old,
                      [k]: e.target.value
                    }))
                  }
                />

              </label>

            ))}

            <label>
              Description

              <textarea
                disabled={busy}
                value={a.description || ''}
                onChange={e =>
                  A(old => ({
                    ...old,
                    description: e.target.value
                  }))
                }
              />

            </label>

            <label>
              Status

              <select
                disabled={busy}
                value={a.status}
                onChange={e =>
                  A(old => ({
                    ...old,
                    status: e.target.value
                  }))
                }
              >

                {[
                  'Available',
                  'Reserved',
                  'Sold Out'
                ].map(s => (
                  <option key={s}>{s}</option>
                ))}

              </select>

            </label>

            {/* PHOTO UPLOAD */}

            <section style={panel}>

              <h2>Account Photos</h2>

              <p style={{ color: '#94A3B8' }}>
                Automatic WebP compression.
                Cloudflare R2 storage.
              </p>

              <label>

                Upload Screenshots

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={
                    busy || a.images.length >= MAX_PHOTOS
                  }
                  onChange={e => {
                    const files = Array.from(
                      e.target.files || []
                    );

                    e.target.value = '';

                    uploadPhotos(files);
                  }}
                />

              </label>

              <p style={{ color: '#67E8F9' }}>
                {a.images.length} / {MAX_PHOTOS} Photos
              </p>

              {progress && (

                <div style={{ margin: '15px 0' }}>

                  <p>
                    Uploaded {progress.current} of {
                      progress.total
                    }
                  </p>

                  <div style={{
                    background: '#243449',
                    height: '12px',
                    borderRadius: '10px',
                    overflow: 'hidden'
                  }}>

                    <div style={{
                      height: '100%',
                      width: (
                        progress.current /
                        progress.total * 100
                      ) + '%',
                      background: '#22D3EE'
                    }}/>

                  </div>

                </div>

              )}

              {/* PHOTO THUMBNAILS */}

              <div style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fill,minmax(135px,1fr))',
                gap: '12px'
              }}>

                {a.images.map((url, i) => (

                  <div key={i} style={{
                    background: '#101E30',
                    border: i === 0
                      ? '2px solid #22D3EE'
                      : '1px solid #334155',
                    borderRadius: '10px',
                    padding: '7px',
                    overflow: 'hidden'
                  }}>

                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                    >

                      <img
                        src={url}
                        alt={`Photo ${i + 1}`}
                        loading="lazy"
                        style={{
                          width: '100%',
                          height: '90px',
                          objectFit: 'cover',
                          borderRadius: '6px'
                        }}
                      />

                    </a>

                    <p style={{
                      fontSize: '12px',
                      color: i === 0
                        ? '#22D3EE'
                        : '#94A3B8'
                    }}>
                      {i === 0
                        ? 'DISPLAY PHOTO'
                        : `Photo ${i + 1}`}
                    </p>

                    {i !== 0 && (

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => makeDisplayPhoto(i)}
                        style={{
                          width: '100%',
                          fontSize: '11px',
                          marginBottom: '6px'
                        }}
                      >
                        Set as Display
                      </button>

                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        A(old => ({
                          ...old,
                          images: old.images.filter(
                            (_, j) => j !== i
                          )
                        }))
                      }
                      style={{
                        width: '100%',
                        background: '#451A1A',
                        color: '#FCA5A5',
                        fontSize: '12px'
                      }}
                    >
                      Remove
                    </button>

                  </div>

                ))}

              </div>

            </section>

            <button
              type="submit"
              disabled={busy}
            >
              {busy ? 'Please wait...' : 'Save Listing'}
            </button>

            {' '}

            <button
              type="button"
              disabled={busy}
              onClick={() => A(blank)}
            >
              Clear
            </button>

          </form>

          {/* EXISTING ACCOUNTS */}

          <section style={{ marginTop: '30px' }}>

            <h2>Manage Accounts</h2>

            <input
              placeholder="Search accounts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ marginBottom: '15px' }}
            />

            <p>
              Showing {filtered.length} of {items.length} accounts
            </p>

            <div className="grid">

              {filtered.map(x => (

                <article className="card" key={x.id}>

                  {x.images?.length > 0 && (

                    <img
                      src={x.images[0]}
                      alt={x.title}
                      loading="lazy"
                      style={{
                        width: '100%',
                        aspectRatio: '16 / 9',
                        objectFit: 'cover',
                        borderRadius: '10px'
                      }}
                    />

                  )}

                  <h2>{x.title}</h2>

                  <p style={{
                    color: x.status === 'Available'
                      ? '#4ADE80'
                      : x.status === 'Reserved'
                        ? '#FBBF24'
                        : '#F87171'
                  }}>
                    {x.status}
                  </p>

                  <h3>
                    Rs. {Number(x.price).toLocaleString()}
                  </h3>

                  <p>
                    Level {x.level} · {x.rank}
                  </p>

                  <p>
                    {x.images?.length || 0} Photos
                  </p>

                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>

                    <button
                      disabled={busy}
                      onClick={() => {
                        A({
                          ...x,
                          images: x.images || []
                        });

                        document
                          .getElementById('listing-editor')
                          ?.scrollIntoView({
                            behavior: 'smooth'
                          });
                      }}
                    >
                      Edit
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => run(async () => {
                        await post({
                          action: 'save',
                          account: {
                            ...x,
                            status: 'Sold Out'
                          }
                        });

                        await load();
                        M('Marked as sold out');
                      })}
                    >
                      Sold Out
                    </button>

                    <button
                      disabled={busy}
                      style={{
                        background: '#451A1A',
                        color: '#FCA5A5'
                      }}
                      onClick={() => {
                        if (!confirm(
                          'Delete this listing?'
                        )) return;

                        run(async () => {
                          await post({
                            action: 'delete',
                            id: x.id
                          });

                          if (a.id === x.id) {
                            A(blank);
                          }

                          await load();
                          M('Listing deleted');
                        });
                      }}
                    >
                      Delete
                    </button>

                  </div>

                </article>

              ))}

            </div>

          </section>

        </>

      )}

    </main>
  );
}
