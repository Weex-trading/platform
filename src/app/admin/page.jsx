'use client';

import { useState, useEffect, useCallback } from 'react';
import { CLOUD_DB_URL, PAYMENT_COUNTRIES, emailKey, fmtDate } from '@/lib/constants';

export default function AdminDashboardPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authedEmail, setAuthedEmail] = useState('');
  const [tab, setTab] = useState('dash');

  const [users, setUsers] = useState({});
  const [orders, setOrders] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [chats, setChats] = useState({});

  const [detailEmail, setDetailEmail] = useState('');
  const [chatUid, setChatUid] = useState('');
  const [chatReply, setChatReply] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [assignModalDep, setAssignModalDep] = useState(null);
  const [asgTitle, setAsgTitle] = useState('');
  const [asgHolder, setAsgHolder] = useState('');
  const [asgDetails, setAsgDetails] = useState('');

  // Merchant form
  const [mCountry, setMCountry] = useState('GLOBAL');
  const [mMethod, setMMethod] = useState('USDT (TRC20)');
  const [mTitle, setMTitle] = useState('');
  const [mHolder, setMHolder] = useState('');
  const [mDetails, setMDetails] = useState('');

  // Detail controls
  const [newPass, setNewPass] = useState('');
  const [finVal, setFinVal] = useState('');
  const [creditVal, setCreditVal] = useState('');
  const [planVal, setPlanVal] = useState('');

  const cloudGet = async (path = '') => {
    if (!CLOUD_DB_URL) return null;
    try {
      const url = path ? `${CLOUD_DB_URL}/${path}.json?t=${Date.now()}` : `${CLOUD_DB_URL}.json?t=${Date.now()}`;
      const r = await fetch(url, { cache: 'no-store' });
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

  const loadAll = useCallback(async () => {
    const data = await cloudGet();
    if (!data) return;
    const uMap = {};
    Object.values(data.users || {}).forEach((u) => { if (u && u.email && !u._deleted) uMap[u.email.toLowerCase()] = u; });
    setUsers(uMap);
    setOrders(Object.values(data.orders || {}).filter(Boolean).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    setDeposits(Object.values(data.deposits || {}).filter(Boolean).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    setWithdrawals(Object.values(data.withdrawals || {}).filter(Boolean).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    setMerchants(Object.values(data.merchantAccounts || {}).filter((m) => m && !m._deleted).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    setNotifs(Object.values(data.notifications || {}).filter(Boolean).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
    const cMap = {};
    Object.entries(data.chats || {}).forEach(([k, v]) => {
      const match = Object.keys(uMap).find((em) => emailKey(em) === k) || k;
      cMap[match] = Array.isArray(v) ? v : Object.values(v || {});
    });
    setChats(cMap);
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('weex_admin_authed');
    if (saved) { setAuthedEmail(saved); loadAll(); }
  }, [loadAll]);

  // Auto-poll every 10 seconds so admin receives live trade/deposit/chat notifications automatically
  useEffect(() => {
    if (!authedEmail) return;
    const id = setInterval(loadAll, 10000);
    return () => clearInterval(id);
  }, [authedEmail, loadAll]);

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
      loadAll();
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function pushClientNotif(toEmail, title, message, type = 'info') {
    const ts = Date.now();
    await cloudPut(`clientNotifications/cn-${ts}`, { id: `cn-${ts}`, uid: toEmail, title, message, type, ts, time: new Date(ts).toLocaleTimeString(), read: false });
  }

  async function settleOrder(o, result) {
    const u = users[o.uid];
    if (!u || o.result !== 'OPEN') return;
    const stake = Number(o.amount);
    const profit = +(stake * o.rate / 100).toFixed(2);
    const nextOrd = { ...o, result, endAt: 0, pnl: result === 'WIN' ? profit : result === 'DRAW' ? 0 : -stake, updatedAt: Date.now() };
    const nextU = { ...u, balance: result === 'WIN' ? +(u.balance + stake + profit).toFixed(2) : result === 'DRAW' ? +(u.balance + stake).toFixed(2) : u.balance, updatedAt: Date.now() };
    await cloudPut(`users/${emailKey(o.uid)}`, nextU);
    await cloudPut(`orders/${o.id}`, nextOrd);
    await pushClientNotif(o.uid, `Trade ${result}`, `${o.pair} settled as ${result}.`, result === 'WIN' ? 'win' : result === 'LOSS' ? 'loss' : 'info');
    loadAll();
  }

  async function handleDepositAction(d, status) {
    const nextD = { ...d, status, updatedAt: Date.now() };
    await cloudPut(`deposits/${d.id}`, nextD);
    if (status === 'verified' && users[d.uid]) {
      const u = users[d.uid];
      const nextU = { ...u, balance: +(Number(u.balance) + Number(d.amount)).toFixed(2), totalDeposits: +(Number(u.totalDeposits || 0) + Number(d.amount)).toFixed(2), updatedAt: Date.now() };
      await cloudPut(`users/${emailKey(d.uid)}`, nextU);
      await pushClientNotif(d.uid, 'Deposit Verified', `$${d.amount} added to your balance.`, 'win');
    } else if (status === 'rejected') {
      await pushClientNotif(d.uid, 'Deposit Rejected', `$${d.amount} deposit was rejected.`, 'loss');
    }
    loadAll();
  }

  async function submitAssignAccount() {
    if (!assignModalDep || !asgDetails.trim()) return;
    const nextD = { ...assignModalDep, status: 'unpaid', assignedAccountSnapshot: { title: asgTitle, holder: asgHolder, details: asgDetails }, updatedAt: Date.now() };
    await cloudPut(`deposits/${assignModalDep.id}`, nextD);
    await pushClientNotif(assignModalDep.uid, 'Account Assigned', `Payment account assigned for $${assignModalDep.amount} deposit.`, 'win');
    setAssignModalDep(null); setAsgTitle(''); setAsgHolder(''); setAsgDetails('');
    loadAll();
  }

  async function handleWdAction(w, status) {
    let reason = w.reason || '—';
    if (status === 'rejected') reason = prompt('Rejection reason:', 'Verification needed') || 'Rejected by admin';
    const nextW = { ...w, status, reason, updatedAt: Date.now() };
    await cloudPut(`withdrawals/${w.id}`, nextW);
    if (status === 'rejected' && users[w.uid]) {
      const u = users[w.uid];
      await cloudPut(`users/${emailKey(w.uid)}`, { ...u, balance: +(u.balance + Number(w.amount)).toFixed(2), updatedAt: Date.now() });
      await pushClientNotif(w.uid, 'Withdrawal Rejected', `$${w.amount} refunded (${reason}).`, 'loss');
    } else if (status === 'approved') {
      await pushClientNotif(w.uid, 'Withdrawal Approved', `$${w.amount} approved.`, 'win');
    }
    loadAll();
  }

  async function addMerchant(e) {
    e.preventDefault();
    const ts = Date.now();
    await cloudPut(`merchantAccounts/m-${ts}`, { id: `m-${ts}`, country: mCountry, method: mMethod, title: mTitle, holder: mHolder, details: mDetails, status: 'available', ts });
    setMTitle(''); setMHolder(''); setMDetails('');
    loadAll();
  }

  async function deleteMerchant(id) {
    await cloudPut(`merchantAccounts/${id}`, { _deleted: true });
    loadAll();
  }

  async function updateUserField(u, patch) {
    await cloudPut(`users/${emailKey(u.email)}`, { ...u, ...patch, updatedAt: Date.now() });
    loadAll();
  }

  async function sendAdminChat(e) {
    e.preventDefault();
    if (!chatUid || !chatReply.trim()) return;
    const next = [...(chats[chatUid] || []), { sender: 'admin', text: chatReply.trim(), ts: new Date().toLocaleTimeString() }];
    await cloudPut(`chats/${emailKey(chatUid)}`, next);
    await pushClientNotif(chatUid, 'Support Reply', chatReply.trim(), 'info');
    setChatReply(''); loadAll();
  }

  async function clearNotifs() {
    await cloudPut('notifications', {});
    setNotifs([]);
  }

  if (!authedEmail) {
    return (
      <section>
        <div className="topbar"><div className="logo"><span className="logo-badge">W</span><span>WeeX ADMIN</span></div></div>
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 'calc(100vh - 60px)', padding: 20 }}>
          <div className="auth-box">
            <h2>Admin Login</h2>
            <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>Server-verified restricted access.</p>
            {error && <div className="alert-red" style={{ marginTop: 12 }}>{error}</div>}
            <form onSubmit={handleLogin}>
              <div className="field"><label>Admin Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div className="field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              <button className="btn" type="submit" disabled={loading} style={{ width: '100%', marginTop: 16 }}>{loading ? 'Verifying...' : 'Unlock Admin Panel'}</button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  const allUsers = Object.values(users);
  const filteredUsers = allUsers.filter((u) => !userSearch || u.email.includes(userSearch.toLowerCase()) || (u.name || '').toLowerCase().includes(userSearch.toLowerCase()));
  const detailUser = users[detailEmail];
  const openOrdersCount = orders.filter((o) => o.result === 'OPEN').length;

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="logo"><span className="logo-badge">W</span><div>WeeX<div style={{ fontSize: 9, color: 'var(--muted)' }}>ADMIN PANEL</div></div></div>
        <div className="side-nav">
          <button className={`side-btn ${tab === 'dash' ? 'active' : ''}`} onClick={() => { setTab('dash'); setDetailEmail(''); }}>
            DASHBOARD {notifs.length > 0 && <span className="notif-badge">{notifs.length}</span>}
          </button>
          <button className={`side-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => { setTab('orders'); setDetailEmail(''); }}>
            ORDERS {openOrdersCount > 0 && <span className="notif-badge">{openOrdersCount}</span>}
          </button>
          <button className={`side-btn ${tab === 'deposits' ? 'active' : ''}`} onClick={() => { setTab('deposits'); setDetailEmail(''); }}>DEPOSITS</button>
          <button className={`side-btn ${tab === 'withdrawals' ? 'active' : ''}`} onClick={() => { setTab('withdrawals'); setDetailEmail(''); }}>WITHDRAWALS</button>
          <button className={`side-btn ${tab === 'users' ? 'active' : ''}`} onClick={() => { setTab('users'); setDetailEmail(''); }}>USERS</button>
          <button className={`side-btn ${tab === 'chat' ? 'active' : ''}`} onClick={() => { setTab('chat'); setDetailEmail(''); }}>CHAT</button>
        </div>
        <div className="admin-footer">
          <div style={{ fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{authedEmail}</div>
          <button className="btn-ghost" onClick={loadAll}>↻ Sync Cloud</button>
          <button className="btn-ghost" onClick={() => { sessionStorage.removeItem('weex_admin_authed'); setAuthedEmail(''); }}>Sign Out</button>
        </div>
      </aside>

      <main className="admin-main">
        {assignModalDep && (
          <div className="modal-backdrop">
            <div className="modal-card">
              <div className="modal-head"><h3>Assign Account — {assignModalDep.uid}</h3><button className="btn-ghost" onClick={() => setAssignModalDep(null)}>✕</button></div>
              <div className="field"><label>Bank / Title</label><input value={asgTitle} onChange={(e) => setAsgTitle(e.target.value)} /></div>
              <div className="field"><label>Holder Name</label><input value={asgHolder} onChange={(e) => setAsgHolder(e.target.value)} /></div>
              <div className="field"><label>Number / Wallet / IBAN</label><input value={asgDetails} onChange={(e) => setAsgDetails(e.target.value)} /></div>
              <div className="modal-actions">
                <button className="btn-ghost" onClick={() => setAssignModalDep(null)}>Cancel</button>
                <button className="btn" onClick={submitAssignAccount}>Assign & Approve</button>
              </div>
            </div>
          </div>
        )}

        {tab === 'dash' && (
          <div>
            <h2 style={{ marginBottom: 14 }}>Admin Dashboard</h2>
            <div className="kpi-grid">
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Registered Clients</div><h2>{allUsers.length}</h2></div>
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Open Orders</div><h2 style={{ color: 'var(--lime)' }}>{openOrdersCount}</h2></div>
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Pending Deposits</div><h2 style={{ color: 'var(--green)' }}>{deposits.filter((d) => ['waiting_for_account', 'proof_submitted'].includes(d.status)).length}</h2></div>
              <div className="card"><div style={{ fontSize: 11, color: 'var(--muted)' }}>Pending Withdrawals</div><h2 style={{ color: 'var(--yellow)' }}>{withdrawals.filter((w) => w.status === 'pending').length}</h2></div>
            </div>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h4>Live Notifications ({notifs.length}) — Auto-syncs every 10s</h4>
                {notifs.length > 0 && <button className="btn-mini" onClick={clearNotifs}>Clear All</button>}
              </div>
              <div className="notif-list">
                {notifs.length ? notifs.slice(0, 40).map((n) => (
                  <div key={n.id} className="notif-item"><span>{n.text}</span><span style={{ color: 'var(--muted)' }}>{n.time}</span></div>
                )) : <div style={{ color: 'var(--muted)', fontSize: 13 }}>No notifications yet.</div>}
              </div>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="card table-wrap">
            <h3 style={{ marginBottom: 10 }}>Live & Historical Orders ({orders.length})</h3>
            <table>
              <thead><tr><th>Customer</th><th>Market</th><th>Dir</th><th>Amount</th><th>Rate</th><th>Result</th><th>P/L</th><th>Action</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.uid}</td><td>{o.pair}</td><td>{o.dir}</td><td>${o.amount}</td><td>{o.rate}%</td>
                    <td><span className={`pill ${o.result === 'WIN' ? 'pill-green' : o.result === 'LOSS' ? 'pill-red' : 'pill-yellow'}`}>{o.result}</span></td>
                    <td>{o.pnl}</td>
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

        {tab === 'deposits' && (
          <div>
            <div className="card" style={{ marginBottom: 14 }}>
              <h3 style={{ marginBottom: 10 }}>Add Merchant Payment Account</h3>
              <form onSubmit={addMerchant} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                <select value={mCountry} onChange={(e) => { setMCountry(e.target.value); setMMethod(PAYMENT_COUNTRIES[e.target.value].methods[0]); }}>
                  {Object.entries(PAYMENT_COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
                </select>
                <select value={mMethod} onChange={(e) => setMMethod(e.target.value)}>
                  {(PAYMENT_COUNTRIES[mCountry] || PAYMENT_COUNTRIES.GLOBAL).methods.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <input placeholder="Bank / Label" value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
                <input placeholder="Holder Name" value={mHolder} onChange={(e) => setMHolder(e.target.value)} />
                <input placeholder="Number / Wallet" value={mDetails} onChange={(e) => setMDetails(e.target.value)} required />
                <button className="btn" type="submit">+ Add</button>
              </form>
              <div style={{ marginTop: 12 }}>
                {merchants.map((m) => (
                  <div key={m.id} className="merchant-item">
                    <div><span className="pill pill-neutral">{m.country} · {m.method}</span> <strong>{m.title}</strong> ({m.holder}) — {m.details}</div>
                    <button className="btn-red" onClick={() => deleteMerchant(m.id)}>Delete</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="card table-wrap">
              <table>
                <thead><tr><th>Customer</th><th>Method</th><th>Amount</th><th>Proof</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {deposits.map((d) => (
                    <tr key={d.id}>
                      <td>{d.uid}</td><td>{d.country} · {d.method}</td><td>${d.amount}</td>
                      <td>{d.proof ? <img src={d.proof} className="proof-thumb" alt="" /> : (d.ref || '—')}</td>
                      <td><span className="pill pill-yellow">{d.status}</span></td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        {d.status === 'waiting_for_account' && <button className="btn-lime-sm" onClick={() => setAssignModalDep(d)}>Assign Acc</button>}
                        {['proof_submitted', 'pending'].includes(d.status) && <button className="btn-green" onClick={() => handleDepositAction(d, 'verified')}>Mark Paid</button>}
                        {['waiting_for_account', 'unpaid', 'proof_submitted', 'pending'].includes(d.status) && <button className="btn-red" onClick={() => handleDepositAction(d, 'rejected')}>Reject</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'withdrawals' && (
          <div className="card table-wrap">
            <table>
              <thead><tr><th>Customer</th><th>Amount</th><th>Status</th><th>Reason</th><th>Action</th></tr></thead>
              <tbody>
                {withdrawals.map((w) => (
                  <tr key={w.id}>
                    <td>{w.uid}</td><td>${w.amount}</td>
                    <td><span className={`pill ${w.status === 'approved' ? 'pill-green' : w.status === 'rejected' ? 'pill-red' : 'pill-yellow'}`}>{w.status}</span></td>
                    <td>{w.reason}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      {w.status === 'pending' && (
                        <>
                          <button className="btn-green" onClick={() => handleWdAction(w, 'approved')}>Approve</button>
                          <button className="btn-red" onClick={() => handleWdAction(w, 'rejected')}>Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'users' && !detailUser && (
          <div className="card table-wrap">
            <input placeholder="Search clients..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} style={{ marginBottom: 12, maxWidth: 320 }} />
            <table>
              <thead><tr><th>Client</th><th>Joined</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.email}>
                    <td><strong>{u.name}</strong><div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.email}</div></td>
                    <td>{fmtDate(u.joinedAt)}</td>
                    <td style={{ color: 'var(--lime)', fontWeight: 700 }}>${Number(u.balance || 0).toFixed(2)}</td>
                    <td><span className={`pill ${u.isFrozen ? 'pill-red' : 'pill-green'}`}>{u.isFrozen ? 'Frozen' : 'Active'}</span></td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-amber-sm" onClick={() => { setDetailEmail(u.email); setCreditVal(String(u.credit ?? 100)); setPlanVal(u.plan || ''); }}>👁 VIEW</button>
                      <button className="btn-mini" onClick={() => updateUserField(u, { isFrozen: !u.isFrozen })}>{u.isFrozen ? 'Unfreeze' : 'Freeze'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'users' && detailUser && (
          <div>
            <button className="btn-ghost" onClick={() => setDetailEmail('')} style={{ marginBottom: 12 }}>← Back to Users</button>
            <div className="card">
              <h3>User: {detailUser.name} ({detailUser.email})</h3>
              <div className="ud-controls-grid">
                <div className="ud-toggle-card"><strong>Account Active</strong><label className="switch"><input type="checkbox" checked={!detailUser.isFrozen} onChange={(e) => updateUserField(detailUser, { isFrozen: !e.target.checked })} /><span className="slider" /></label></div>
                <div className="ud-toggle-card"><strong>Trading Allowed</strong><label className="switch"><input type="checkbox" checked={!detailUser.tradingDisabled} onChange={(e) => updateUserField(detailUser, { tradingDisabled: !e.target.checked })} /><span className="slider" /></label></div>
                <div className="ud-toggle-card"><strong>Withdraw Allowed</strong><label className="switch"><input type="checkbox" checked={!detailUser.withdrawRestricted} onChange={(e) => updateUserField(detailUser, { withdrawRestricted: !e.target.checked })} /><span className="slider" /></label></div>
              </div>
              <div className="ud-fin-grid">
                <div className="ud-fin-card">
                  <div>Balance: <strong>${Number(detailUser.balance || 0).toFixed(2)}</strong></div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <input type="number" placeholder="New balance" value={finVal} onChange={(e) => setFinVal(e.target.value)} />
                    <button className="btn" onClick={() => { updateUserField(detailUser, { balance: +(parseFloat(finVal) || 0).toFixed(2) }); setFinVal(''); }}>SET</button>
                  </div>
                </div>
                <div className="ud-fin-card">
                  <div>Credit Score: <strong>{detailUser.credit ?? 100}</strong></div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <input type="number" value={creditVal} onChange={(e) => setCreditVal(e.target.value)} />
                    <button className="btn" onClick={() => updateUserField(detailUser, { credit: parseInt(creditVal, 10) || 100 })}>SET</button>
                  </div>
                </div>
                <div className="ud-fin-card">
                  <div>Plan: <strong>{detailUser.plan || 'Starter'}</strong></div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <input type="text" value={planVal} onChange={(e) => setPlanVal(e.target.value)} />
                    <button className="btn" onClick={() => updateUserField(detailUser, { plan: planVal })}>SET</button>
                  </div>
                </div>
                <div className="ud-fin-card">
                  <div>Reset Password</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <input type="text" placeholder="New password" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
                    <button className="btn" onClick={() => { if (newPass.length >= 6) { updateUserField(detailUser, { pass: newPass }); setNewPass(''); alert('Password updated'); } }}>RESET</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'chat' && (
          <div className="admin-chat-grid">
            <div className="card">
              {allUsers.map((u) => (
                <div key={u.email} className={`td-pair-row ${chatUid === u.email ? 'active' : ''}`} onClick={() => setChatUid(u.email)}>
                  <div><strong style={{ fontSize: 12 }}>{u.name}</strong><div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.email}</div></div>
                </div>
              ))}
            </div>
            <div className="card">
              <h4 style={{ marginBottom: 8 }}>{chatUid || 'Select a customer'}</h4>
              <div className="chat-box">
                {(chats[chatUid] || []).map((m, i) => (
                  <div key={i} className={`msg ${m.sender === 'admin' ? 'msg-user' : 'msg-admin'}`}>
                    {m.photo && <img src={m.photo} style={{ maxWidth: 200, borderRadius: 8, display: 'block', marginBottom: 4 }} alt="" />}
                    {m.text && <div>{m.text}</div>}
                    <div style={{ fontSize: 10, opacity: 0.7 }}>{m.ts}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={sendAdminChat} style={{ display: 'flex', gap: 8 }}>
                <input value={chatReply} onChange={(e) => setChatReply(e.target.value)} placeholder="Write reply..." />
                <button className="btn" type="submit">Reply</button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
