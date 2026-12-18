/**
 * Shared reusable components & hooks for all admin content manager modules.
 * - useCountries      (cached, single fetch per session)
 * - useDestinations   (filtered by country_id)
 * - CountrySelect / DestinationSelect / CountryFilterBar
 * - ActiveToggle, SkeletonRow, ErrorBanner, TableActions
 * - SlidePanel, Field, SaveButton, FormMessage
 */
import { useState, useEffect, useRef } from 'react';
import { adminGet, adminUpload } from '../../../config/api';

/* ── Module-level country cache (shared across all manager instances) ─── */
let _countriesCache = null;
let _countriesPromise = null;

export function invalidateCountriesCache() {
  _countriesCache = null;
  _countriesPromise = null;
}

function fetchCountriesOnce() {
  if (_countriesCache) return Promise.resolve(_countriesCache);
  if (_countriesPromise) return _countriesPromise;
  _countriesPromise = adminGet('/api/admin/countries')
    .then(data => {
      _countriesCache = Array.isArray(data) ? data : (data?.data ?? []);
      return _countriesCache;
    })
    .catch(() => {
      _countriesPromise = null; // allow retry on next mount
      return [];
    });
  return _countriesPromise;
}

/* ── useCountries — returns cached country list ───────────────────────── */
export function useCountries() {
  const [countries, setCountries] = useState(_countriesCache ?? []);
  const [loading,   setLoading]   = useState(!_countriesCache);

  useEffect(() => {
    if (_countriesCache) return; // already cached
    let alive = true;
    setLoading(true);
    fetchCountriesOnce().then(list => {
      if (alive) { setCountries(list); setLoading(false); }
    });
    return () => { alive = false; };
  }, []);

  return { countries, loading };
}

/* ── CountrySelect — dropdown fed by cached countries ────────────────── */
export function CountrySelect({ value, onChange, required = true }) {
  const { countries, loading } = useCountries();
  return (
    <select
      value={value}
      onChange={e => {
        const val = e.target.value;
        const selected = countries.find(c => String(c.id) === String(val));
        onChange(val, selected);
      }}
      required={required}
      style={{
        width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10,
        fontSize: '.88rem', outline: 'none', fontFamily: 'inherit',
        color: value ? '#0f172a' : '#94a3b8', boxSizing: 'border-box', background: '#fff',
      }}
    >
      <option value="">{loading ? 'Loading countries…' : '— Select Country —'}</option>
      {countries.map(c => (
        <option key={c.id} value={c.id}>
          {c.flag ? `${c.flag} ` : ''}{c.name}
        </option>
      ))}
    </select>
  );
}

/* ── CurrencySelect — re-exported from dedicated component ───────────── */
export { default as CurrencySelect } from './CurrencySelect';

