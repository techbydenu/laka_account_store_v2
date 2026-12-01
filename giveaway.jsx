
'use client';

import {
  useEffect,
  useState,
  useRef,
  useLayoutEffect
} from 'react';

const prizes = [
  'Weekly Membership × 1',
  'Weekly Lite × 2',
  'Weekly Lite × 1'
];

const medals = ['🥇', '🥈', '🥉'];

export default function Giveaway() {

  const [data, D] = useState(null);
  const [name, N] = useState('');
  const [count, C] = useState('');
  const [msg, M] = useState('');
  const [proof, P] = useState('');
  const [busy, B] = useState(false);
  const [now, T] = useState(Date.now());
  const [celebration, S] = useState(0);
  const [loadError, setLoadError] = useState('');

  const [editCode, setEditCode] = useState('');
  const [editing, setEditing] = useState(false);
  const [myEntry, setMyEntry] = useState(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editMessage, setEditMessage] = useState('');
  const [savedCode, setSavedCode] = useState('');
  useEffect(() => {
    try {
      const code = localStorage.getItem('laka_giveaway_edit_code') || '';
      setEditCode(code); setSavedCode(code);
    } catch {}
  }, []);
  function saveCode(code) {
    setEditCode(code); setSavedCode(code);
    try { localStorage.setItem('laka_giveaway_edit_code', code); } catch {}
  }
  async function manageEntry(action) {
    if (editBusy) return;
    const code = editCode.trim().toUpperCase();
    setEditBusy(true); setEditMessage('');
    if (action === 'load_my_entry') setMyEntry(null);
    try {
      const response = await fetch('/api/giveaway', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({action, edit_code:code,
          ...(action === 'update_my_entry' ? {name:myEntry.name,member_count:Number(myEntry.member_count)} : {})})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Request failed');
      saveCode(code); setMyEntry(result.entry);
      if (result.whatsapp) P(result.whatsapp);
      setEditMessage(action === 'update_my_entry' ? 'Entry updated. Send new screenshot for verification.' : 'Entry loaded.');
      await load();
    } catch (e) { setEditMessage(e.message); }
    finally { setEditBusy(false); }
  }
  const offset = useRef(0);
  const rows = useRef(new Map());
  const previous = useRef(new Map());
  const leader = useRef(null);
  const loading = useRef(false);

  async function load() {

    if (loading.current) return;

    loading.current = true;

    try {

      const r = await fetch('/api/giveaway', {
        cache: 'no-store'
      });

      const j = await r.json();

      if (!r.ok) {
        throw new Error(j.error);
      }

      offset.current = j.serverTime - Date.now();

      T(Date.now() + offset.current);
      D(j);
      setLoadError('');

    } catch {

      setLoadError('Unable to refresh leaderboard.');

    } finally {

      loading.current = false;

    }
  }

  useEffect(() => {

    load();

    const poll = setInterval(load, 5000);

    const clock = setInterval(() => {
      T(Date.now() + offset.current);
    }, 1000);

    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };

  }, []);

  useLayoutEffect(() => {

    const next = new Map();

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    for (const [id, el] of rows.current) {

      const y = el.getBoundingClientRect().top;

      next.set(id, y);

      const old = previous.current.get(id);

      if (
        old !== undefined &&
        old !== y &&
        !reducedMotion
      ) {

        el.animate(
          [
            {
              transform: `translateY(${old - y}px)`
            },
            {
              transform: 'translateY(0)'
            }
          ],
          {
            duration: 700,
            easing: 'cubic-bezier(.2,.8,.2,1)'
          }
        );

      }
    }

    previous.current = next;

    const currentLeader = data?.entries?.[0]?.id;

    if (
      currentLeader &&
      currentLeader !== leader.current
    ) {

      leader.current = currentLeader;

      S(old => old + 1);

    }

    if (!currentLeader) {
      leader.current = null;
    }

  }, [data]);

  async function submit(e) {

    e.preventDefault();

    if (busy || proof || savedCode) return;

    if (
      name.trim().length < 2 ||
      !Number.isInteger(Number(count)) ||
      Number(count) < 1 ||
      Number(count) > 100000
    ) {

      M('Enter a valid name and member count.');

      return;
    }

    B(true);
    M('');

    try {

      const r = await fetch('/api/giveaway', {

        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({
          action: 'submit',
          name: name.trim(),
          member_count: Number(count)
        })

      });

      const j = await r.json();

      if (!r.ok) {
        throw new Error(j.error);
      }

      P(j.whatsapp);
      if (j.edit_code) { saveCode(j.edit_code); setMyEntry(j.entry); }

      M(
        'Entry saved successfully! Send your screenshot via WhatsApp.'
      );

      await load();

    } catch (e) {

      M(e.message || 'Submission failed.');

    } finally {

      B(false);

    }
  }

  if (!data) {
    return loadError
      ? <p role="status">{loadError}</p>
      : null;
  }

  if (
    data.phase === 'hidden' ||
    now >= data.displayUntil
  ) {
    return null;
  }

  const active =
    data.phase === 'active' &&
    now < data.endsAt;

  const winners = data.phase === 'winners';

  const entries = data.entries || [];

  const first = entries[0];

  const seconds = Math.max(
    0,
    Math.ceil((data.endsAt - now) / 1000)
  );

  const countdown = [

    Math.floor(seconds / 3600),

    Math.floor(seconds / 60) % 60,

    seconds % 60

  ].map(x =>
    String(x).padStart(2, '0')
  ).join(':');

  return (

    <section className="laka-giveaway">

      <style>{`

        .laka-giveaway {
          position: relative;
          overflow: hidden;
          color: white;
          padding: clamp(16px, 4vw, 35px);
          margin: 25px 0;
          border: 1px solid #D4AF37;
          border-radius: 22px;

          background:
            radial-gradient(
              ellipse at top,
              #522029,
              #101D32 55%,
              #07101F
            );

          box-shadow: 0 0 30px #D4AF3722;
        }

        .lg-brand {
          text-align: center;
          font-size: 11px;
          letter-spacing: 4px;
          color: #FACC15;
        }

        .lg-title {
          text-align: center;
          color: #FFE4A0;
          font-size: clamp(28px, 6vw, 48px);
          font-weight: 900;
          margin: 15px 0;
          text-shadow: 0 0 20px #FACC1566;
        }

        .lg-subtitle {
          text-align: center;
          color: #CBD5E1;
        }

        .lg-timer {
          text-align: center;
          margin: 22px 0;
          padding: 18px;
          border: 1px solid #D4AF3766;
          border-radius: 15px;
          background: #00000044;
        }

        .lg-time {
          font-size: clamp(32px, 7vw, 55px);
          font-weight: 900;
          letter-spacing: 4px;
          color: #FACC15;
          font-variant-numeric: tabular-nums;
        }

        .lg-prizes {
          display: grid;
          grid-template-columns:
            repeat(auto-fit, minmax(140px, 1fr));
          gap: 12px;
          margin: 25px 0;
        }

        .lg-prize {
          text-align: center;
          background: #142439;
          border: 1px solid #FFFFFF30;
          border-radius: 14px;
          padding: 18px 10px;
        }

        .lg-prize:first-child {
          border-color: #D4AF37;
          background:
            linear-gradient(
              135deg,
              #493313,
              #142439
            );
        }

        .lg-medal {
          font-size: 32px;
          margin-bottom: 8px;
        }

        .lg-live {
          color: #4ADE80;
          font-size: 12px;
          letter-spacing: 2px;
        }

        .lg-live-dot {
          display: inline-block;
          width: 9px;
          height: 9px;
          background: #22C55E;
          border-radius: 50%;
          margin-right: 8px;
          animation: lgPulse 1.5s infinite;
        }

        @keyframes lgPulse {
          50% {
            box-shadow: 0 0 14px #22C55E;
            opacity: .5;
          }
        }

        /* REALISTIC SANTA */

        .lg-santa-area {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin: 15px 0;
          min-height: 150px;
          pointer-events: none;
        }

        .lg-santa-image {
          display: block;
          width: clamp(120px, 30vw, 250px);
          max-width: 45%;
          height: auto;
          object-fit: contain;

          filter:
            drop-shadow(0 8px 15px #00000088);

          animation:
            lgSantaEnter 1.1s
            cubic-bezier(.2,.8,.2,1) both;
        }

        @keyframes lgSantaEnter {

          0% {
            transform: translateX(-120%);
            opacity: 0;
          }

          70% {
            transform: translateX(8px);
            opacity: 1;
          }

          100% {
            transform: translateX(0);
            opacity: 1;
          }

        }

        .lg-speech {
          position: relative;
          background:
            linear-gradient(
              135deg,
              #4B2B08,
              #78350F
            );

          border: 2px solid #FACC15;
          border-radius: 18px;
          padding: 18px;
          text-align: center;
          color: #FFF3CF;
          max-width: 55%;
          overflow-wrap: anywhere;

          box-shadow: 0 0 22px #FACC1544;

          animation:
            lgSpeechPop .6s .7s both;
        }

        .lg-speech:before {
          content: '';
          position: absolute;
          left: -9px;
          top: 45%;
          width: 15px;
          height: 15px;
          background: #4B2B08;
          border-left: 2px solid #FACC15;
          border-bottom: 2px solid #FACC15;
          transform: rotate(45deg);
        }

        @keyframes lgSpeechPop {

          from {
            opacity: 0;
            transform: scale(.6);
          }

          to {
            opacity: 1;
            transform: scale(1);
          }

        }

        .lg-superb {
          color: #FACC15;
          font-size: clamp(22px, 5vw, 42px);
          font-weight: 900;
          text-shadow: 0 0 12px #FACC1555;
        }

        /* LEADERBOARD */

        .lg-row {
          display: flex;
          align-items: center;
          gap: 12px;
          position: relative;
          margin: 10px 0;
          padding: 16px;
          background: #142439;
          border: 1px solid #FFFFFF22;
          border-radius: 14px;
        }

        .lg-row.first {
          background:
            linear-gradient(
              110deg,
              #503813,
              #192B40
            );

          border: 2px solid #FACC15;

          animation:
            lgGoldGlow 2s infinite alternate;
        }

        @keyframes lgGoldGlow {

          from {
            box-shadow: 0 0 8px #FACC1533;
          }

          to {
            box-shadow: 0 0 22px #FACC1566;
          }

        }

        .lg-rank {
          font-size: 25px;
          font-weight: 900;
          min-width: 32px;
          text-align: center;
        }

        .lg-avatar {
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #314660;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 900;
          color: #FFE4A0;
        }

        .lg-player {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .lg-player strong {
          font-size: 16px;
        }

        .lg-count {
          color: #FACC15;
          font-size: 18px;
          font-weight: 900;
          text-align: right;
          flex-shrink: 0;
        }

        .lg-count small {
          display: block;
          font-size: 10px;
          color: #CBD5E1;
        }

        .lg-verified {
          color: #4ADE80;
          font-size: 11px;
        }

        .lg-pending {
          color: #FBBF24;
          font-size: 11px;
        }

        /* SUBMISSION FORM */

        .lg-form {
          margin-top: 28px;
          padding: 18px;
          border: 1px solid #FFFFFF22;
          border-radius: 16px;
          background: #00000033;
        }

        .lg-form input {
          display: block;
          width: 100%;
          box-sizing: border-box;
          margin: 8px 0 18px;
          padding: 13px;
          background: #0B1828;
          color: white;
          border: 1px solid #52627A;
          border-radius: 9px;
          font-size: 16px;
        }

        .lg-submit,
        .lg-wa,
        .lg-join {
          display: block;
          width: 100%;
          box-sizing: border-box;
          text-align: center;
          padding: 14px;
          border: 0;
          border-radius: 10px;
          margin: 12px 0;
          font-weight: 800;
          text-decoration: none;
          cursor: pointer;
        }

        .lg-submit {
          background:
            linear-gradient(
              90deg,
              #D4AF37,
              #FFE29A
            );
          color: #241708;
        }

        .lg-submit:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .lg-wa,
        .lg-join {
          background: #15803D;
          color: white;
        }

        .lg-notice {
          color: #CBD5E1;
          font-size: 12px;
          line-height: 1.6;
        }

        .lg-winner-title {
          text-align: center;
          color: #FACC15;
          font-size: clamp(22px,5vw,36px);
          font-weight: 900;
        }

        @media (max-width: 500px) {

          .lg-row {
            gap: 8px;
            padding: 12px 8px;
          }

          .lg-avatar {
            width: 30px;
            height: 30px;
          }

          .lg-count {
            font-size: 15px;
          }

          .lg-speech {
            padding: 12px;
          }

          .lg-rank {
            font-size: 20px;
            min-width: 25px;
          }

        }

        @media (prefers-reduced-motion: reduce) {

          .laka-giveaway * {
            animation: none !important;
            transition: none !important;
          }

        }

      `}</style>

      <div className="lg-brand">
        LAKA ACCOUNT STORE
      </div>

      <h2 className="lg-title">
        CHRISTMAS GIVEAWAY
      </h2>

      <p className="lg-subtitle">
        Invite More Friends. Win More Rewards!
      </p>

      {active && (

        <div className="lg-timer">

          <small>GIVEAWAY ENDS IN</small>

          <div className="lg-time">
            {countdown}
          </div>

          <small>
            December 02 · 08:28 PM · Sri Lanka
          </small>

        </div>

      )}

      <div className="lg-prizes">

        {prizes.map((prize, i) => (

          <div className="lg-prize" key={prize}>

            <div className="lg-medal">
              {medals[i]}
            </div>

            <strong>
              {['1ST', '2ND', '3RD'][i]} PLACE
            </strong>

            <p>{prize}</p>

          </div>

        ))}

      </div>

      {active && (

        <div className="lg-live">

          <span className="lg-live-dot" />

          LIVE LEADERBOARD

        </div>

      )}

      {winners && (

        <h3 className="lg-winner-title">
          CHRISTMAS GIVEAWAY WINNERS
        </h3>

      )}

      {loadError && (
        <p role="status">{loadError}</p>
      )}

      {!active && !winners && (

        <div className="lg-timer">

          <h3>GIVEAWAY ENDED</h3>

          <p>
            Admins are verifying the final results.
          </p>

        </div>

      )}

      {(active || winners) && (

        <>

          {/* REALISTIC SANTA ANIMATION */}

          <div

            className="lg-santa-area"

            key={`${first?.id || 'welcome'}-${celebration}-${winners}`}

          >

            <img

              className="lg-santa-image"

              src="/santa.webp.png"

              alt="Santa pointing at the giveaway leaderboard"

            />

            <div className="lg-speech">

              <div className="lg-superb">

                {first ? 'SUPERB!' : 'HO HO HO!'}

              </div>

              {first ? (

                <>

                  <strong>{first.name}</strong>

                  <p>

                    {winners
                      ? 'Congratulations, Champion!'
                      : 'You are our No. 1!'}

                  </p>

                  <small>
                    {first.member_count} Members
                  </small>

                </>

              ) : (

                <p>
                  Be the first to join our giveaway!
                </p>

              )}

            </div>

          </div>

          {/* LIVE RANKING CARDS */}

          {entries.length === 0 && (

            <p className="lg-subtitle">
              No entries yet. Be the first!
            </p>

          )}

          <div>

            {entries.map((p, i) => (

              <div

                className={
                  'lg-row' +
                  (i === 0 ? ' first' : '')
                }

                key={p.id}

                ref={el => {

                  if (el) {
                    rows.current.set(p.id, el);
                  } else {
                    rows.current.delete(p.id);
                  }

                }}

              >

                <div className="lg-rank">

                  {medals[i] || '#' + (i + 1)}

                </div>

                <div className="lg-avatar">

                  {p.name.charAt(0).toUpperCase()}

                </div>

                <div className="lg-player">

                  <strong>{p.name}</strong>

                  <br />

                  <small className={
                    p.status === 'verified'
                      ? 'lg-verified'
                      : 'lg-pending'
                  }>

                    {p.status === 'verified'
                      ? '✓ Verified'
                      : 'Pending verification'}

                  </small>

                  {winners && prizes[i] && (

                    <p style={{
                      color: '#FFE4A0',
                      fontSize: '12px'
                    }}>

                      {prizes[i]}

                    </p>

                  )}

                </div>

                <div className="lg-count">

                  {p.member_count.toLocaleString()}

                  <small>MEMBERS</small>

                </div>

              </div>

            ))}

          </div>

        </>

      )}

      {active && (

        <div className="lg-form">

          <h3 style={{color:'#FFE4A0'}}>
            JOIN THE GIVEAWAY
          </h3>

          <a

            className="lg-join"

            href="https://chat.whatsapp.com/L1qx9jklMrJG06YbiCgaGj?s=cl&p=i&iam=2"

            target="_blank"

            rel="noopener noreferrer"

          >

            Join WhatsApp Group

          </a>

          <form onSubmit={submit}>

            <label>

              Your Name

              <input

                required

                minLength={2}

                maxLength={40}

                placeholder="Enter your display name"

                value={name}

                onChange={e => N(e.target.value)}

              />

            </label>

            <label>

              Members Added

              <input

                required

                type="number"

                min="1"

                max="100000"

                step="1"

                placeholder="Enter member count"

                value={count}

                onChange={e => C(e.target.value)}

              />

            </label>

            <p className="lg-notice">

              Invite consenting players only.
              Fake and duplicate entries will be
              rejected. Your display name and
              member count appear publicly.

            </p>

            <button

              className="lg-submit"

              type="submit"

              disabled={busy || !!proof || !!savedCode}

            >

              {busy
                ? 'Submitting...'
                : proof
                  ? 'Entry Submitted'
                  : 'SUBMIT ENTRY'}

            </button>

          </form>

          {msg && (

            <p role="status">
              {msg}
            </p>

          )}

          {proof && (

            <>

              <a

                className="lg-wa"

                href={proof}

                target="_blank"

                rel="noopener noreferrer"

              >

                SEND SCREENSHOT VIA WHATSAPP

              </a>

              <p className="lg-notice">

                Attach your screenshot manually
                in WhatsApp and send it to the
                admin for verification.

              </p>

            </>

          )}

        </div>

      )}

      {winners && (

        <p className="lg-subtitle">

          Congratulations to all our winners.
          Thank you for participating!

        </p>

      )}

    {active && (
        <div className="lg-form">
          <h3 style={{color:'#FFE4A0'}}>MANAGE YOUR ENTRY</h3>
          {savedCode && <>
            <label>Private edit code
              <input readOnly type="password" value={savedCode}/>
            </label>
            <p className="lg-notice">Keep this code private. Save it to edit from another device.</p>
            <button type="button" className="lg-submit" onClick={async()=>{try{await navigator.clipboard.writeText(savedCode);setEditMessage('Private code copied.');}catch{setEditMessage('Copy the code from the editor manually.');}}}>COPY PRIVATE CODE</button>
          </>}
          <button type="button" className="lg-submit" disabled={editBusy} onClick={()=>setEditing(v=>!v)}>{editing?'CLOSE EDITOR':'EDIT MY ENTRY'}</button>
          {editing && <>
            <label>Private edit code
              <input value={editCode} disabled={editBusy} autoComplete="off" spellCheck={false} onChange={e=>{setEditCode(e.target.value);setMyEntry(null);}}/>
            </label>
            <button type="button" className="lg-submit" disabled={editBusy||!editCode.trim()} onClick={()=>manageEntry('load_my_entry')}>FIND MY ENTRY</button>
            {myEntry && <form onSubmit={e=>{e.preventDefault();manageEntry('update_my_entry');}}>
              <label>Your display name<input required minLength={2} maxLength={40} disabled={editBusy} value={myEntry.name} onChange={e=>setMyEntry(v=>({...v,name:e.target.value}))}/></label>
              <label>Total members added<input required type="number" min="1" max="100000" step="1" disabled={editBusy} value={myEntry.member_count} onChange={e=>setMyEntry(v=>({...v,member_count:e.target.value}))}/></label>
              <p className="lg-notice">Enter your total count. Updates require verification again.</p>
              <button className="lg-submit" disabled={editBusy} type="submit">{editBusy?'PLEASE WAIT...':'UPDATE MY ENTRY'}</button>
            </form>}
          </>}
          {editMessage && <p role="status">{editMessage}</p>}
          {proof && <a className="lg-wa" href={proof} target="_blank" rel="noopener noreferrer">SEND SCREENSHOT VIA WHATSAPP</a>}
        </div>
      )}
      </section>

  );

}
