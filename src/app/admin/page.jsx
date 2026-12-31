'use client';

import { useState } from 'react';

export default function AdminGatePage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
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
      window.location.href = '/terminal.html#admin';
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  }

  return (
    <section>
      <div className="topbar">
        <div className="logo">
          <span className="logo-badge">W</span>
          <span>WeeX ADMIN</span>
        </div>
      </div>
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 'calc(100vh - 60px)', padding: '20px' }}>
        <div className="auth-box">
          <h2>Admin Login</h2>
          <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '4px' }}>
            Server-verified restricted access.
          </p>
          {error && <div className="alert-red" style={{ marginTop: '12px' }}>{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="adm-email">Admin Email</label>
              <input
                id="adm-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="adm-pass">Password</label>
              <input
                id="adm-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </div>
            <button className="btn" type="submit" disabled={loading} style={{ width: '100%', marginTop: '16px' }}>
              {loading ? 'Verifying...' : 'Unlock Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
