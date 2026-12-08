import { useEffect, useState } from 'react';
import { createLink, listLinks, shortUrlFor } from './api';

// navigator.clipboard only exists in secure contexts (HTTPS or localhost).
// The app is often served over plain HTTP on a LAN address, so fall back
// to the legacy copy command, which works there.
function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  return ok ? Promise.resolve() : Promise.reject(new Error('copy command failed'));
}

function CopyButton({ text }) {
  const [status, setStatus] = useState('idle');

  async function copy() {
    try {
      await copyText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    setTimeout(() => setStatus('idle'), 1500);
  }

  const label = status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : 'Copy';

  return (
    <button type="button" className="btn-ghost" onClick={copy} aria-label={`Copy ${text}`}>
      {label}
    </button>
  );
}

export default function App() {
  const [url, setUrl] = useState('');
  const [links, setLinks] = useState([]);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      setLinks(await listLinks());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createLink(url);
      setUrl('');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <header className="site-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">↗</span>
          <span className="brand-name">LinkForge</span>
        </div>
        <p className="tagline">Turn long URLs into short, trackable links.</p>
      </header>

      <main className="container">
        <section className="card">
          <h1 className="card-title">Shorten a link</h1>
          <form className="shorten-form" onSubmit={handleSubmit}>
            <label htmlFor="url-input" className="sr-only">URL to shorten</label>
            <input
              id="url-input"
              className="input"
              type="text"
              value={url}
              placeholder="https://example.com/a/long/path"
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Creating…' : 'Shorten'}
            </button>
          </form>

          {error && <p role="alert" className="alert">{error}</p>}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Your links</h2>
            <span className="count">{links.length} total</span>
          </div>

          {loading ? (
            <p className="muted">Loading links…</p>
          ) : links.length === 0 ? (
            <p className="muted empty">No links yet. Paste a URL above to create your first one.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Short link</th>
                    <th>Destination</th>
                    <th className="num">Clicks</th>
                    <th aria-hidden="true" />
                  </tr>
                </thead>
                <tbody>
                  {links.map((link) => {
                    const short = shortUrlFor(link.code);
                    return (
                      <tr key={link.code}>
                        <td>
                          <a className="short" href={short} target="_blank" rel="noreferrer">{short}</a>
                        </td>
                        <td className="dest" title={link.originalUrl}>{link.originalUrl}</td>
                        <td className="num">{link.clicks}</td>
                        <td className="actions">
                          <CopyButton text={short} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">LinkForge</footer>
    </div>
  );
}
