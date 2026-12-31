'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { CLOUD_DB_URL, PAIRS, PAYMENT_COUNTRIES, emailKey, fmtPrice } from '@/lib/constants';

export default function ClientTerminalPage() {
  const [uid, setUid] = useState('');
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authMsg, setAuthMsg] = useState('');
  const [tab, setTab] = useState('home');
  const [pairs, setPairs] = useState(PAIRS);
  const [selectedPair, setSelectedPair] = useState(PAIRS[0]);
  const [tf, setTf] = useState('1m');
  const [search, setSearch] = useState('');
  const [tradeAmt, setTradeAmt] = useState('1000');
  const [tradeDur, setTradeDur] = useState({ rate: 30, sec: 60 });
  const [orders, setOrders] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [chatMsgs, setChatMsgs] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatPhoto, setChatPhoto] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [activeOrder, setActiveOrder] = useState(null);
  const [candles, setCandles] = useState([]);
  const canvasRef = useRef(null);

  // Auth inputs
  const [aName, setAName] = useState('');
  const [aEmail, setAEmail] = useState('');
  const [aPhone, setAPhone] = useState('');
  const [aPass, setAPass] = useState('');
  const [aPass2, setAPass2] = useState('');

  // Wallet deposit inputs
  const [dCountry, setDCountry] = useState('GLOBAL');
  const [dMethod, setDMethod] = useState('USDT (TRC20)');
  const [dAmount, setDAmount] = useState('');
  const [dRef, setDRef] = useState('');
  const [dProof, setDProof] = useState('');
  const [wAmount, setWAmount] = useState('');
  const [ohFilter, setOhFilter] = useState('all');

  const cloudGet = async (path) => {
    if (!CLOUD_DB_URL) return null;
    try {
      const r = await fetch(`${CLOUD_DB_URL}/${path}.json?t=${Date.now()}`, { cache: 'no-store' });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  };

  const cloudPut = async (path, body) => {
    if (!CLOUD_DB_URL) return false;
    try {
      const r = await fetch(`${CLOUD_DB_URL}/${path}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      return r.ok;
    } catch { return false; }
  };

  // Strict per-user sanitization: never expose admin-only fields in client state
  const sanitizeUser = (u) => {
    if (!u) return null;
    return {
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '—',
      balance: Number(u.balance || 0),
      frozen: Number(u.frozen || 0),
      credit: u.credit ?? 100,
      plan: u.plan || 'Starter (60s · 30%)',
      isFrozen: Boolean(u.isFrozen),
      tradingDisabled: Boolean(u.tradingDisabled),
      withdrawRestricted: Boolean(u.withdrawRestricted),
      joinedAt: u.joinedAt || Date.now(),
    };
  };

  const syncProfile = useCallback(async (em) => {
    if (!em) return;
    const key = emailKey(em);
    const [u, allOrders, allDeps, allWds, allNotifs, msgs] = await Promise.all([
      cloudGet(`users/${key}`),
      cloudGet('orders'),
      cloudGet('deposits'),
      cloudGet('withdrawals'),
      cloudGet('clientNotifications'),
      cloudGet(`chats/${key}`),
    ]);
    if (u) setUser(sanitizeUser(u));
    if (allOrders) setOrders(Object.values(allOrders).filter((o) => o && o.uid === em).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    if (allDeps) setDeposits(Object.values(allDeps).filter((d) => d && d.uid === em).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    if (allWds) setWithdrawals(Object.values(allWds).filter((w) => w && w.uid === em).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    if (allNotifs) setNotifs(Object.values(allNotifs).filter((n) => n && n.uid === em).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    if (msgs) setChatMsgs(Array.isArray(msgs) ? msgs : Object.values(msgs));
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('weex_client_email');
    if (saved) { setUid(saved); syncProfile(saved); }
  }, [syncProfile]);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const res = await fetch('https://api.binance.com/api/v3/ticker/24hr');
        if (!res.ok) return;
        const map = new Map((await res.json()).map((d) => [d.symbol, d]));
        setPairs((prev) => prev.map((p) => {
          const h = map.get(p.sym);
          return h ? { ...p, price: parseFloat(h.lastPrice), chg: parseFloat(h.priceChangePercent) } : p;
        }));
      } catch {}
    };
    fetchPrices();
    const t = setInterval(fetchPrices, 25000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const fetchKlines = async () => {
      try {
        const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=${selectedPair.sym}&interval=${tf}&limit=48`);
        if (!res.ok) return;
        const raw = await res.json();
        setCandles(raw.map((r) => ({ open: +r[1], high: +r[2], low: +r[3], close: +r[4] })));
      } catch {}
    };
    fetchKlines();
  }, [selectedPair.sym, tf]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !candles.length) return;
    const ctx = c.getContext('2d');
    const w = (c.width = c.clientWidth || 600);
    const h = (c.height = 240);
    ctx.clearRect(0, 0, w, h);
    const min = Math.min(...candles.map((x) => x.low));
    const max = Math.max(...candles.map((x) => x.high));
    const span = max - min || 1;
    const yOf = (v) => 16 + (1 - (v - min) / span) * (h - 32);
    const step = w / candles.length;
    candles.forEach((cd, i) => {
      const x = i * step + step / 2;
      const isUp = cd.close >= cd.open;
      ctx.strokeStyle = isUp ? '#22c55e' : '#ef4444';
      ctx.fillStyle = isUp ? '#22c55e' : '#ef4444';
      ctx.beginPath();
      ctx.moveTo(x, yOf(cd.high));
      ctx.lineTo(x, yOf(cd.low));
      ctx.stroke();
      const top = Math.min(yOf(cd.open), yOf(cd.close));
      const bh = Math.max(2, Math.abs(yOf(cd.close) - yOf(cd.open)));
      ctx.fillRect(x - step * 0.28, top, step * 0.56, bh);
    });
  }, [candles, tab]);

  useEffect(() => {
    const open = orders.find((o) => o.result === 'OPEN');
    setActiveOrder(open || null);
    if (!open) { setCountdown(0); return; }
    const tick = () => {
      const left = Math.max(0, Math.ceil(((open.endAt || 0) - Date.now()) / 1000));
      setCountdown(left);
    };
    tick();
    const id = setInterval(() => {
      tick();
      if (uid) cloudGet(`orders/${open.id}/result`).then((r) => { if (r && r !== 'OPEN') syncProfile(uid); });
    }, 2000);
    return () => clearInterval(id);
  }, [orders, uid, syncProfile]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthMsg('');
    const em = aEmail.trim().toLowerCase();
    const u = await cloudGet(`users/${emailKey(em)}`);
    if (!u) return setAuthMsg('Account not found. Please register.');
    if (u.pass !== aPass) return setAuthMsg('Incorrect password.');
    sessionStorage.setItem('weex_client_email', em);
    setUid(em); setUser(sanitizeUser(u)); syncProfile(em);
  }

  async function handleRegister(e) {
    e.preventDefault();
    setAuthMsg('');
    if (aPass !== aPass2) return setAuthMsg('Passwords do not match.');
    const em = aEmail.trim().toLowerCase();
    const exists = await cloudGet(`users/${emailKey(em)}`);
    if (exists) return setAuthMsg('Email already registered.');
    const now = Date.now();
    const uObj = {
      name: aName || em.split('@')[0], email: em, phone: aPhone || '—', pass: aPass,
      balance: 0, frozen: 0, totalDeposits: 0, totalWithdrawals: 0, withdrawableBalance: 0,
      credit: 100, plan: 'Starter (60s · 30%)',
      isFrozen: false, tradingDisabled: false, withdrawRestricted: false,
      joinedAt: now, updatedAt: now,
    };
    await cloudPut(`users/${emailKey(em)}`, uObj);
    await cloudPut(`notifications/n-${now}`, { id: `n-${now}`, type: 'register', text: `New client registered: ${em}`, ts: now, time: new Date(now).toLocaleTimeString(), read: false });
    sessionStorage.setItem('weex_client_email', em);
    setUid(em); setUser(sanitizeUser(uObj));
  }

  async function placeOrder(dir) {
    if (!user || user.isFrozen || user.tradingDisabled) return alert('Trading is currently disabled on your account.');
    const amt = +(parseFloat(tradeAmt) || 0).toFixed(2);
    if (amt <= 0 || amt > user.balance) return alert('Enter a valid amount within your balance.');
    const ts = Date.now();
    const rawUser = await cloudGet(`users/${emailKey(uid)}`);
    if (!rawUser || rawUser.balance < amt) return alert('Insufficient balance.');
    const nextRaw = { ...rawUser, balance: +(Number(rawUser.balance) - amt).toFixed(2), updatedAt: ts };
    const ord = {
      id: `ord-${ts}`, uid, pair: selectedPair.label, dir, amount: amt,
      rate: tradeDur.rate, sec: tradeDur.sec, endAt: ts + tradeDur.sec * 1000,
      ts, updatedAt: ts, result: 'OPEN', pnl: 0, time: new Date(ts).toLocaleString(),
    };
    await Promise.all([
      cloudPut(`users/${emailKey(uid)}`, nextRaw),
      cloudPut(`orders/${ord.id}`, ord),
      cloudPut(`notifications/n-${ts}`, {
        id: `n-${ts}`,
        type: 'trade',
        uid,
        text: `New ${dir} trade: ${uid} · $${amt} on ${selectedPair.label} (${tradeDur.sec}s)`,
        ts,
        time: new Date(ts).toLocaleTimeString(),
        read: false,
      }),
    ]);
    setUser(sanitizeUser(nextRaw));
    setOrders((p) => [ord, ...p]);
  }

  function compressImg(file, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const sc = img.width > 450 ? 450 / img.width : 1;
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cb(cv.toDataURL('image/jpeg', 0.45));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  async function submitDepositReq(e) {
    e.preventDefault();
    const amt = +(parseFloat(dAmount) || 0).toFixed(2);
    if (amt <= 0) return;
    const ts = Date.now();
    const dep = { id: `dep-${ts}`, uid, country: dCountry, method: dMethod, amount: amt, ref: '', proof: '', status: 'waiting_for_account', ts, updatedAt: ts, date: new Date(ts).toLocaleString() };
    await Promise.all([
      cloudPut(`deposits/${dep.id}`, dep),
      cloudPut(`notifications/n-${ts}`, { id: `n-${ts}`, type: 'deposit', uid, text: `Deposit request: ${uid} wants ${dCountry} · ${dMethod} for $${amt}`, ts, time: new Date(ts).toLocaleTimeString(), read: false }),
    ]);
    setDAmount('');
    setDeposits((p) => [dep, ...p]);
    alert('Deposit request sent! Waiting for account assignment.');
  }

  async function submitDepProof(dep) {
    if (!dRef.trim()) return alert('Enter TXID / Reference');
    const ts = Date.now();
    const updated = { ...dep, ref: dRef.trim(), proof: dProof, status: 'proof_submitted', updatedAt: ts };
    await Promise.all([
      cloudPut(`deposits/${dep.id}`, updated),
      cloudPut(`notifications/n-${ts}`, { id: `n-${ts}`, type: 'deposit_proof', uid, text: `Payment proof uploaded by ${uid} ($${dep.amount})`, ts, time: new Date(ts).toLocaleTimeString(), read: false }),
    ]);
    setDRef(''); setDProof('');
    syncProfile(uid);
    alert('Payment proof submitted!');
  }

  async function submitWithdraw(e) {
    e.preventDefault();
    if (!user || user.isFrozen || user.withdrawRestricted) return alert('Withdrawals are currently restricted.');
    const amt = +(parseFloat(wAmount) || 0).toFixed(2);
    if (amt <= 0 || amt > user.balance) return alert('Invalid amount.');
    const ts = Date.now();
    const rawUser = await cloudGet(`users/${emailKey(uid)}`);
    if (!rawUser || rawUser.balance < amt) return alert('Insufficient balance.');
    const nextRaw = { ...rawUser, balance: +(Number(rawUser.balance) - amt).toFixed(2), updatedAt: ts };
    const wd = { id: `wd-${ts}`, uid, amount: amt, status: 'pending', reason: '—', ts, updatedAt: ts, date: new Date(ts).toLocaleString() };
    await Promise.all([
      cloudPut(`users/${emailKey(uid)}`, nextRaw),
      cloudPut(`withdrawals/${wd.id}`, wd),
      cloudPut(`notifications/n-${ts}`, { id: `n-${ts}`, type: 'withdraw', uid, text: `Withdrawal request: ${uid} · $${amt}`, ts, time: new Date(ts).toLocaleTimeString(), read: false }),
    ]);
    setUser(sanitizeUser(nextRaw)); setWAmount(''); setWithdrawals((p) => [wd, ...p]);
    alert('Withdrawal request submitted!');
  }

  async function sendChat(e) {
    e.preventDefault();
    if (!chatInput.trim() && !chatPhoto) return;
    const ts = Date.now();
    const msg = { sender: 'user', text: chatInput.trim(), photo: chatPhoto, ts: new Date(ts).toLocaleTimeString() };
    const next = [...chatMsgs, msg];
    await Promise.all([
      cloudPut(`chats/${emailKey(uid)}`, next),
      cloudPut(`notifications/n-${ts}`, { id: `n-${ts}`, type: 'chat', uid, text: `New chat message from ${uid}`, ts, time: new Date(ts).toLocaleTimeString(), read: false }),
    ]);
    setChatMsgs(next); setChatInput(''); setChatPhoto('');
  }

  const activeDep = deposits.find((d) => ['waiting_for_account', 'unpaid', 'proof_submitted'].includes(d.status));
  const filteredPairs = pairs.filter((p) => !search || p.label.toLowerCase().includes(search.toLowerCase()) || p.name.toLowerCase().includes(search.toLowerCase()));
  const unreadNotifs = notifs.filter((n) => !n.read).length;

  if (!uid || !user) {
    return (
      <section>
        <div className="topbar">
          <div className="logo"><span className="logo-badge">W</span><span>WeeX</span></div>
        </div>
        <div className="auth-wrap">
          <div className="auth-hero">
            <span style={{ color: 'var(--lime)', fontSize: 12, fontWeight: 700 }}>WEEX TERMINAL</span>
            <h1>Where new <span>wealth</span> is made</h1>
            <p style={{ color: 'var(--muted)' }}>Live candlestick charts, 32+ crypto pairs, fast deposits, and support chat.</p>
          </div>
          <div className="auth-box">
            <div className="auth-tabs">
              <button type="button" className={`auth-tab ${authMode === 'login' ? 'active' : ''}`} onClick={() => setAuthMode('login')}>Log In</button>
              <button type="button" className={`auth-tab ${authMode === 'register' ? 'active' : ''}`} onClick={() => setAuthMode('register')}>Register</button>
            </div>
            {authMsg && <div className="alert-red">{authMsg}</div>}
            <form onSubmit={authMode === 'login' ? handleLogin : handleRegister}>
              {authMode === 'register' && (
                <>
                  <div className="field"><label>Full Name</label><input value={aName} onChange={(e) => setAName(e.target.value)} required /></div>
                  <div className="field"><label>Phone Number</label><input value={aPhone} onChange={(e) => setAPhone(e.target.value)} required /></div>
                </>
              )}
              <div className="field"><label>Email</label><input type="email" value={aEmail} onChange={(e) => setAEmail(e.target.value)} required /></div>
              <div className="field"><label>Password</label><input type="password" value={aPass} onChange={(e) => setAPass(e.target.value)} required minLength={6} /></div>
              {authMode === 'register' && (
                <div className="field"><label>Confirm Password</label><input type="password" value={aPass2} onChange={(e) => setAPass2(e.target.value)} required minLength={6} /></div>
              )}
              <button className="btn" type="submit" style={{ width: '100%', marginTop: 16 }}>
                {authMode === 'login' ? 'Log In to Terminal' : 'Create New Account'}
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="topbar">
        <div className="logo"><span className="logo-badge">W</span><div>WeeX<div style={{ fontSize: 9, color: 'var(--muted)' }}>MARKETS TERMINAL</div></div></div>
        <div className="topbar-right">
          <span className="user-chip">{uid}</span>
          <button type="button" className="btn-ghost" onClick={() => setShowNotifs(true)}>🔔 Alerts <span className="notif-badge">{unreadNotifs}</span></button>
          <button type="button" className="btn-ghost" onClick={() => syncProfile(uid)}>↻</button>
          <button type="button" className="btn-ghost" onClick={() => { sessionStorage.removeItem('weex_client_email'); setUid(''); setUser(null); }}>Logout</button>
        </div>
      </div>

      {showNotifs && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-head"><h3>Account Notifications</h3><button className="btn-ghost" onClick={() => setShowNotifs(false)}>✕</button></div>
            <div className="notif-list">
              {notifs.length ? notifs.map((n) => (
                <div key={n.id} className="notif-item"><div><strong>{n.title}</strong><div>{n.message}</div></div><span style={{ color: 'var(--muted)' }}>{n.time}</span></div>
              )) : <div style={{ color: 'var(--muted)' }}>No notifications yet.</div>}
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => setShowNotifs(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div className="client-main">
        {user.isFrozen && <div className="alert-red">🔒 Your account is temporarily frozen. Please contact support.</div>}

        {tab === 'home' && (
          <div>
            <h2 style={{ marginBottom: 14 }}>Welcome, {user.name}</h2>
            <div className="card home-bal-card">
              <div style={{ fontSize: 12, opacity: 0.85 }}>👛 Your Balance</div>
              <div style={{ fontSize: 32, fontWeight: 800, marginTop: 6 }}>{(user.balance + user.frozen).toLocaleString(undefined, { minimumFractionDigits: 2 })} <span style={{ fontSize: 14 }}>USD</span></div>
            </div>
            <div className="home-movers-grid">
              <div className="card">
                <h4 style={{ marginBottom: 10 }}>↗ Top Gainers</h4>
                {[...pairs].sort((a, b) => b.chg - a.chg).slice(0, 4).map((p) => (
                  <div key={p.sym} className="mover-row" onClick={() => { setSelectedPair(p); setTab('trade'); }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="coin-badge gain">{p.label.slice(0, 2)}</span><strong>{p.label.split('/')[0]}</strong></div>
                    <span style={{ color: 'var(--green)', fontWeight: 700 }}>+{p.chg.toFixed(2)}%</span>
                  </div>
                ))}
              </div>
              <div className="card">
                <h4 style={{ marginBottom: 10 }}>↘ Top Losers</h4>
                {[...pairs].sort((a, b) => a.chg - b.chg).slice(0, 4).map((p) => (
                  <div key={p.sym} className="mover-row" onClick={() => { setSelectedPair(p); setTab('trade'); }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="coin-badge loss">{p.label.slice(0, 2)}</span><strong>{p.label.split('/')[0]}</strong></div>
                    <span style={{ color: 'var(--red)', fontWeight: 700 }}>{p.chg.toFixed(2)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'market' && (
          <div className="card">
            <input placeholder="Search coins..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: 14 }} />
            <div className="kpi-grid">
              {filteredPairs.map((p) => (
                <div key={p.sym} className="card" style={{ cursor: 'pointer' }} onClick={() => { setSelectedPair(p); setTab('trade'); }}>
                  <strong>{p.label}</strong>
                  <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>${fmtPrice(p.price)}</div>
                  <div style={{ fontSize: 12, color: p.chg >= 0 ? 'var(--green)' : 'var(--red)' }}>{p.chg >= 0 ? '+' : ''}{p.chg.toFixed(2)}%</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'trade' && (
          <div className="td-grid">
            <div className="card">
              <h4 style={{ marginBottom: 8 }}>Markets ({pairs.length})</h4>
              <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: 8, padding: 8, fontSize: 12 }} />
              <div className="market-scroll">
                {filteredPairs.map((p) => (
                  <div key={p.sym} className={`td-pair-row ${p.sym === selectedPair.sym ? 'active' : ''}`} onClick={() => setSelectedPair(p)}>
                    <strong>{p.label}</strong>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, fontWeight: 700 }}>{fmtPrice(p.price)}</div>
                      <div style={{ fontSize: 10, color: p.chg >= 0 ? 'var(--green)' : 'var(--red)' }}>{p.chg >= 0 ? '+' : ''}{p.chg.toFixed(2)}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                <div><h3>{selectedPair.label}</h3><div style={{ color: 'var(--lime)', fontWeight: 800, fontSize: 20 }}>${fmtPrice(selectedPair.price)}</div></div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {['1m', '5m', '15m', '1h', '1d'].map((intv) => (
                    <button key={intv} type="button" className={`td-tf-btn ${tf === intv ? 'active' : ''}`} onClick={() => setTf(intv)}>{intv}</button>
                  ))}
                </div>
              </div>
              {activeOrder ? (
                <div className="trade-timer-box">
                  {countdown > 0 ? (
                    <>
                      <span className="pill pill-yellow">ACTIVE TRADE IN PROGRESS</span>
                      <div className="trade-timer-clock">{String(Math.floor(countdown / 60)).padStart(2, '0')}:{String(countdown % 60).padStart(2, '0')}</div>
                      <div>{activeOrder.pair} · {activeOrder.dir} · ${activeOrder.amount}</div>
                    </>
                  ) : (
                    <>
                      <div className="wait-spinner" />
                      <span className="pill pill-yellow">WAITING FOR RESULT</span>
                      <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--lime)' }}>Waiting for settlement...</div>
                    </>
                  )}
                </div>
              ) : (
                <canvas ref={canvasRef} style={{ width: '100%', height: 240, display: 'block', background: 'var(--bg)', borderRadius: 12 }} />
              )}
            </div>
            <div className="card">
              <h4 style={{ marginBottom: 12 }}>⚡ Quick Trade</h4>
              <div className="td-amt-grid">
                {[1000, 2000, 4000, 7000, 10000].map((v) => (
                  <button key={v} type="button" className="td-amt-btn" onClick={() => setTradeAmt(String(v))}>{v.toLocaleString()}</button>
                ))}
              </div>
              <div className="field"><label>Amount (USD)</label><input type="number" value={tradeAmt} onChange={(e) => setTradeAmt(e.target.value)} /></div>
              <div style={{ marginTop: 12 }}>
                {[{ rate: 30, sec: 60 }, { rate: 40, sec: 120 }, { rate: 60, sec: 180 }].map((d) => (
                  <button key={d.sec} type="button" className={`dur-btn ${tradeDur.sec === d.sec ? 'active' : ''}`} onClick={() => setTradeDur(d)}>
                    <span>{d.rate}% profit</span><span>{d.sec}s</span>
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 13, marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--muted)' }}>Est. Profit</span>
                <strong style={{ color: 'var(--lime)' }}>{(((parseFloat(tradeAmt) || 0) * tradeDur.rate) / 100).toFixed(2)} USD</strong>
              </div>
              <div className="td-buy-sell">
                <button type="button" className="td-btn-buy" disabled={user.isFrozen || user.tradingDisabled} onClick={() => placeOrder('BUY')}>↗ BUY</button>
                <button type="button" className="td-btn-sell" disabled={user.isFrozen || user.tradingDisabled} onClick={() => placeOrder('SELL')}>↘ SELL</button>
              </div>
            </div>
          </div>
        )}

        {tab === 'plan' && (
          <div className="kpi-grid">
            {[{ n: 'Starter', r: 30, s: 60 }, { n: 'Pro', r: 40, s: 120 }, { n: 'VIP', r: 60, s: 180 }].map((pl) => (
              <div key={pl.n} className="card">
                <span className="pill pill-green">{pl.n}</span>
                <h3 style={{ margin: '10px 0' }}>{pl.s}s · {pl.r}% Profit</h3>
                <button className="btn" style={{ width: '100%' }} onClick={() => { setTradeDur({ rate: pl.r, sec: pl.s }); setTab('trade'); }}>Select Plan</button>
              </div>
            ))}
          </div>
        )}

        {tab === 'orders' && (
          <div className="card table-wrap">
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              {['all', 'trade', 'deposit', 'withdraw'].map((f) => (
                <button key={f} className={`td-tf-btn ${ohFilter === f ? 'active' : ''}`} onClick={() => setOhFilter(f)}>{f.toUpperCase()}</button>
              ))}
            </div>
            <table>
              <thead><tr><th>Type</th><th>Details</th><th>Amount</th><th>Status</th><th>Time</th></tr></thead>
              <tbody>
                {(ohFilter === 'all' || ohFilter === 'trade') && orders.map((o) => (
                  <tr key={o.id}><td>Trade</td><td>{o.pair} ({o.dir})</td><td>${o.amount}</td><td><span className={`pill ${o.result === 'WIN' ? 'pill-green' : o.result === 'LOSS' ? 'pill-red' : 'pill-yellow'}`}>{o.result}</span></td><td>{o.time}</td></tr>
                ))}
                {(ohFilter === 'all' || ohFilter === 'deposit') && deposits.map((d) => (
                  <tr key={d.id}><td>Deposit</td><td>{d.method}</td><td>${d.amount}</td><td><span className="pill pill-yellow">{d.status}</span></td><td>{d.date}</td></tr>
                ))}
                {(ohFilter === 'all' || ohFilter === 'withdraw') && withdrawals.map((w) => (
                  <tr key={w.id}><td>Withdraw</td><td>{w.reason}</td><td>${w.amount}</td><td><span className="pill pill-yellow">{w.status}</span></td><td>{w.date}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'wallet' && (
          <div>
            <div className="kpi-grid">
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Total Balance</div><h3>${(user.balance + user.frozen).toFixed(2)}</h3></div>
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Available</div><h3>${user.balance.toFixed(2)}</h3></div>
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Frozen</div><h3>${user.frozen.toFixed(2)}</h3></div>
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Credit Score</div><h3>{user.credit}</h3></div>
            </div>
            <div className="wallet-forms">
              <div className="card">
                <h3 style={{ marginBottom: 10 }}>Add Payment / Deposit</h3>
                {!activeDep ? (
                  <form onSubmit={submitDepositReq}>
                    <div className="field"><label>Country</label>
                      <select value={dCountry} onChange={(e) => { setDCountry(e.target.value); setDMethod(PAYMENT_COUNTRIES[e.target.value].methods[0]); }}>
                        {Object.entries(PAYMENT_COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
                      </select>
                    </div>
                    <div className="field"><label>Payment Method</label>
                      <select value={dMethod} onChange={(e) => setDMethod(e.target.value)}>
                        {(PAYMENT_COUNTRIES[dCountry] || PAYMENT_COUNTRIES.GLOBAL).methods.map((m) => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>
                    <div className="field"><label>Amount (USD)</label><input type="number" value={dAmount} onChange={(e) => setDAmount(e.target.value)} required /></div>
                    <button className="btn" type="submit" style={{ width: '100%', marginTop: 12 }}>Submit Deposit Request</button>
                  </form>
                ) : activeDep.status === 'waiting_for_account' ? (
                  <div style={{ textAlign: 'center', padding: 18 }}>
                    <div className="wait-spinner" style={{ margin: '0 auto 8px' }} />
                    <span className="pill pill-yellow">WAIT FOR ACCOUNT</span>
                    <div style={{ fontSize: 13, marginTop: 6 }}>Waiting for payment account assignment for ${activeDep.amount} ({activeDep.method}).</div>
                  </div>
                ) : activeDep.status === 'unpaid' ? (
                  <div>
                    <div className="merchant-item">
                      <div>
                        <strong>{activeDep.assignedAccountSnapshot?.title || 'Assigned Account'}</strong>
                        <div>{activeDep.assignedAccountSnapshot?.holder}</div>
                        <div style={{ color: 'var(--muted)', fontSize: 12 }}>{activeDep.assignedAccountSnapshot?.details}</div>
                      </div>
                    </div>
                    <div className="field"><label>TXID / Reference</label><input value={dRef} onChange={(e) => setDRef(e.target.value)} /></div>
                    <div className="field"><label>Upload Proof Screenshot</label><input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && compressImg(e.target.files[0], setDProof)} /></div>
                    <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={() => submitDepProof(activeDep)}>Submit Payment Proof</button>
                  </div>
                ) : (
                  <div className="alert-green">Payment proof submitted! Verification is in progress.</div>
                )}
              </div>
              <div className="card">
                <h3 style={{ marginBottom: 10 }}>Withdraw Request</h3>
                {(user.isFrozen || user.withdrawRestricted) && <div className="alert-red">Withdrawals are currently restricted.</div>}
                <form onSubmit={submitWithdraw}>
                  <div className="field"><label>Withdraw Amount (USD)</label><input type="number" value={wAmount} onChange={(e) => setWAmount(e.target.value)} required /></div>
                  <button className="btn" type="submit" disabled={user.isFrozen || user.withdrawRestricted} style={{ width: '100%', marginTop: 12 }}>Submit Withdraw Request</button>
                </form>
              </div>
            </div>
          </div>
        )}

        {tab === 'chat' && (
          <div className="card" style={{ maxWidth: 680, margin: '0 auto' }}>
            <h3 style={{ marginBottom: 10 }}>Customer Support Chat</h3>
            <div className="chat-box">
              {chatMsgs.map((m, i) => (
                <div key={i} className={`msg ${m.sender === 'user' ? 'msg-user' : 'msg-admin'}`}>
                  {m.photo && <img src={m.photo} style={{ maxWidth: 200, borderRadius: 8, display: 'block', marginBottom: 4 }} alt="" />}
                  {m.text && <div>{m.text}</div>}
                  <div style={{ fontSize: 10, opacity: 0.7 }}>{m.ts}</div>
                </div>
              ))}
            </div>
            <form onSubmit={sendChat} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <label className="btn-ghost" style={{ cursor: 'pointer' }}>📷<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && compressImg(e.target.files[0], setChatPhoto)} /></label>
              <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Write a message..." />
              <button className="btn" type="submit">Send</button>
            </form>
          </div>
        )}
      </div>

      <nav className="bottom-nav">
        {['home', 'market', 'trade', 'plan', 'orders', 'wallet', 'chat'].map((t) => (
          <button key={t} type="button" className={`nav-btn ${tab === t ? 'active' : ''} ${t === 'trade' ? 'trade-fab' : ''}`} onClick={() => setTab(t)}>
            {t.toUpperCase()}
          </button>
        ))}
      </nav>
    </section>
  );
}
