import { useState, useRef } from 'react';
import { useAdminList } from '../../../hooks/useAdminApi';
import { adminPost, adminPut, adminDelete } from '../../../config/api';
import {
  ActiveToggle, SkeletonRow, ErrorBanner, TableActions,
  SlidePanel, Field, inputStyle, SaveButton, FormMessage,
  CountrySelect, CountryFilterBar, DestinationSelect, ImageUpload, sanitize,
  SectionHeading, RepeaterList, StringListInput, parseCSV,
} from './ContentShared';
import CurrencySelect from './CurrencySelect';
import { getCountryDefaultCurrency, CURRENCY_MAP } from '../../../context/CurrencyContext';

const toList = val => Array.isArray(val) ? val : (typeof val === 'string' && val.trim() ? val.split('\n').map(s => s.trim()).filter(Boolean) : []);
const cleanList = arr => (Array.isArray(arr) ? arr.map(s => String(s).trim()).filter(Boolean) : []);

function initVehicleOptions(initial) {
  if (Array.isArray(initial.vehicle_options) && initial.vehicle_options.length) {
    return initial.vehicle_options.map(v => ({
      name: v.name || '',
      capacity: v.capacity || '',
      extra_price: v.extra_price ?? '',
    }));
  }
  if (Array.isArray(initial.vehicles)) {
    return initial.vehicles.map(v =>
      typeof v === 'string'
        ? { name: v, capacity: '', extra_price: '' }
        : { name: v.name || '', capacity: v.capacity || '', extra_price: v.extra_price ?? '' }
    );
  }
  if (typeof initial.vehicles === 'string' && initial.vehicles.trim()) {
    return initial.vehicles.split(',').map(s => s.trim()).filter(Boolean).map(name => ({
      name, capacity: '', extra_price: '',
    }));
  }
  return [];
}

function TransferForm({ initial = {}, onSave, saving, msg }) {
  const [d, setD] = useState({
    country_id: '', destination_id: '', slug: '', title: '', from_location: '', to_location: '',
    duration: '', currency: 'USD', price: '', child_price: '', image: '', description: '',
    is_active: true, is_featured: false,
    ...sanitize(initial),
    vehicle_options: initVehicleOptions(initial),
    features: toList(initial.features),
    pickup_points: toList(initial.pickup_points),
  });
  const set = k => e => setD(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = e => {
    e.preventDefault();
    const cleanedVehicles = (d.vehicle_options || [])
      .filter(v => v.name?.trim())
      .map(v => ({
        name: v.name.trim(),
        capacity: (v.capacity || '').trim(),
        extra_price: parseFloat(v.extra_price) || 0,
      }));
    const childPrice = d.child_price !== '' ? parseFloat(d.child_price) : null;
    onSave({
      ...d,
      price: parseFloat(d.price) || 0,
      child_price: Number.isFinite(childPrice) ? childPrice : null,
      vehicles: cleanedVehicles.map(v => v.name),
      vehicle_options: cleanedVehicles,
      features: cleanList(d.features),
      pickup_points: cleanList(d.pickup_points),
    });
  };
  return (
    <form onSubmit={submit}>
      <FormMessage msg={msg} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Country" required>
          <CountrySelect
            value={d.country_id}
            onChange={(v, c) => setD(p => ({
              ...p,
              country_id: v,
              destination_id: '',
              ...(!initial.id && c ? { currency: getCountryDefaultCurrency(c.name || c.slug) } : {}),
            }))}
          />
        </Field>
        <Field label="Destination City" hint="Which city is this transfer route in?">
          <DestinationSelect countryId={d.country_id} value={d.destination_id} onChange={v => setD(p => ({ ...p, destination_id: v }))} />
        </Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Title" required><input style={inputStyle} value={d.title} onChange={set('title')} required placeholder="Bangkok Airport to City" /></Field>
        <Field label="Slug" hint="Auto-generated if blank"><input style={inputStyle} value={d.slug} onChange={set('slug')} placeholder="bkk-airport-city" /></Field>
        <Field label="From Location" required><input style={inputStyle} value={d.from_location} onChange={set('from_location')} required placeholder="Suvarnabhumi Airport" /></Field>
        <Field label="To Location" required><input style={inputStyle} value={d.to_location} onChange={set('to_location')} required placeholder="Bangkok City Center" /></Field>
        <Field label="Duration"><input style={inputStyle} value={d.duration} onChange={set('duration')} placeholder="45-60 min" /></Field>
      </div>

      <SectionHeading title="Pricing" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <Field label="Currency" required>
          <CurrencySelect value={d.currency} onChange={v => setD(p => ({ ...p, currency: v }))} />
        </Field>
        <Field label={`Base Price / Adult (${d.currency || 'USD'})`} required><input style={inputStyle} type="number" step="0.01" min="0" value={d.price} onChange={set('price')} required placeholder="25" /></Field>
        <Field label={`Child Price (${d.currency || 'USD'})`} hint="Default: 50% of adult rate"><input style={inputStyle} type="number" step="0.01" min="0" value={d.child_price} onChange={set('child_price')} placeholder="12.50" /></Field>
      </div>

      <SectionHeading title="Vehicle Options" />
      <Field label="Vehicles, Capacity & Surcharge" hint="Extra price is added per person on top of Base Price">
        <RepeaterList
          items={d.vehicle_options}
          onChange={vehicle_options => setD(p => ({ ...p, vehicle_options }))}
          addLabel="+ Add Vehicle"
          emptyItem={{ name: '', capacity: '', extra_price: '' }}
          fields={[
            { key: 'name', placeholder: 'Sedan / SUV / Van' },
            { key: 'capacity', placeholder: '1–3 pax', width: '110px' },
            { key: 'extra_price', type: 'number', placeholder: '0', width: '96px', prefix: `+${CURRENCY_MAP[d.currency || 'USD']?.symbol || '$'}` },
          ]}
        />
      </Field>

      <SectionHeading title="Route Details & Media" />
      <Field label="Image">
        <ImageUpload value={d.image} onChange={url => setD(p => ({ ...p, image: url }))} />
      </Field>
      <Field label="Description">
        <textarea style={{ ...inputStyle, minHeight: 70, resize: 'vertical' }} value={d.description} onChange={set('description')} placeholder="Comfortable airport transfer with meet & greet service." />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Field label="Route Features" hint="Shown in Route Highlights card">
          <StringListInput
            items={d.features}
            onChange={features => setD(p => ({ ...p, features }))}
            placeholder="Private Air-conditioned Vehicle"
            addLabel="+ Add Feature"
          />
        </Field>
        <Field label="Custom Pick-up Points" hint="Optional — overrides default city pick-up dropdown">
          <StringListInput
            items={d.pickup_points}
            onChange={pickup_points => setD(p => ({ ...p, pickup_points }))}
            placeholder="Suvarnabhumi Airport (BKK)"
            addLabel="+ Add Pick-up Point"
          />
        </Field>
      </div>

      <div style={{ display: 'flex', gap: 20, margin: '14px 0' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '.85rem', fontWeight: 600 }}><input type="checkbox" checked={d.is_active} onChange={set('is_active')} /> Active</label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '.85rem', fontWeight: 600 }}><input type="checkbox" checked={d.is_featured} onChange={set('is_featured')} /> Featured</label>
      </div>
      <SaveButton saving={saving} label={initial.id ? 'Update Transfer' : 'Create Transfer'} />
    </form>
  );
}

