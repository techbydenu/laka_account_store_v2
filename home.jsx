
'use client';

import { useEffect, useState, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

// ==========================================
// CHRISTMAS SEASON
// ==========================================

function isChristmasSeason() {
  const now = new Date();

  return (
    (now.getMonth() === 10 && now.getDate() >= 25) ||
    now.getMonth() === 11
  );
}

// ==========================================
// CHRISTMAS CSS ANIMATIONS
// ==========================================

function ChristmasStyles() {
  return (
    <style>{`
      .xmas-loader {
        position: fixed;
        inset: 0;
        z-index: 999999;
        overflow: hidden;
        background: linear-gradient(
          180deg,
          #020617,
          #081c35 55%,
          #174567
        );
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        transition: opacity .6s ease;
        font-family: Georgia, serif;
      }

      .xmas-loader.xmas-exit {
        opacity: 0;
        pointer-events: none;
      }

      .xmas-moon {
        position: absolute;
        top: 8%;
        right: 12%;
        width: 100px;
        height: 100px;
        border-radius: 50%;
        background: #fff5cf;
        box-shadow:
          0 0 45px #fff5cf88,
          0 0 100px #fff5cf33;
      }

      .xmas-snow-overlay {
        position: fixed;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
        user-select: none;
        z-index: 100000;
      }

      .xmas-loader-snow {
        position: absolute;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
      }

      .xmas-flake {
        position: absolute;
        top: -30px;
        color: white;
        pointer-events: none;
        font-family: Arial, sans-serif;
        text-shadow: 0 0 6px #ffffff66;
        animation: xmasSnowfall linear infinite;
      }

      @keyframes xmasSnowfall {
        0% {
          transform:
            translate3d(0,-30px,0)
            rotate(0deg);
        }

        50% {
          transform:
            translate3d(25px,50vh,0)
            rotate(90deg);
        }

        100% {
          transform:
            translate3d(-20px,110vh,0)
            rotate(180deg);
        }
      }

      .xmas-santa {
        position: absolute;
        top: 14%;
        left: 0;
        width: 360px;
        animation: xmasFly 3.2s linear infinite;
        filter: drop-shadow(0 0 8px #facc1555);
      }

      @keyframes xmasFly {
        0% {
          transform:
            translate(-380px,45px)
            rotate(-4deg);
        }

        100% {
          transform:
            translate(110vw,-70px)
            rotate(-10deg);
        }
      }

      .xmas-deer-legs {
        transform-box: fill-box;
        transform-origin: center top;
        animation: xmasGallop .35s
          ease-in-out infinite alternate;
      }

      @keyframes xmasGallop {
        from { transform: rotate(-13deg); }
        to { transform: rotate(13deg); }
      }

      .xmas-content {
        position: relative;
        z-index: 5;
        text-align: center;
        width: 90%;
        max-width: 650px;
        padding: 20px;
      }

      .xmas-logo {
        width: 85px;
        height: 85px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid #facc15;
        box-shadow: 0 0 25px #facc1555;
        margin-bottom: 15px;
      }

      .xmas-brand {
        font-family: Arial,sans-serif;
        font-size: 12px;
        letter-spacing: 5px;
        color: #f8d68b;
      }

      .xmas-title {
        font-size: clamp(42px,8vw,85px);
        font-style: italic;
        font-weight: bold;
        color: #ffe5a3;
        line-height: 1.1;
        margin: 20px 0;
        animation: xmasGlow 2s
          ease-in-out infinite alternate;
      }

      @keyframes xmasGlow {
        from {
          text-shadow: 0 0 10px #facc1544;
        }

        to {
          text-shadow:
            0 0 25px #facc1599,
            0 0 45px #facc1544;
        }
      }

      .xmas-progress {
        width: 75%;
        max-width: 280px;
        height: 5px;
        background: #ffffff22;
        border-radius: 20px;
        margin: 30px auto 15px;
        overflow: hidden;
      }

      .xmas-progress-inner {
        width: 40%;
        height: 100%;
        background: linear-gradient(
          90deg,
          #dc2626,
          #facc15,
          #fff4bd
        );
        border-radius: 20px;
        animation: xmasLoading 1.5s
          ease-in-out infinite;
      }

      @keyframes xmasLoading {
        from {
          transform: translateX(-100%);
        }

        to {
          transform: translateX(350%);
        }
      }

      .xmas-ground {
        position: absolute;
        bottom: -45px;
        left: -5%;
        width: 110%;
        height: 130px;
        background: #e5f1ff;
        border-radius: 50% 50% 0 0;
      }

      .xmas-tree {
        position: absolute;
        bottom: 25px;
        font-size: clamp(65px,13vw,145px);
      }

      .xmas-banner {
        position: relative;
        overflow: hidden;
        text-align: center;
        padding: 22px 15px;
        margin: 15px 0 25px;
        border-radius: 14px;
        border: 1px solid #d4af3755;
        background: linear-gradient(
          110deg,
          #102b24,
          #10233c,
          #381717
        );
      }

      .xmas-banner-title {
        font-family: Georgia,serif;
        font-size: clamp(26px,5vw,42px);
        font-style: italic;
        color: #ffe1a0;
        margin: 5px 0;
      }

      @media (max-width: 600px) {
        .xmas-santa {
          width: 270px;
          top: 12%;
        }

        .xmas-moon {
          width: 65px;
          height: 65px;
        }

        .xmas-brand {
          letter-spacing: 3px;
        }

        .xmas-flake:nth-of-type(n+36) {
          display: none;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .xmas-loader *,
        .xmas-snow-overlay * {
          animation: none !important;
        }

        .xmas-snow-overlay,
        .xmas-loader-snow {
          display: none;
        }

        .xmas-santa {
          left: 5%;
        }

        .xmas-loader {
          transition: none;
        }
      }
    `}</style>
  );
}

// ==========================================
// SNOWFALL COMPONENT
// ==========================================

function ChristmasSnow({ loading = false }) {
  return (
    <div
      className={
        loading
          ? 'xmas-loader-snow'
          : 'xmas-snow-overlay'
      }
      aria-hidden="true"
    >

      {Array.from(
        { length: loading ? 75 : 65 },
        (_, i) => (

          <span
            key={i}
            className="xmas-flake"
            style={{
              left: `${(i * 37) % 100}%`,
              fontSize: `${5 + i % 10}px`,
              opacity: 0.2 + (i % 6) / 10,
              animationDuration: `${5 + i % 9}s`,
              animationDelay: `-${i % 12}s`
            }}
          >
            {i % 5 === 0 ? '❄' : '•'}
          </span>

        )
      )}

    </div>
  );
}

// ==========================================
// SANTA AND REINDEER ANIMATION
// ==========================================

function FlyingSanta() {
  return (
    <svg
      className="xmas-santa"
      viewBox="0 0 410 110"
      aria-hidden="true"
    >

      {/* REINS */}

      <path
        d="M75 55 Q180 85 395 40"
        fill="none"
        stroke="#eac47c"
        strokeWidth="1.5"
      />

      {/* SLEIGH */}

      <path
        d="M5 43 L25 43 Q30 65 78 50 L65 76 L20 76 Z"
        fill="#b91c1c"
        stroke="#e8bd60"
        strokeWidth="3"
      />

      <path
        d="M5 80 Q10 90 35 86 L75 86 Q85 86 90 76"
        fill="none"
        stroke="#facc6b"
        strokeWidth="4"
      />

      {/* GIFT BAG */}

      <ellipse
        cx="15"
        cy="40"
        rx="17"
        ry="20"
        fill="#9a632e"
      />

      <rect
        x="5"
        y="18"
        width="15"
        height="15"
        fill="#15803d"
      />

      <path
        d="M12 18 V33 M5 25 H20"
        stroke="#facc15"
        strokeWidth="2"
      />

      {/* SANTA */}

      <circle
        cx="44"
        cy="26"
        r="13"
        fill="#ffdfc1"
      />

      <path
        d="M29 23 Q30 0 54 9 L61 24Z"
        fill="#dc2626"
      />

      <path
        d="M29 23 L61 23"
        stroke="white"
        strokeWidth="6"
      />

      <circle
        cx="58"
        cy="10"
        r="5"
        fill="white"
      />

      <path
        d="M32 31 Q44 55 55 30"
        fill="white"
      />

      <path
        d="M31 42 Q48 35 59 50 L62 65 L29 65Z"
        fill="#dc2626"
      />

      <path
        d="M31 59 H60"
        stroke="#111827"
        strokeWidth="5"
      />

      {/* FOUR REINDEER */}

      {[0, 78, 156, 234].map((x, i) => (

        <g
          key={i}
          transform={`translate(${x},${-i * 6})`}
          fill="#a86c3e"
          stroke="#a86c3e"
          strokeLinecap="round"
        >

          <ellipse
            cx="118"
            cy="52"
            rx="21"
            ry="11"
          />

          <path
            d="M132 51 L143 32"
            strokeWidth="9"
          />

          <ellipse
            cx="148"
            cy="30"
            rx="11"
            ry="7"
          />

          <path
            d="M143 25 L138 11 M148 24 L151 9 M139 17 L132 13 M150 15 L158 10"
            stroke="#e4c49b"
            strokeWidth="2"
            fill="none"
          />

          <g className="xmas-deer-legs">

            <path
              d="M104 58 L90 72 M115 60 L126 76 M132 58 L147 67 M120 59 L111 76"
              strokeWidth="4"
              fill="none"
            />

          </g>

          <circle
            cx="159"
            cy="30"
            r="3.5"
            fill={i === 3 ? '#ef4444' : '#302010'}
            stroke="none"
          />

          <circle
            cx="150"
            cy="28"
            r="1.5"
            fill="#111827"
            stroke="none"
          />

        </g>

      ))}

    </svg>
  );
}

// ==========================================
// CHRISTMAS LOADING SCREEN
// ==========================================

function ChristmasLoader({ exiting }) {
  return (
    <div
      className={
        `xmas-loader ${exiting ? 'xmas-exit' : ''}`
      }
      role="status"
      aria-label="Loading LAKA account collection"
    >

      <div className="xmas-moon" />

      <ChristmasSnow loading />

      <FlyingSanta />

      <div className="xmas-ground" />

      <div
        className="xmas-tree"
        style={{ left: '2%' }}
        aria-hidden="true"
      >
        🎄
      </div>

      <div
        className="xmas-tree"
        style={{ right: '2%' }}
        aria-hidden="true"
      >
        🎄
      </div>

      <div className="xmas-content">

        <img
          className="xmas-logo"
          src="/logo.jpeg"
          alt="LAKA"
        />

        <div className="xmas-brand">
          LAKA ACCOUNT STORE
        </div>

        <div className="xmas-title">
          Merry Christmas
        </div>

        <p style={{
          fontFamily: 'Arial,sans-serif',
          fontSize: '14px',
          color: '#cbd5e1'
        }}>
          Your Account. Your Legend.
        </p>

        <div className="xmas-progress">

          <div className="xmas-progress-inner" />

        </div>

        <div style={{
          fontFamily: 'Arial,sans-serif',
          fontSize: '11px',
          letterSpacing: '3px',
          color: '#cbd5e1'
        }}>
          LOADING ACCOUNTS...
        </div>

        <p style={{
          marginTop: '25px',
          fontSize: '13px',
          color: '#f8d68b'
        }}>
          Wishing you a magical Christmas!
        </p>

      </div>

    </div>
  );
}

// ==========================================
// MAIN WEBSITE
// ==========================================

export default function Home() {

  const [items, S] = useState([]);
  const [q, Q] = useState('');
  const [filter, F] = useState('all');
  const [error, E] = useState('Loading accounts…');

  const [gallery, setGallery] = useState(null);
  const [index, setIndex] = useState(0);

  const touchStart = useRef(null);

  // CHRISTMAS STATES

  const [christmas, setChristmas] = useState(false);
  const [christmasLoading, setChristmasLoading] =
    useState(false);

  const [exiting, setExiting] = useState(false);
  const [firstLoaded, setFirstLoaded] = useState(false);

  const loaderStart = useRef(0);

  // ACTIVATE CHRISTMAS SEASON

  useEffect(() => {

    if (!isChristmasSeason()) return;

    setChristmas(true);
    setChristmasLoading(true);
    loaderStart.current = Date.now();

  }, []);

  // CHRISTMAS LOADING CONTROLLER

  useEffect(() => {

    if (!christmasLoading) return;

    let fadeTimer;
    let finished = false;

    function finish() {

      if (finished) return;

      finished = true;

      setExiting(true);

      fadeTimer = setTimeout(() => {
        setChristmasLoading(false);
      }, 600);
    }

    const elapsed =
      Date.now() - loaderStart.current;

    // Maximum loading time: 8 seconds

    const maxTimer = setTimeout(
      finish,
      Math.max(0, 7400 - elapsed)
    );

    // Minimum animation time: 3.5 seconds

    let readyTimer;

    if (firstLoaded) {

      readyTimer = setTimeout(
        finish,
        Math.max(0, 3500 - elapsed)
      );

    }

    return () => {

      clearTimeout(maxTimer);
      clearTimeout(readyTimer);
      clearTimeout(fadeTimer);

    };

  }, [firstLoaded, christmasLoading]);

  // SUPABASE ACCOUNT LOADING

  useEffect(() => {

    let cancelled = false;
    let busy = false;

    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    );

    async function load() {

      if (busy) return;

      busy = true;

      const controller = new AbortController();

      const timeout = setTimeout(() => {
        controller.abort();
      }, 10000);

      try {

        const { data, error } = await db
          .from('accounts')
          .select('*')
          .order('created_at', {
            ascending: false
          })
          .abortSignal(controller.signal);

        if (cancelled) return;

        if (error) {

          E(
            'Catalog unavailable. Please try again shortly.'
          );

        } else {

          S(data || []);
          E('');

        }

      } catch {

        if (!cancelled) {
          E('Unable to load accounts. Please try again.');
        }

      } finally {

        clearTimeout(timeout);

        busy = false;

        if (!cancelled) {
          setFirstLoaded(true);
        }

      }

    }

    load();

    // Refresh accounts every 15 seconds

    const timer = setInterval(load, 15000);

    return () => {

      cancelled = true;
      clearInterval(timer);

    };

  }, []);

  // PHOTO GALLERY

  function openGallery(account) {

    if (!account.images?.length) return;

    setGallery({
      title: account.title,
      images: account.images
    });

    setIndex(0);

  }

  function closeGallery() {

    setGallery(null);
    setIndex(0);

  }

  function nextPhoto() {

    setIndex(i =>
      Math.min(i + 1, gallery.images.length - 1)
    );

  }

  function prevPhoto() {

    setIndex(i => Math.max(i - 1, 0));

  }

  // LOCK SCROLL DURING GALLERY OR LOADING

  useEffect(() => {

    if (!gallery && !christmasLoading) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    function handleKey(e) {

      if (!gallery) return;

      if (e.key === 'Escape') {
        setGallery(null);
      }

      if (e.key === 'ArrowRight') {

        setIndex(i =>
          Math.min(i + 1, gallery.images.length - 1)
        );

      }

      if (e.key === 'ArrowLeft') {

        setIndex(i => Math.max(i - 1, 0));

      }

    }

    window.addEventListener('keydown', handleKey);

    return () => {

      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        'keydown',
        handleKey
      );

    };

  }, [gallery, christmasLoading]);

  const arrowStyle = {

    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
    background: '#00000099',
    color: '#fff',
    border: '1px solid #ffffff55',
    borderRadius: '50%',
    width: '44px',
    height: '44px',
    fontSize: '25px',
    cursor: 'pointer',
    zIndex: 2

  };

  // ==========================================
  // WEBSITE UI
  // ==========================================

  return (

    <main>

      {/* CHRISTMAS ANIMATIONS */}

      {christmas && <ChristmasStyles />}

      {christmas && christmasLoading && (

        <ChristmasLoader exiting={exiting} />

      )}

      {christmas && !christmasLoading && (

        <ChristmasSnow />

      )}

      {/* HERO SECTION */}

      <section className="hero">

        <img
          src="/logo.jpeg"
          alt="Original LAKA artwork"
        />

        <div>

          <small>
            GAMING CATALOG · SRI LANKA
          </small>

          <h1>LAKA ACCOUNT STORE</h1>

          <p>Your Account. Your Legend.</p>

          <a className="cta" href="#catalog">
            Browse accounts
          </a>

        </div>

      </section>

      {/* CHRISTMAS GREETING BANNER */}

      {christmas && (

        <section className="xmas-banner">

          <small style={{
            color: '#f8d68b',
            letterSpacing: '3px'
          }}>
            CHRISTMAS SEASON
          </small>

          <h2 className="xmas-banner-title">
            🎄 Merry Christmas 🎄
          </h2>

          <p style={{
            color: '#cbd5e1',
            margin: '8px 0',
            fontSize: '14px'
          }}>
            Wishing all our gamers a joyful
            Christmas and a wonderful holiday season.
          </p>

          <small style={{ color: '#f8d68b' }}>
            — LAKA ACCOUNT STORE —
          </small>

        </section>

      )}

      {/* ACCOUNT COLLECTION */}

      <h2 id="catalog">
        Account collection
      </h2>

      <div className="tools">

        <input
          placeholder="Search accounts, rank or level"
          value={q}
          onChange={e => Q(e.target.value)}
        />

        <select
          value={filter}
          onChange={e => F(e.target.value)}
        >

          {[
            'all',
            'Available',
            'Reserved',
            'Sold Out'
          ].map(s => (

            <option key={s}>{s}</option>

          ))}

        </select>

      </div>

      <p>
        {error || (
          !items.length ? 'No listings yet.' : ''
        )}
      </p>

      <div className="grid">

        {items

          .filter(a =>

            (filter === 'all' ||
              a.status === filter) &&

            JSON.stringify(a)
              .toLowerCase()
              .includes(q.toLowerCase())

          )

          .map(a => (

            <article
              className="card"
              key={a.id}
            >

              {/* DISPLAY PHOTO */}

              {a.images?.length > 0 && (

                <button
                  type="button"
                  onClick={() => openGallery(a)}
                  aria-label={
                    `View ${a.images.length} photos`
                  }
                  style={{

                    position: 'relative',
                    width: '100%',
                    display: 'block',
                    padding: 0,
                    border: 'none',
                    background: '#071222',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    cursor: 'pointer'

                  }}
                >

                  <img
                    src={a.images[0]}
                    alt={a.title}
                    loading="lazy"
                    style={{

                      width: '100%',
                      aspectRatio: '16 / 9',
                      objectFit: 'cover',
                      display: 'block',
                      margin: 0

                    }}
                  />

                  {a.images.length > 1 && (

                    <span style={{

                      position: 'absolute',
                      right: '10px',
                      bottom: '10px',
                      background: '#000000CC',
                      color: '#ffffff',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 700

                    }}>

                      +{a.images.length - 1} Photos

                    </span>

                  )}

                </button>

              )}

              {/* VIEW ALL PHOTOS */}

              {a.images?.length > 0 && (

                <button
                  type="button"
                  onClick={() => openGallery(a)}
                  style={{

                    width: '100%',
                    padding: '10px',
                    marginTop: '8px',
                    background: '#0B2038',
                    color: '#67E8F9',
                    border: '1px solid #164E63',
                    borderRadius: '8px',
                    cursor: 'pointer'

                  }}
                >

                  View All {a.images.length} Photos

                </button>

              )}

              <p className="status">
                {a.status}
              </p>

              <h2>{a.title}</h2>

              <p>

                Level {a.level} · {a.rank} · EVO {a.evo}

              </p>

              <p>{a.description}</p>

              <h2>

                Rs. {Number(a.price).toLocaleString()}

              </h2>

              {/* WHATSAPP INQUIRY */}

              {a.status === 'Available' && (

                <a
                  className="cta"
                  href={

                    'https://wa.me/94765451547?text=' +

                    encodeURIComponent(
                      'Inquiry: ' +
                      a.title +
                      ' / ' +
                      a.id
                    )

                  }
                >

                  WhatsApp inquiry

                </a>

              )}

            </article>

          ))}

      </div>

      <p>

        <small>

          Independent catalog. Account transfers may
          violate game terms; verify permission before
          any transaction. No online checkout.

        </small>

      </p>

      {/* ====================================== */}
      {/* FULL SCREEN PHOTO GALLERY              */}
      {/* ====================================== */}

      {gallery && (

        <div
          role="dialog"
          aria-modal="true"
          aria-label="Account photo gallery"
          style={{

            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: '#030712FA',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'

          }}
        >

          {/* GALLERY HEADER */}

          <div style={{

            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px',
            borderBottom: '1px solid #ffffff22'

          }}>

            <div>

              <strong>{gallery.title}</strong>

              <div style={{

                color: '#67E8F9',
                fontSize: '14px',
                marginTop: '5px'

              }}>

                {index + 1} / {gallery.images.length}

              </div>

            </div>

            <button
              type="button"
              onClick={closeGallery}
              aria-label="Close gallery"
              style={{

                background: '#1E293B',
                color: '#ffffff',
                border: 'none',
                borderRadius: '50%',
                width: '42px',
                height: '42px',
                fontSize: '26px',
                cursor: 'pointer'

              }}
            >

              ×

            </button>

          </div>

          {/* PHOTO SWIPE AREA */}

          <div

            onTouchStart={e => {

              touchStart.current =
                e.touches[0].clientX;

            }}

            onTouchEnd={e => {

              if (touchStart.current === null) return;

              const distance =

                touchStart.current -

                e.changedTouches[0].clientX;

              if (distance > 45) nextPhoto();

              if (distance < -45) prevPhoto();

              touchStart.current = null;

            }}

            onTouchCancel={() => {

              touchStart.current = null;

            }}

            style={{

              position: 'relative',
              flex: 1,
              minHeight: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              touchAction: 'pan-y'

            }}
          >

            <img
              key={index}
              src={gallery.images[index]}
              alt={`Photo ${index + 1}`}
              draggable={false}
              style={{

                width: '100%',
                height: '100%',
                objectFit: 'contain',
                userSelect: 'none'

              }}
            />

            {/* PREVIOUS PHOTO */}

            {index > 0 && (

              <button
                type="button"
                aria-label="Previous photo"
                onClick={prevPhoto}
                style={{

                  ...arrowStyle,
                  left: '10px'

                }}
              >

                ‹

              </button>

            )}

            {/* NEXT PHOTO */}

            {index < gallery.images.length - 1 && (

              <button
                type="button"
                aria-label="Next photo"
                onClick={nextPhoto}
                style={{

                  ...arrowStyle,
                  right: '10px'

                }}
              >

                ›

              </button>

            )}

          </div>

          {/* THUMBNAIL GALLERY */}

          <div style={{

            padding: '12px',
            background: '#0B1220'

          }}>

            <p style={{

              textAlign: 'center',
              fontSize: '12px',
              color: '#94A3B8',
              margin: '0 0 10px'

            }}>

              Swipe left or right to view photos

            </p>

            <div style={{

              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '6px'

            }}>

              {gallery.images.map((url, i) => (

                <button
                  type="button"
                  key={i}
                  onClick={() => setIndex(i)}
                  aria-label={`View photo ${i + 1}`}
                  style={{

                    flexShrink: 0,
                    width: '65px',
                    height: '48px',
                    padding: 0,
                    overflow: 'hidden',
                    borderRadius: '6px',
                    background: '#000',
                    border: index === i

                      ? '2px solid #00E5FF'

                      : '2px solid transparent',

                    cursor: 'pointer'

                  }}
                >

                  <img
                    src={url}
                    alt={`Thumbnail ${i + 1}`}
                    loading="lazy"
                    style={{

                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'

                    }}
                  />

                </button>

              ))}

            </div>

          </div>

        </div>

      )}

    </main>

  );

}
