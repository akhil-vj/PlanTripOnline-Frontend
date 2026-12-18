import { useState } from 'react';
import {
  useCurrency,
  CURRENCIES,
  BASE_CURRENCIES,
  DEFAULT_CURRENCY_MATRIX,
} from '../../context/CurrencyContext';

const BASE_META = {
  THB: { flag: '🇹🇭', country: 'Thailand', label: 'Thailand Base (THB ฿)' },
  MYR: { flag: '🇲🇾', country: 'Malaysia', label: 'Malaysia Base (MYR RM)' },
  INR: { flag: '🇮🇳', country: 'India',    label: 'India Base (INR ₹)' },
  USD: { flag: '💵', country: 'Global',   label: 'Global Base (USD $)' },
};

function matrixToDraft(matrix) {
  const out = {};
  BASE_CURRENCIES.forEach(base => {
    out[base] = {};
    CURRENCIES.forEach(target => {
      const val = matrix?.[base]?.[target.code] ?? DEFAULT_CURRENCY_MATRIX[base]?.[target.code] ?? 1;
      out[base][target.code] = String(val);
    });
  });
  return out;
}

export default function CurrencySettings() {
  const { ratesMatrix, updateRatesMatrix } = useCurrency();
  const [activeBase, setActiveBase] = useState('THB');
  const [draft, setDraft] = useState(() => matrixToDraft(ratesMatrix));
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [dirty, setDirty] = useState(false);

  const priorityList = CURRENCIES.filter(c => c.priority);
  const otherList = CURRENCIES.filter(c => !c.priority);

  const handleChange = (base, targetCode, value) => {
    setSavedMsg('');
    setErrorMsg('');
    setDirty(true);
    setDraft(prev => ({
      ...prev,
      [base]: {
        ...prev[base],
        [targetCode]: value,
      },
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');

    for (const base of BASE_CURRENCIES) {
      for (const target of CURRENCIES) {
        if (target.code === base) continue;
        const num = parseFloat(draft[base]?.[target.code]);
        if (!Number.isFinite(num) || num <= 0) {
          setErrorMsg(`Please enter a valid positive rate for 1 ${base} → ${target.code} (${target.name}).`);
          setActiveBase(base);
          return;
        }
      }
    }

    const updated = updateRatesMatrix(draft);
    setDraft(matrixToDraft(updated));
    setDirty(false);
    setSavedMsg('Conversion rates saved.');
  };

  const handleReset = () => {
    setDraft(matrixToDraft(DEFAULT_CURRENCY_MATRIX));
    updateRatesMatrix(DEFAULT_CURRENCY_MATRIX);
    setErrorMsg('');
    setDirty(false);
    setSavedMsg('Rates reset to defaults.');
  };

  const cardStyle = {
    background: '#fff',
    borderRadius: 14,
    border: '1px solid #e2e8f0',
    padding: '18px 20px',
    marginBottom: 16,
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
  };

  const renderRateRow = (target) => {
    const isSelf = target.code === activeBase;
    const currentVal = draft[activeBase]?.[target.code] ?? '';
    return (
      <div
        key={`${activeBase}-${target.code}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '10px 12px',
          borderRadius: 10,
          background: isSelf ? '#f8fafc' : '#fff',
          border: isSelf ? '1px dashed #cbd5e1' : '1px solid #e2e8f0',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 40,
                padding: '2px 7px',
                borderRadius: 6,
                background: isSelf ? '#e2e8f0' : (target.priority ? '#fff7ed' : '#f1f5f9'),
                color: isSelf ? '#475569' : (target.priority ? '#ea580c' : '#475569'),
                fontWeight: 800,
                fontSize: '0.76rem',
              }}
            >
              {target.code}
            </span>
            <strong style={{ color: '#0f172a', fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {target.name}
            </strong>
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 3 }}>
            {isSelf
              ? `Base (${BASE_META[activeBase].country})`
              : `1 ${activeBase} = ${currentVal || '—'} ${target.code}`}
          </div>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          width: 138,
          flexShrink: 0,
          border: '1.5px solid #e2e8f0',
          borderRadius: 8,
          background: isSelf ? '#f1f5f9' : '#fff',
          overflow: 'hidden',
        }}>
          <input
            type="number"
            step="0.000001"
            min="0.000001"
            value={isSelf ? '1' : currentVal}
            disabled={isSelf}
            onChange={(e) => handleChange(activeBase, target.code, e.target.value)}
            aria-label={`Rate from 1 ${activeBase} to ${target.code}`}
            style={{
              width: '100%',
              padding: '7px 6px 7px 10px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 700,
              color: isSelf ? '#64748b' : '#0f172a',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          <span style={{
            padding: '0 9px 0 4px',
            fontSize: '0.72rem',
            fontWeight: 700,
            color: '#64748b',
            userSelect: 'none',
          }}>
            {target.code}
          </span>
        </div>
      </div>
    );
  };

  return (
    <form onSubmit={handleSave} style={{ maxWidth: 960 }}>
      {/* Top Header with Simple Action Buttons */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 16,
        flexWrap: 'wrap',
        marginBottom: 18,
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#0f172a' }}>
            Currency Conversion Settings
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.86rem' }}>
            Set direct conversion rates for each country&apos;s base currency.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {dirty && (
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#d97706' }}>
              Unsaved
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#fff',
              color: '#475569',
              fontWeight: 600,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            Reset to Defaults
          </button>
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              background: '#ea580c',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            Save Conversion Rates
          </button>
        </div>
      </div>

      {/* Country Base Currency Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10, marginBottom: 16 }}>
        {BASE_CURRENCIES.map(base => {
          const meta = BASE_META[base];
          const isActive = activeBase === base;
          return (
            <button
              key={base}
              type="button"
              onClick={() => { setActiveBase(base); setSavedMsg(''); setErrorMsg(''); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                border: isActive ? '2px solid #ea580c' : '1px solid #e2e8f0',
                background: isActive ? '#fff7ed' : '#fff',
                color: isActive ? '#9a3412' : '#334155',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{meta.flag}</span>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{base}</div>
                <div style={{ fontSize: '0.73rem', opacity: 0.85 }}>{meta.country}</div>
              </div>
            </button>
          );
        })}
      </div>

      {savedMsg && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          color: '#166534',
          fontWeight: 600,
          fontSize: '0.86rem',
          marginBottom: 14,
        }}>
          ✓ {savedMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          fontWeight: 600,
          fontSize: '0.86rem',
          marginBottom: 14,
        }}>
          {errorMsg}
        </div>
      )}

      <div style={cardStyle}>
        <h3 style={{ margin: '0 0 12px', fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>
          {BASE_META[activeBase].flag} {BASE_META[activeBase].label} — Priority Currencies
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 10 }}>
          {priorityList.map(renderRateRow)}
        </div>
      </div>

      <div style={cardStyle}>
        <h3 style={{ margin: '0 0 12px', fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>
          {BASE_META[activeBase].flag} {BASE_META[activeBase].label} — Additional Customer Currencies
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 10 }}>
          {otherList.map(renderRateRow)}
        </div>
      </div>
    </form>
  );
}