export default function TransfersManager() {
  const { data, loading, error, refetch } = useAdminList('/api/admin/transfers', { per_page: 100 });
  const [panel,     setPanel]     = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [msg,       setMsg]       = useState('');
  const [search,    setSearch]    = useState('');
  const [countryId, setCountryId] = useState('');
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState('');
  const fileRef = useRef(null);

  const all = Array.isArray(data) ? data : (data?.data ?? []);
  const filtered = all.filter(t => {
    const matchCountry = !countryId || String(t.country_id) === countryId || String(t.country?.id) === countryId;
    const matchSearch  = !search.trim() || [t.title, t.from_location, t.to_location].join(' ').toLowerCase().includes(search.toLowerCase());
    return matchCountry && matchSearch;
  });

  async function handleSave(payload) {
    setSaving(true); setMsg('');
    try {
      if (panel.mode === 'edit') {
        await adminPut(`/api/admin/transfers/${panel.item.id}`, payload);
        setMsg('✓ Transfer updated!');
      } else {
        if (!payload.slug) payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await adminPost('/api/admin/transfers', payload);
        setMsg('✓ Transfer created!');
      }
      refetch(); setTimeout(() => setPanel(null), 900);
    } catch (e) { setMsg(`⚠️ ${e.message}`); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this transfer?')) return;
    try { await adminDelete(`/api/admin/transfers/${id}`); refetch(); } catch (e) { alert(e.message); }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setImporting(true); setImportMsg('');
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (!rows.length) { setImportMsg('⚠️ No data rows found in CSV'); setImporting(false); return; }
      let ok = 0, fail = 0;
      for (const row of rows) {
        try {
          const vehicles = row.vehicles ? row.vehicles.split('|').map(v => v.trim()).filter(Boolean) : [];
          const payload = {
            title: row.title || '', slug: row.slug || '',
            from_location: row.from_location || '', to_location: row.to_location || '',
            duration: row.duration || '', price: parseFloat(row.price) || 0,
            child_price: row.child_price ? (parseFloat(row.child_price) || null) : null,
            description: row.description || '', image: row.image || '',
            country_id: row.country_id || '', destination_id: row.destination_id || '',
            is_active: row.is_active !== 'false' && row.is_active !== '0',
            is_featured: row.is_featured === 'true' || row.is_featured === '1',
            vehicle_type: row.vehicle_type || '',
            vehicles,
            features: row.features ? row.features.split('|').filter(Boolean) : [],
            pickup_points: row.pickup_points ? row.pickup_points.split('|').filter(Boolean) : [],
          };
          if (!payload.slug && payload.title) payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          await adminPost('/api/admin/transfers', payload);
          ok++;
        } catch (_) { fail++; }
      }
      setImportMsg(`✓ Imported ${ok} transfer${ok !== 1 ? 's' : ''}${fail ? ` — ${fail} failed` : ''}`);
      refetch();
    } catch (err) {
      setImportMsg(`⚠️ ${err.message || 'Import failed'}`);
    } finally { setImporting(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`@keyframes admPulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 900, color: '#0f172a' }}>🚗 Transfers</h2>
          <p style={{ margin: '2px 0 0', fontSize: '.82rem', color: '#64748b' }}>{filtered.length} of {all.length} routes</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImport} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            title="CSV columns: title, slug, from_location, to_location, duration, price, description, image, country_id, destination_id, is_active, vehicle_type, features (pipe-separated)"
            style={{ padding: '10px 18px', background: importing ? '#e2e8f0' : '#fff', color: importing ? '#94a3b8' : '#0f172a', border: '1.5px solid #e2e8f0', borderRadius: 12, fontWeight: 700, fontSize: '.82rem', cursor: importing ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {importing ? '⏳ Importing…' : '📥 Import CSV'}
          </button>
          <button onClick={() => { setMsg(''); setPanel({ mode: 'create' }); }} style={{ background: 'linear-gradient(135deg,#f97316,#fb923c)', color: '#fff', border: 'none', borderRadius: 12, padding: '10px 20px', fontWeight: 800, fontSize: '.88rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(249,115,22,.3)' }}>+ Add Transfer</button>
        </div>
      </div>
      {importMsg && (
        <div style={{ padding: '10px 16px', borderRadius: 10, fontSize: '.83rem', fontWeight: 600,
          background: importMsg.startsWith('✓') ? '#dcfce7' : '#fef9c3',
          color: importMsg.startsWith('✓') ? '#16a34a' : '#a16207',
          border: `1px solid ${importMsg.startsWith('✓') ? '#bbf7d0' : '#fde68a'}` }}>
          {importMsg}
          <button onClick={() => setImportMsg('')} style={{ marginLeft: 12, background: 'none', border: 'none', cursor: 'pointer', fontSize: '.8rem', fontWeight: 700, color: 'inherit' }}>✕</button>
        </div>
      )}
      <ErrorBanner error={error} onRetry={refetch} />
      <CountryFilterBar search={search} onSearch={setSearch} countryId={countryId} onCountry={setCountryId} onRefresh={refetch} />
      <div style={{ background: '#fff', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,.06)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.82rem' }}>
            <thead><tr style={{ background: '#f8fafc' }}>
              {['Image', 'Route', 'Country', 'From → To', 'Duration', 'Price', 'Status', 'Actions'].map(h => (
                <th key={h} style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 700, color: '#64748b', fontSize: '.68rem', textTransform: 'uppercase', letterSpacing: '.5px', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {loading ? Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} cols={8} />)
                : filtered.map(t => (
                  <tr key={t.id} style={{ borderTop: '1px solid #f8fafc' }}>
                    <td style={{ padding: '10px 14px' }}>{t.image && <img src={t.image} alt="" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 8 }} onError={e => e.target.style.display = 'none'} />}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a', maxWidth: 140 }}>{t.title}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: '.75rem', background: '#f1f5f9', color: '#475569', borderRadius: 50, padding: '3px 10px', fontWeight: 700 }}>{t.country?.flag} {t.country?.name || '—'}</span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569', fontSize: '.78rem' }}>
                      <span style={{ fontWeight: 600 }}>{t.from_location}</span>
                      <span style={{ color: '#94a3b8', margin: '0 6px' }}>→</span>
                      <span style={{ fontWeight: 600 }}>{t.to_location}</span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{t.duration || '—'}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>From ${t.price}</td>
                    <td style={{ padding: '10px 14px' }}><ActiveToggle active={t.is_active} onToggle={async () => { await adminPut(`/api/admin/transfers/${t.id}`, { is_active: !t.is_active }); refetch(); }} /></td>
                    <td style={{ padding: '10px 14px' }}><TableActions onEdit={() => { setMsg(''); setPanel({ mode: 'edit', item: t }); }} onDelete={() => handleDelete(t.id)} /></td>
                  </tr>
                ))}
              {!loading && !filtered.length && (<tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>No transfers found.</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
      {panel && (
        <SlidePanel title={panel.mode === 'edit' ? (panel.item?.title || 'Edit Transfer') : 'Add Transfer Route'} sub="Transfers Manager" onClose={() => setPanel(null)}>
          <TransferForm initial={panel.item || {}} onSave={handleSave} saving={saving} msg={msg} />
        </SlidePanel>
      )}
    </div>
  );
}