/* ── useDestinations — fetches destinations for a given country_id ────── */
export function useDestinations(countryId) {
  const [destinations, setDestinations] = useState([]);
  const [loading,      setLoading]      = useState(false);
  const abortRef = useRef(null);

  useEffect(() => {
    if (!countryId) { setDestinations([]); return; }
    // Cancel any in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    adminGet(`/api/admin/destinations?country_id=${countryId}`)
      .then(data => {
        if (!controller.signal.aborted) {
          setDestinations(Array.isArray(data) ? data : (data?.data ?? []));
        }
      })
      .catch(() => { if (!controller.signal.aborted) setDestinations([]); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [countryId]);

  return { destinations, loading };
}

/* ── DestinationSelect — filtered by selected country ───────────────── */
export function DestinationSelect({ countryId, value, onChange, required = false }) {
  const { destinations, loading } = useDestinations(countryId);

  if (!countryId) {
    return (
      <div style={{
        fontSize: '.82rem', color: '#94a3b8', padding: '10px 12px',
        background: '#f8fafc', borderRadius: 10, border: '1.5px dashed #e2e8f0',
      }}>
        ← Select a country first
      </div>
    );
  }

  return (
    <select
      value={value}
      onChange={e => {
        const val = e.target.value;
        const selected = countries.find(c => String(c.id) === String(val));
        onChange(val, selected);
      }}
      required={required}
      style={{
        width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10,
        fontSize: '.88rem', outline: 'none', fontFamily: 'inherit',
        color: value ? '#0f172a' : '#94a3b8', boxSizing: 'border-box', background: '#fff',
      }}
    >
      <option value="">{loading ? 'Loading destinations…' : '— Select Destination —'}</option>
      {destinations.map(d => (
        <option key={d.id} value={d.id}>{d.name}</option>
      ))}
    </select>
  );
}

/* ── CountryFilterBar — search + country filter pill row ─────────────── */
export function CountryFilterBar({ search, onSearch, countryId, onCountry, onRefresh }) {
  const { countries } = useCountries();
  return (
    <div style={{
      background: '#fff', borderRadius: 14, padding: '12px 16px',
      boxShadow: '0 2px 8px rgba(0,0,0,.05)', display: 'flex', gap: 10, flexWrap: 'wrap',
    }}>
      <input
        value={search}
        onChange={e => onSearch(e.target.value)}
        placeholder="🔍 Search…"
        style={{
          flex: '1 1 180px', padding: '8px 12px', border: '1.5px solid #e2e8f0',
          borderRadius: 10, fontSize: '.85rem', outline: 'none', fontFamily: 'inherit',
        }}
      />
      <select
        value={countryId}
        onChange={e => onCountry(e.target.value)}
        style={{
          padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10,
          fontSize: '.85rem', outline: 'none', fontFamily: 'inherit',
          color: '#0f172a', background: '#fff', flex: '0 0 auto',
        }}
      >
        <option value="">🌍 All Countries</option>
        {countries.map(c => (
          <option key={c.id} value={String(c.id)}>
            {c.flag ? `${c.flag} ` : ''}{c.name}
          </option>
        ))}
      </select>
      <button
        onClick={onRefresh}
        style={{
          padding: '8px 16px', background: '#f97316', color: '#fff', border: 'none',
          borderRadius: 10, fontWeight: 700, cursor: 'pointer', fontSize: '.82rem', fontFamily: 'inherit',
        }}
      >↻</button>
    </div>
  );
}

/* ── ActiveToggle ─────────────────────────────────────────────────────── */
export function ActiveToggle({ active, onToggle }) {
  return (
    <button
      onClick={onToggle}
      title={active ? 'Click to deactivate' : 'Click to activate'}
      style={{
        background: active ? '#dcfce7' : '#f1f5f9',
        color: active ? '#16a34a' : '#94a3b8',
        border: 'none', borderRadius: 50, padding: '4px 12px',
        fontSize: '.72rem', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit',
        whiteSpace: 'nowrap',
      }}
    >
      {active ? '● Active' : '○ Inactive'}
    </button>
  );
}

/* ── SkeletonRow ─────────────────────────────────────────────────────── */
export function SkeletonRow({ cols = 5 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} style={{ padding: '14px 16px' }}>
          <div style={{ height: 13, background: '#f1f5f9', borderRadius: 6, animation: 'admPulse 1.4s ease infinite' }} />
        </td>
      ))}
    </tr>
  );
}

/* ── ErrorBanner ─────────────────────────────────────────────────────── */
export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;
  return (
    <div style={{
      background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 12,
      padding: '12px 18px', color: '#dc2626', fontSize: '.85rem',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
    }}>
      <span>⚠️ {error}</span>
      {onRetry && (
        <button onClick={onRetry} style={{
          background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8,
          padding: '5px 12px', cursor: 'pointer', fontSize: '.78rem', fontWeight: 700, flexShrink: 0,
        }}>Retry</button>
      )}
    </div>
  );
}

/* ── TableActions ────────────────────────────────────────────────────── */
export function TableActions({ onEdit, onDelete }) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <button onClick={onEdit} style={{
        padding: '5px 12px', background: '#dbeafe', color: '#2563eb', border: 'none',
        borderRadius: 8, fontSize: '.72rem', fontWeight: 700, cursor: 'pointer',
      }}>Edit</button>
      <button onClick={onDelete} style={{
        padding: '5px 10px', background: '#fee2e2', color: '#dc2626', border: 'none',
        borderRadius: 8, fontSize: '.72rem', fontWeight: 700, cursor: 'pointer',
      }}>✕</button>
    </div>
  );
}

