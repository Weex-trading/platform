'use client';

import { useState, useEffect, useCallback } from 'react';

const CLOUD_DB_URL = (process.env.NEXT_PUBLIC_FIREBASE_DB_URL || '').replace(/\/+$/, '');
const emailKey = (email) => String(email || '').trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '_');

const PAIRS = [
  { sym: 'BTCUSDT', label: 'BTC/USD', price: 88500, chg: 1.4 },
  { sym: 'ETHUSDT', label: 'ETH/USD', price: 3250, chg: 0.9 },
  { sym: 'BNBUSDT', label: 'BNB/USD', price: 690, chg: 0.5 },
  { sym: 'SOLUSDT', label: 'SOL/USD', price: 210, chg: 2.3 },
  { sym: 'XRPUSDT', label: 'XRP/USD', price: 2.15, chg: -1.1 },
  { sym: 'DOGEUSDT', label: 'DOGE/USD', price: 0.34, chg: 1.8 },
];

export default function ClientTerminalPage() {
  const [userEmail, setUserEmail] = useState('');
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authMsg, setAuthMsg] = useState('');
  const [tab, setTab] = useState('home');
  const [pairs, setPairs] = useState(PAIRS);
  const [selectedPair, setSelectedPair] = useState(PAIRS[0]);
  const [tradeAmt, setTradeAmt] = useState('1000');
  const [tradeDur, setTradeDur] = useState({ rate: 30, sec: 60 });
  const [orders, setOrders] = useState([]);
  const [chatMsgs, setChatMsgs] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [depAmount, setDepAmount] = useState('');
  const [wdAmount, setWdAmount] = useState('');

  // Login/Register form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pass, setPass] = useState('');

  const fetchUserData = useCallback(async (em) => {
    if (!CLOUD_DB_URL || !em) return;
    try {
      const [uRes, oRes, cRes] = await Promise.all([
        fetch(`${CLOUD_DB_URL}/users/${emailKey(em)}.json?t=${Date.now()}`, { cache: 'no-store' }),
        fetch(`${CLOUD_DB_URL}/orders.json?t=${Date.now()}`, { cache: 'no-store' }),
        fetch(`${CLOUD_DB_URL}/chats/${emailKey(em)}.json?t=${Date.now()}`, { cache: 'no-store' }),
      ]);
      if (uRes.ok) {
        const uData = await uRes.json();
        if (uData) setUser(uData);
      }
      if (oRes.ok) {
        const oData = await oRes.json();
        const arr = oData ? Object.values(oData).filter((o) => o && o.uid === em).sort((a, b) => (b.ts || 0) - (a.ts || 0)) : [];
        setOrders(arr);
      }
      if (cRes.ok) {
        const cData = await cRes.json();
        setChatMsgs(Array.isArray(cData) ? cData : cData ? Object.values(cData) : []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('weex_client_email');
    if (saved) {
      setUserEmail(saved);
      fetchUserData(saved);
    }
  }, [fetchUserData]);

  useEffect(() => {
    async function loadPrices() {
      try {
        const res = await fetch('https://api.binance.com/api/v3/ticker/24hr');
        if (!res.ok) return;
        const data = await res.json();
        const map = new Map(data.map((d) => [d.symbol, d]));
        setPairs((prev) =>
          prev.map((p) => {
            const hit = map.get(p.sym);
            return hit ? { ...p, price: parseFloat(hit.lastPrice), chg: parseFloat(hit.priceChangePercent) } : p;
          })
        );
      } catch {}
    }
    loadPrices();
    const id = setInterval(loadPrices, 25000);
    return () => clearInterval(id);
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthMsg('');
    const em = email.trim().toLowerCase();
    try {
      const res = await fetch(`${CLOUD_DB_URL}/users/${emailKey(em)}.json?t=${Date.now()}`);
      const uData = await res.json();
      if (!uData) return setAuthMsg('Account not found. Please register.');
      if (uData.pass !== pass) return setAuthMsg('Incorrect password.');
      sessionStorage.setItem('weex_client_email', em);
      setUserEmail(em);
      setUser(uData);
      fetchUserData(em);
    } catch {
      setAuthMsg('Network error. Try again.');
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setAuthMsg('');
    const em = email.trim().toLowerCase();
    const now = Date.now();
    const newUser = {
      name: name || em.split('@')[0],
      email: em,
      phone: phone || '—',
      pass,
      balance: 0,
      frozen: 0,
      credit: 100,
      plan: 'Starter (60s · 30%)',
      isFrozen: false,
      tradingDisabled: false,
      withdrawRestricted: false,
      joinedAt: now,
      updatedAt: now,
    };
    try {
      await fetch(`${CLOUD_DB_URL}/users/${emailKey(em)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });
      sessionStorage.setItem('weex_client_email', em);
      setUserEmail(em);
      setUser(newUser);
    } catch {
      setAuthMsg('Registration failed. Check connection.');
    }
  }

  async function placeOrder(dir) {
    if (!user || user.isFrozen || user.tradingDisabled) return alert('Trading is disabled on your account.');
    const amt = parseFloat(tradeAmt) || 0;
    if (amt <= 0 || amt > user.balance) return alert('Enter a valid amount within your balance.');
    const ts = Date.now();
    const updatedUser = { ...user, balance: +(user.balance - amt).toFixed(2), updatedAt: ts };
    const ord = {
      id: 'ord-' + ts,
      uid: userEmail,
      pair: selectedPair.label,
      dir,
      amount: amt,
      rate: tradeDur.rate,
      sec: tradeDur.sec,
      endAt: ts + tradeDur.sec * 1000,
      ts,
      result: 'OPEN',
      pnl: 0,
      time: new Date(ts).toLocaleString(),
    };
    await fetch(`${CLOUD_DB_URL}/users/${emailKey(userEmail)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedUser),
    });
    await fetch(`${CLOUD_DB_URL}/orders/${ord.id}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ord),
    });
    setUser(updatedUser);
    setOrders((prev) => [ord, ...prev]);
    alert(`Trade placed: ${dir} ${selectedPair.label} for $${amt}`);
  }

  async function sendChat(e) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = { sender: 'user', text: chatInput.trim(), ts: new Date().toLocaleTimeString() };
    const next = [...chatMsgs, msg];
    await fetch(`${CLOUD_DB_URL}/chats/${emailKey(userEmail)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    setChatMsgs(next);
    setChatInput('');
  }

  async function submitDeposit(e) {
    e.preventDefault();
    const amt = parseFloat(depAmount) || 0;
    if (amt <= 0) return;
    const ts = Date.now();
    const dep = { id: 'dep-' + ts, uid: userEmail, method: 'USDT (TRC20)', amount: amt, status: 'waiting_for_account', ts, date: new Date(ts).toLocaleString() };
    await fetch(`${CLOUD_DB_URL}/deposits/${dep.id}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dep) });
    setDepAmount('');
    alert('Deposit request submitted!');
  }

  async function submitWithdraw(e) {
    e.preventDefault();
    if (!user || user.withdrawRestricted || user.isFrozen) return alert('Withdrawals are restricted.');
    const amt = parseFloat(wdAmount) || 0;
    if (amt <= 0 || amt > user.balance) return alert('Invalid amount.');
    const ts = Date.now();
    const updatedUser = { ...user, balance: +(user.balance - amt).toFixed(2), updatedAt: ts };
    const wd = { id: 'wd-' + ts, uid: userEmail, amount: amt, status: 'pending', ts, date: new Date(ts).toLocaleString() };
    await fetch(`${CLOUD_DB_URL}/users/${emailKey(userEmail)}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updatedUser) });
    await fetch(`${CLOUD_DB_URL}/withdrawals/${wd.id}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(wd) });
    setUser(updatedUser);
    setWdAmount('');
    alert('Withdrawal request submitted!');
  }

  if (!userEmail || !user) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
        <div className="auth-box">
          <div className="logo" style={{ marginBottom: 18 }}>
            <span className="logo-badge">W</span>
            <span>WeeX Terminal</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
            <button type="button" className={authMode === 'login' ? 'btn' : 'btn-ghost'} onClick={() => setAuthMode('login')}>Log In</button>
            <button type="button" className={authMode === 'register' ? 'btn' : 'btn-ghost'} onClick={() => setAuthMode('register')}>Register</button>
          </div>
          {authMsg && <div className="alert-red">{authMsg}</div>}
          <form onSubmit={authMode === 'login' ? handleLogin : handleRegister}>
            {authMode === 'register' && (
              <>
                <div className="field"><label>Full Name</label><input value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div className="field"><label>Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
              </>
            )}
            <div className="field"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div className="field"><label>Password</label><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} required /></div>
            <button className="btn" type="submit" style={{ width: '100%', marginTop: 16 }}>
              {authMode === 'login' ? 'Log In' : 'Create Account'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main style={{ paddingBottom: 80 }}>
      <header className="topbar">
        <div className="logo"><span className="logo-badge">W</span><span>WeeX</span></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{user.email}</span>
          <button className="btn-ghost" onClick={() => { sessionStorage.removeItem('weex_client_email'); setUserEmail(''); setUser(null); }}>Logout</button>
        </div>
      </header>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
        {tab === 'home' && (
          <div>
            <h2 style={{ marginBottom: 12 }}>Welcome, {user.name}</h2>
            <div className="card" style={{ marginBottom: 14, background: 'linear-gradient(90deg, #0b1d18 0%, #0d3b2e 52%, #10b981 100%)' }}>
              <div style={{ fontSize: 12, opacity: 0.85 }}>Available Balance</div>
              <div style={{ fontSize: 32, fontWeight: 800, marginTop: 6 }}>${Number(user.balance || 0).toFixed(2)} USD</div>
            </div>
            <div className="kpi-grid">
              {pairs.map((p) => (
                <div key={p.sym} className="card" style={{ cursor: 'pointer' }} onClick={() => { setSelectedPair(p); setTab('trade'); }}>
                  <strong>{p.label}</strong>
                  <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>${p.price.toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: p.chg >= 0 ? 'var(--green)' : 'var(--red)' }}>{p.chg >= 0 ? '+' : ''}{p.chg.toFixed(2)}%</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'trade' && (
          <div className="card">
            <h3>Trade — {selectedPair.label} (${selectedPair.price.toLocaleString()})</h3>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '12px 0' }}>
              {pairs.map((p) => (
                <button key={p.sym} type="button" className={selectedPair.sym === p.sym ? 'btn' : 'btn-ghost'} onClick={() => setSelectedPair(p)}>{p.label}</button>
              ))}
            </div>
            <div className="field"><label>Amount (USD)</label><input type="number" value={tradeAmt} onChange={(e) => setTradeAmt(e.target.value)} /></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className={tradeDur.sec === 60 ? 'btn' : 'btn-ghost'} onClick={() => setTradeDur({ rate: 30, sec: 60 })}>60s (30%)</button>
              <button type="button" className={tradeDur.sec === 120 ? 'btn' : 'btn-ghost'} onClick={() => setTradeDur({ rate: 40, sec: 120 })}>120s (40%)</button>
              <button type="button" className={tradeDur.sec === 180 ? 'btn' : 'btn-ghost'} onClick={() => setTradeDur({ rate: 60, sec: 180 })}>180s (60%)</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn-green" style={{ padding: 14, fontSize: 15 }} onClick={() => placeOrder('BUY')}>↗ BUY</button>
              <button type="button" className="btn-red" style={{ padding: 14, fontSize: 15 }} onClick={() => placeOrder('SELL')}>↘ SELL</button>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="card table-wrap">
            <h3 style={{ marginBottom: 10 }}>Order History</h3>
            <table>
              <thead><tr><th>Pair</th><th>Dir</th><th>Amount</th><th>Result</th><th>P/L</th><th>Time</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.pair}</td><td>{o.dir}</td><td>${o.amount}</td>
                    <td><span className={`pill ${o.result === 'WIN' ? 'pill-green' : o.result === 'LOSS' ? 'pill-red' : 'pill-yellow'}`}>{o.result}</span></td>
                    <td>{o.pnl}</td><td>{o.time}</td>
                  </tr>
                ))}
                {!orders.length && <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>No orders yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'wallet' && (
          <div className="kpi-grid">
            <div className="card">
              <h3>Deposit Request</h3>
              <form onSubmit={submitDeposit}>
                <div className="field"><label>Amount (USD)</label><input type="number" value={depAmount} onChange={(e) => setDepAmount(e.target.value)} required /></div>
                <button className="btn" type="submit" style={{ width: '100%', marginTop: 12 }}>Request Deposit</button>
              </form>
            </div>
            <div className="card">
              <h3>Withdraw Request</h3>
              <form onSubmit={submitWithdraw}>
                <div className="field"><label>Amount (USD)</label><input type="number" value={wdAmount} onChange={(e) => setWdAmount(e.target.value)} required /></div>
                <button className="btn" type="submit" style={{ width: '100%', marginTop: 12 }}>Request Withdraw</button>
              </form>
            </div>
          </div>
        )}

        {tab === 'chat' && (
          <div className="card">
            <h3 style={{ marginBottom: 10 }}>Support Chat</h3>
            <div style={{ height: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10, padding: 10, background: 'var(--bg)', borderRadius: 10 }}>
              {chatMsgs.map((m, i) => (
                <div key={i} style={{ alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start', background: m.sender === 'user' ? '#10b981' : 'var(--card2)', color: m.sender === 'user' ? '#041016' : 'var(--text)', padding: '8px 12px', borderRadius: 10, fontSize: 13 }}>
                  <div>{m.text}</div>
                  <div style={{ fontSize: 10, opacity: 0.7 }}>{m.ts}</div>
                </div>
              ))}
            </div>
            <form onSubmit={sendChat} style={{ display: 'flex', gap: 8 }}>
              <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Type a message..." />
              <button className="btn" type="submit">Send</button>
            </form>
          </div>
        )}
      </div>

      <nav className="bottom-nav">
        {['home', 'trade', 'orders', 'wallet', 'chat'].map((t) => (
          <button key={t} type="button" className={`nav-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.toUpperCase()}
          </button>
        ))}
      </nav>
    </main>
  );
}
