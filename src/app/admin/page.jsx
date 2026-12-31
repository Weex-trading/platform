'use client';

import { useState, useEffect, useCallback } from 'react';

const CLOUD_DB_URL = (process.env.NEXT_PUBLIC_FIREBASE_DB_URL || '').replace(/\/+$/, '');
const emailKey = (email) => String(email || '').trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '_');

export default function AdminPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authedEmail, setAuthedEmail] = useState('');
  const [users, setUsers] = useState({});
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('orders');

  const loadData = useCallback(async () => {
    if (!CLOUD_DB_URL) return;
    try {
      const res = await fetch(`${CLOUD_DB_URL}.json?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!data) return;
      const uMap = {};
      Object.values(data.users || {}).forEach((u) => { if (u && u.email) uMap[u.email] = u; });
      setUsers(uMap);
      const oArr = Object.values(data.orders || {}).sort((a, b) => (b.ts || 0) - (a.ts || 0));
      setOrders(oArr);
    } catch {}
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('weex_admin_authed');
    if (saved) {
      setAuthedEmail(saved);
      loadData();
    }
  }, [loadData]);

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Invalid credentials');
        setLoading(false);
        return;
      }
      sessionStorage.setItem('weex_admin_authed', data.email);
      setAuthedEmail(data.email);
      loadData();
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function settleOrder(ord, result) {
    const u = users[ord.uid];
    if (!u || ord.result !== 'OPEN') return;
    const stake = Number(ord.amount);
    const profit = +(stake * ord.rate / 100).toFixed(2);
    const updatedOrd = { ...ord, result, endAt: 0, pnl: result === 'WIN' ? profit : result === 'DRAW' ? 0 : -stake, updatedAt: Date.now() };
    const updatedUser = { ...u, balance: result === 'WIN' ? +(u.balance + stake + profit).toFixed(2) : result === 'DRAW' ? +(u.balance + stake).toFixed(2) : u.balance, updatedAt: Date.now() };
    await fetch(`${CLOUD_DB_URL}/users/${emailKey(ord.uid)}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updatedUser) });
    await fetch(`${CLOUD_DB_URL}/orders/${ord.id}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updatedOrd) });
    loadData();
  }

  async function toggleFreeze(u) {
    const updated = { ...u, isFrozen: !u.isFrozen, updatedAt: Date.now() };
    await fetch(`${CLOUD_DB_URL}/users/${emailKey(u.email)}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
    loadData();
  }

  if (!authedEmail) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
        <div className="auth-box">
          <div className="logo" style={{ marginBottom: 14 }}>
            <span className="logo-badge">W</span>
            <span>WeeX ADMIN</span>
          </div>
          {error && <div className="alert-red">{error}</div>}
          <form onSubmit={handleLogin}>
            <div className="field"><label>Admin Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div className="field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
            <button className="btn" type="submit" disabled={loading} style={{ width: '100%', marginTop: 16 }}>
              {loading ? 'Verifying...' : 'Unlock Admin Panel'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main>
      <header className="topbar">
        <div className="logo"><span className="logo-badge">W</span><span>WeeX ADMIN</span></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className={tab === 'orders' ? 'btn' : 'btn-ghost'} onClick={() => setTab('orders')}>Orders</button>
          <button className={tab === 'users' ? 'btn' : 'btn-ghost'} onClick={() => setTab('users')}>Users</button>
          <button className="btn-ghost" onClick={loadData}>↻ Refresh</button>
          <button className="btn-ghost" onClick={() => { sessionStorage.removeItem('weex_admin_authed'); setAuthedEmail(''); }}>Logout</button>
        </div>
      </header>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: 16 }}>
        {tab === 'orders' && (
          <div className="card table-wrap">
            <h3 style={{ marginBottom: 10 }}>Orders ({orders.length})</h3>
            <table>
              <thead><tr><th>Customer</th><th>Pair</th><th>Dir</th><th>Amount</th><th>Result</th><th>Action</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.uid}</td><td>{o.pair}</td><td>{o.dir}</td><td>${o.amount}</td>
                    <td><span className={`pill ${o.result === 'WIN' ? 'pill-green' : o.result === 'LOSS' ? 'pill-red' : 'pill-yellow'}`}>{o.result}</span></td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      {o.result === 'OPEN' ? (
                        <>
                          <button className="btn-green" onClick={() => settleOrder(o, 'WIN')}>WIN</button>
                          <button className="btn-red" onClick={() => settleOrder(o, 'LOSS')}>LOSS</button>
                          <button className="btn-ghost" onClick={() => settleOrder(o, 'DRAW')}>DRAW</button>
                        </>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {tab === 'users' && (
          <div className="card table-wrap">
            <h3 style={{ marginBottom: 10 }}>Clients ({Object.keys(users).length})</h3>
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {Object.values(users).map((u) => (
                  <tr key={u.email}>
                    <td>{u.name}</td><td>{u.email}</td><td>${Number(u.balance || 0).toFixed(2)}</td>
                    <td><span className={`pill ${u.isFrozen ? 'pill-red' : 'pill-green'}`}>{u.isFrozen ? 'Frozen' : 'Active'}</span></td>
                    <td><button className="btn-ghost" onClick={() => toggleFreeze(u)}>{u.isFrozen ? 'Unfreeze' : 'Freeze'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