/* ── SlidePanel ──────────────────────────────────────────────────────── */
export function SlidePanel({ title, sub, onClose, children }) {
  /* Close on Escape key */
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(15,23,42,.48)',
        backdropFilter: 'blur(3px)', zIndex: 300,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px 16px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: 'min(920px, 95vw)', maxHeight: '90vh',
          background: '#fff', borderRadius: 12,
          border: '1px solid #e5e7eb',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(15,23,42,.18)',
          animation: 'cmsModalIn .16s ease-out',
        }}
      >
        <style>{`
          @keyframes cmsModalIn { from { transform: translateY(8px) scale(.99); opacity: 0; } to { transform: none; opacity: 1; } }
          @keyframes admPulse   { 0%,100% { opacity: 1; } 50% { opacity: .4; } }
        `}</style>
        {/* Header */}
        <div style={{
          padding: '16px 24px', background: '#fff',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          borderBottom: '1px solid #e5e7eb', flexShrink: 0,
        }}>
          <div>
            {sub && <div style={{ fontSize: '.72rem', color: '#6b7280', fontWeight: 600, marginBottom: 2 }}>{sub}</div>}
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', letterSpacing: '-.01em' }}>{title}</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" style={{
            background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8,
            width: 32, height: 32, cursor: 'pointer', color: '#6b7280', fontSize: '1.15rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>×</button>
        </div>
        <div style={{ padding: '22px 24px', overflowY: 'auto', flex: 1, background: '#fff' }}>{children}</div>
      </div>
    </div>
  );
}

/* ── Field ───────────────────────────────────────────────────────────── */
export function Field({ label, required, children, hint }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{
        display: 'block', fontSize: '.78rem', fontWeight: 600, color: '#374151',
        marginBottom: 5,
      }}>
        {label}{required && <span style={{ color: '#dc2626', marginLeft: 3 }}>*</span>}
      </label>
      {children}
      {hint && <div style={{ fontSize: '.72rem', color: '#6b7280', marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

/* ── Shared style objects ─────────────────────────────────────────────── */
export const inputStyle = {
  width: '100%', padding: '8px 11px', border: '1px solid #d1d5db', borderRadius: 8,
  fontSize: '.86rem', outline: 'none', fontFamily: 'inherit', color: '#111827',
  background: '#fff', boxSizing: 'border-box', transition: 'border-color .15s',
};

export const selectStyle = { ...inputStyle };

/* ── SaveButton ───────────────────────────────────────────────────────── */
export function SaveButton({ saving, label = 'Save Changes' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 14, borderTop: '1px solid #e5e7eb', marginTop: 10 }}>
      <button type="submit" disabled={saving} style={{
        padding: '9px 22px',
        background: '#111827',
        border: '1px solid #111827', borderRadius: 8, color: '#fff', fontWeight: 600, fontSize: '.86rem',
        cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
        opacity: saving ? .65 : 1, transition: 'opacity .15s',
      }}>
        {saving ? 'Saving…' : label}
      </button>
    </div>
  );
}

/* ── FormMessage ─────────────────────────────────────────────────────── */
export function FormMessage({ msg }) {
  if (!msg) return null;
  const ok = msg.startsWith('✓');
  return (
    <div style={{
      fontSize: '.82rem', fontWeight: 600, padding: '10px 14px', borderRadius: 10,
      marginBottom: 12, background: ok ? '#dcfce7' : '#fee2e2',
      color: ok ? '#16a34a' : '#dc2626', border: `1px solid ${ok ? '#bbf7d0' : '#fca5a5'}`,
    }}>{msg}</div>
  );
}

/* ── EmptyState ──────────────────────────────────────────────────────── */
export function EmptyState({ icon = '📭', title = 'Nothing here yet', action, onAction }) {
  return (
    <tr>
      <td colSpan={99} style={{ padding: '56px 24px', textAlign: 'center', color: '#94a3b8' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>{icon}</div>
        <div style={{ fontWeight: 700, color: '#475569', marginBottom: action ? 14 : 0 }}>{title}</div>
        {action && onAction && (
          <button onClick={onAction} style={{
            background: 'none', border: 'none', color: '#f97316',
            fontWeight: 700, cursor: 'pointer', fontSize: '.88rem',
          }}>{action}</button>
        )}
      </td>
    </tr>
  );
}

/* ── safe — coerce null/undefined → '' for all controlled inputs ──────── */
export const safeStr = v => (v == null ? '' : String(v));

/** Sanitize an API object — replace all null string fields with '' */
export function sanitize(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, v === null ? '' : v])
  );
}

