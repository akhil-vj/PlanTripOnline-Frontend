import { CURRENCIES } from '../../../context/CurrencyContext';

export default function CurrencySelect({ value = 'USD', onChange, required = true }) {
  const priority = CURRENCIES.filter(c => c.priority);
  const others = CURRENCIES.filter(c => !c.priority);
  return (
    <select
      value={value || 'USD'}
      onChange={e => onChange(e.target.value)}
      required={required}
      style={{
        width: '100%',
        padding: '9px 12px',
        border: '1.5px solid #e2e8f0',
        borderRadius: 10,
        fontSize: '.88rem',
        outline: 'none',
        fontFamily: 'inherit',
        color: '#0f172a',
        boxSizing: 'border-box',
        background: '#fff',
        fontWeight: 600,
      }}
    >
      <optgroup label="Priority Currencies">
        {priority.map(c => (
          <option key={c.code} value={c.code}>
            {c.code} ({c.symbol}) — {c.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Other Currencies">
        {others.map(c => (
          <option key={c.code} value={c.code}>
            {c.code} ({c.symbol}) — {c.name}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
