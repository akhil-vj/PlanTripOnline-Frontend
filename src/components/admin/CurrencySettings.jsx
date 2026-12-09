import { useState } from 'react';
import {
  useCurrency,
  CURRENCIES,
  DEFAULT_CURRENCY_RATES,
  convertCurrencyAmount,
  formatCurrencyAmount,
} from '../../context/CurrencyContext';

export default function CurrencySettings() {
  const { rates, updateRates } = useCurrency();
  const [draft, setDraft] = useState(() => {
    const init = {};
    CURRENCIES.forEach(c => {
      init[c.code] = String(rates[c.code] ?? DEFAULT_CURRENCY_RATES[c.code] ?? 1);
    });
    return init;
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Live preview calculator
  const [previewAmount, setPreviewAmount] = useState('100');
  const [previewFrom, setPreviewFrom] = useState('USD');
  const [previewTo, setPreviewTo] = useState('INR');

  const priorityList = CURRENCIES.filter(c => c.priority);
  const otherList = CURRENCIES.filter(c => !c.priority);

  const handleChange = (code, value) => {
    setSavedMsg('');
    setErrorMsg('');
    setDraft(prev => ({ ...prev, [code]: value }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');

    for (const c of CURRENCIES) {
      if (c.code === 'USD') continue;
      const num = parseFloat(draft[c.code]);
      if (!Number.isFinite(num) || num <= 0) {
        setErrorMsg(`Please enter a valid positive rate for ${c.code} (${c.name}).`);
        return;
      }
    }

    const updated = updateRates(draft);
    const synced = {};
    CURRENCIES.forEach(c => {
      synced[c.code] = String(updated[c.code]);
    });
    setDraft(synced);
    setSavedMsg('Conversion rates saved! All prices across the website now use these rates.');
  };

  const handleReset = () => {
    const reset = {};
    CURRENCIES.forEach(c => {
      reset[c.code] = String(DEFAULT_CURRENCY_RATES[c.code]);
    });
    setDraft(reset);
    updateRates(DEFAULT_CURRENCY_RATES);
    setErrorMsg('');
    setSavedMsg('Conversion rates reset to default values.');
  };

  // Build numeric draft rates for live preview
  const previewRates = { USD: 1 };
  CURRENCIES.forEach(c => {
    const val = parseFloat(draft[c.code]);
    previewRates[c.code] = Number.isFinite(val) && val > 0 ? val : (DEFAULT_CURRENCY_RATES[c.code] || 1);
  });
  const previewConverted = convertCurrencyAmount(
    parseFloat(previewAmount) || 0,
    previewFrom,
    previewTo,
    previewRates
  );

  const cardStyle = {
    background: '#fff',
    borderRadius: 16,
    border: '1px solid #e2e8f0',
    padding: 24,
    marginBottom: 20,
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1.5px solid #e2e8f0',
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const renderRateRow = (c) => (
    <div
      key={c.code}
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 160px',
        alignItems: 'center',
        gap: 16,
        padding: '12px 14px',
        borderRadius: 12,
        background: c.code === 'USD' ? '#f8fafc' : '#fff',
        border: '1px solid #e2e8f0',
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 42,
              padding: '3px 8px',
              borderRadius: 8,
              background: c.priority ? '#fff7ed' : '#f1f5f9',
              color: c.priority ? '#ea580c' : '#475569',
              fontWeight: 800,
              fontSize: '0.8rem',
            }}
          >
            {c.code}
          </span>
          <strong style={{ color: '#0f172a', fontSize: '0.95rem' }}>{c.name}</strong>
          <span style={{ color: '#64748b', fontSize: '0.85rem' }}>({c.symbol})</span>
        </div>
        <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 4 }}>
          {c.code === 'USD'
            ? 'Base reference currency (always 1.00)'
            : `1 USD = ${draft[c.code] || '—'} ${c.code}`}
        </div>
      </div>

      <div>
        <input
          type="number"
          step="0.0001"
          min="0.0001"
          value={draft[c.code]}
          disabled={c.code === 'USD'}
          onChange={(e) => handleChange(c.code, e.target.value)}
          style={{
            ...inputStyle,
            background: c.code === 'USD' ? '#f1f5f9' : '#fff',
            color: c.code === 'USD' ? '#64748b' : '#0f172a',
          }}
        />
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 920 }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
          Currency Conversion Settings
        </h2>
        <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
          Configure exchange rates relative to <strong>1 USD</strong>. Admins can enter prices in any currency, and customers will see and pay the converted rate in their chosen currency.
        </p>
      </div>

      {savedMsg && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 12,
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          color: '#166534',
          fontWeight: 600,
          fontSize: '0.9rem',
          marginBottom: 16,
        }}>
          ✓ {savedMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 12,
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          fontWeight: 600,
          fontSize: '0.9rem',
          marginBottom: 16,
        }}>
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave}>
        <div style={cardStyle}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            Priority Currencies (Admin Entry & Top Customer Options)
          </h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {priorityList.map(renderRateRow)}
          </div>
        </div>

        <div style={cardStyle}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            Additional Customer Display & Payment Currencies
          </h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {otherList.map(renderRateRow)}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '11px 18px',
              borderRadius: 10,
              border: '1.5px solid #cbd5e1',
              background: '#fff',
              color: '#475569',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reset to Defaults
          </button>
          <button
            type="submit"
            style={{
              padding: '11px 24px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #f97316, #ea580c)',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(234, 88, 12, 0.25)',
            }}
          >
            Save Conversion Rates
          </button>
        </div>
      </form>

      {/* Live Conversion Preview */}
      <div style={cardStyle}>
        <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
          Live Conversion Preview
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 130px 130px 1fr', gap: 12, alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: 6 }}>
              Package Price
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={previewAmount}
              onChange={(e) => setPreviewAmount(e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: 6 }}>
              Entered In
            </label>
            <select value={previewFrom} onChange={(e) => setPreviewFrom(e.target.value)} style={inputStyle}>
              {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: 6 }}>
              Customer Sees
            </label>
            <select value={previewTo} onChange={(e) => setPreviewTo(e.target.value)} style={inputStyle}>
              {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </div>
          <div style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: '#f8fafc',
            border: '1.5px solid #e2e8f0',
            fontWeight: 800,
            fontSize: '1.05rem',
            color: '#0f172a',
          }}>
            = {formatCurrencyAmount(previewConverted, previewTo)} <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>({previewTo})</span>
          </div>
        </div>
      </div>
    </div>
  );
}