/* ── ImageUpload ──────────────────────────────────────────────────────── */
export function ImageUpload({ value, onChange }) {
  const safeVal = safeStr(value);
  const [uploading, setUploading] = useState(false);
  const [error,     setError]    = useState('');
  const fileRef = useRef(null);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const result = await adminUpload(file);
      onChange(result.url || result.path || '');
      setError('');
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('404') || msg.includes('Upload failed 404')) {
        setError('Image upload endpoint (/api/admin/upload) is not configured on the server.');
      } else {
        setError(msg || 'Upload failed');
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div>
      <label style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
        padding: '16px', border: '1px dashed #d1d5db', borderRadius: 8,
        cursor: uploading ? 'not-allowed' : 'pointer',
        background: '#f9fafb', color: '#374151', fontSize: '.84rem', fontWeight: 600,
      }}>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
          disabled={uploading} onChange={handleFile} />
        {uploading ? (
          <span style={{ color: '#6b7280' }}>Uploading…</span>
        ) : (
          <>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span>Click to upload image</span>
            <span style={{ fontSize: '.72rem', fontWeight: 400, color: '#6b7280' }}>PNG, JPG, WEBP</span>
          </>
        )}
      </label>

      {/* Error */}
      {error && (
        <div style={{ marginTop: 6, fontSize: '.76rem', color: '#b91c1c', fontWeight: 500,
          background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '6px 10px' }}>
          {error}
        </div>
      )}

      {/* Preview */}
      {safeVal && (
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12, padding: 8, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
          <img src={safeVal} alt="preview"
            style={{ width: 88, height: 56, objectFit: 'cover', borderRadius: 6, display: 'block', flexShrink: 0 }}
            onError={e => { e.target.style.display = 'none'; }} />
          <div style={{ flex: 1, minWidth: 0, fontSize: '.76rem', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {safeVal}
          </div>
          <button type="button" onClick={() => onChange('')}
            style={{
              background: '#fff', color: '#374151', border: '1px solid #d1d5db',
              borderRadius: 6, padding: '5px 10px', cursor: 'pointer',
              fontSize: '.75rem', fontWeight: 600, fontFamily: 'inherit', flexShrink: 0,
            }}>Remove</button>
        </div>
      )}
    </div>
  );
}

/* ── SectionHeading — clean section divider inside modals ─────────────── */
export function SectionHeading({ title }) {
  return (
    <div style={{
      margin: '20px 0 12px', paddingBottom: 6,
      borderBottom: '1px solid #e5e7eb',
      fontSize: '.75rem', fontWeight: 700, color: '#6b7280',
      textTransform: 'uppercase', letterSpacing: '.06em',
    }}>
      {title}
    </div>
  );
}

/* ── RepeaterList — structured row builder ────────────────────────────── */
export function RepeaterList({ items = [], onChange, fields, addLabel = '+ Add Row', emptyItem }) {
  const list = Array.isArray(items) ? items : [];

  const updateRow = (idx, key, val) => {
    const next = list.map((row, i) => (i === idx ? { ...row, [key]: val } : row));
    onChange(next);
  };

  const removeRow = idx => {
    onChange(list.filter((_, i) => i !== idx));
  };

  const addRow = () => {
    const base = typeof emptyItem === 'function' ? emptyItem(list.length) : { ...emptyItem };
    onChange([...list, base]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {list.map((row, idx) => (
        <div key={row.id || idx} style={{
          display: 'flex', gap: 8, alignItems: 'flex-start',
          background: '#f9fafb', padding: 8, borderRadius: 8, border: '1px solid #e5e7eb',
        }}>
          <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {fields.map(f => (
              <div key={f.key} style={{
                flex: f.width ? `0 0 ${f.width}` : '1 1 150px',
                display: 'flex', alignItems: 'center', position: 'relative',
              }}>
                {f.prefix && (
                  <span style={{
                    position: 'absolute', left: 9, fontSize: '.76rem',
                    fontWeight: 600, color: '#6b7280', pointerEvents: 'none',
                  }}>{f.prefix}</span>
                )}
                {f.multiline ? (
                  <textarea
                    value={safeStr(row[f.key])}
                    onChange={e => updateRow(idx, f.key, e.target.value)}
                    placeholder={f.placeholder}
                    style={{
                      ...inputStyle, padding: '7px 10px', fontSize: '.83rem',
                      minHeight: 38, resize: 'vertical',
                    }}
                  />
                ) : (
                  <input
                    type={f.type || 'text'}
                    step={f.type === 'number' ? '0.01' : undefined}
                    value={safeStr(row[f.key])}
                    onChange={e => updateRow(idx, f.key, e.target.value)}
                    placeholder={f.placeholder}
                    style={{
                      ...inputStyle,
                      padding: f.prefix ? '7px 10px 7px 26px' : '7px 10px',
                      fontSize: '.83rem',
                    }}
                  />
                )}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => removeRow(idx)} title="Remove"
            style={{
              background: '#fff', color: '#6b7280', border: '1px solid #e5e7eb', borderRadius: 6,
              width: 30, height: 32, cursor: 'pointer', fontWeight: 600, fontSize: '.9rem', flexShrink: 0,
            }}>×</button>
        </div>
      ))}
      <button type="button" onClick={addRow}
        style={{
          alignSelf: 'flex-start', padding: '6px 12px', background: '#f9fafb',
          color: '#374151', border: '1px solid #d1d5db', borderRadius: 6,
          fontSize: '.78rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
        }}>{addLabel}</button>
    </div>
  );
}

/* ── StringListInput — point-by-point string list with + Add button ──── */
export function StringListInput({ items = [], onChange, placeholder = 'Enter item…', addLabel = '+ Add Item' }) {
  const list = Array.isArray(items) ? items : [];

  const updateItem = (idx, val) => {
    onChange(list.map((item, i) => (i === idx ? val : item)));
  };

  const removeItem = idx => {
    onChange(list.filter((_, i) => i !== idx));
  };

  const addItem = () => {
    onChange([...list, '']);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {list.map((val, idx) => (
        <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            type="text"
            value={safeStr(val)}
            onChange={e => updateItem(idx, e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addItem();
              }
            }}
            placeholder={placeholder}
            style={{ ...inputStyle, padding: '7px 10px', fontSize: '.84rem' }}
          />
          <button type="button" onClick={() => removeItem(idx)} title="Remove"
            style={{
              background: '#fff', color: '#6b7280', border: '1px solid #e5e7eb', borderRadius: 6,
              width: 30, height: 32, cursor: 'pointer', fontWeight: 600, fontSize: '.9rem', flexShrink: 0,
            }}>×</button>
        </div>
      ))}
      <button type="button" onClick={addItem}
        style={{
          alignSelf: 'flex-start', padding: '6px 12px', background: '#f9fafb',
          color: '#374151', border: '1px solid #d1d5db', borderRadius: 6,
          fontSize: '.78rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
        }}>{addLabel}</button>
    </div>
  );
}

/* ── parseCSV — shared CSV parser for bulk imports ────────────────────── */
export function parseCSV(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const vals = []; let cur = ''; let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; }
      else if (ch === ',' && !inQ) { vals.push(cur); cur = ''; }
      else { cur += ch; }
    }
    vals.push(cur);
    return Object.fromEntries(headers.map((h, i) => [h, (vals[i] ?? '').trim()]));
  });
}
