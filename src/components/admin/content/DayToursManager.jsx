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

function TourForm({ initial = {}, onSave, saving, msg }) {
  const [d, setD] = useState({
    country_id: '', destination_id: '', slug: '', title: '', location: '', image: '',
    badge: '', duration: '', description: '', currency: 'USD', price: '', child_price: '',
    rating: '',
    is_active: true, is_featured: false,
    ...sanitize(initial),
    features: toList(initial.features),
    inclusions: toList(initial.inclusions),
    exclusions: toList(initial.exclusions),
    itinerary: Array.isArray(initial.itinerary) ? initial.itinerary : [],
    addons: Array.isArray(initial.addons) ? initial.addons : [],
    reviews_count: initial.reviews_count ?? initial.reviews ?? '',
  });
  const set = k => e => setD(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = e => {
    e.preventDefault();
    const adultPrice = parseFloat(d.price) || 0;
    const childPrice = d.child_price !== '' ? parseFloat(d.child_price) : null;
    onSave({
      ...d,
      price: adultPrice,
      child_price: Number.isFinite(childPrice) ? childPrice : null,
      rating: d.rating !== '' ? (parseFloat(d.rating) || 0) : null,
      reviews_count: d.reviews_count !== '' ? (parseInt(d.reviews_count, 10) || 0) : null,
      features: cleanList(d.features),
      inclusions: cleanList(d.inclusions),
      exclusions: cleanList(d.exclusions),
      itinerary: (d.itinerary || []).filter(s => s.time?.trim() || s.desc?.trim()),
      addons: (d.addons || [])
        .filter(a => a.label?.trim())
        .map((a, idx) => ({ id: a.id || `addon-${idx + 1}`, label: a.label.trim(), price: parseFloat(a.price) || 0 })),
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
        <Field label="Destination City" hint="Which city or area does this tour belong to?">
          <DestinationSelect countryId={d.country_id} value={d.destination_id} onChange={v => setD(p => ({ ...p, destination_id: v }))} />
        </Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Title" required><input style={inputStyle} value={d.title} onChange={set('title')} required placeholder="Grand Palace Tour" /></Field>
        <Field label="Slug" hint="Auto-generated if blank"><input style={inputStyle} value={d.slug} onChange={set('slug')} placeholder="grand-palace-tour" /></Field>
        <Field label="Location"><input style={inputStyle} value={d.location} onChange={set('location')} placeholder="Bangkok" /></Field>
        <Field label="Duration"><input style={inputStyle} value={d.duration} onChange={set('duration')} placeholder="4 hours" /></Field>
        <Field label="Badge"><input style={inputStyle} value={d.badge} onChange={set('badge')} placeholder="Bestseller" /></Field>
      </div>

      <SectionHeading title="Pricing & Social Proof" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 12 }}>
        <Field label="Currency" required>
          <CurrencySelect value={d.currency} onChange={v => setD(p => ({ ...p, currency: v }))} />
        </Field>
        <Field label={`Adult Price (${d.currency || 'USD'})`} required><input style={inputStyle} type="number" step="0.01" min="0" value={d.price} onChange={set('price')} placeholder="45" required /></Field>
        <Field label={`Child Price (${d.currency || 'USD'})`} hint="Default: 60% of adult"><input style={inputStyle} type="number" step="0.01" min="0" value={d.child_price} onChange={set('child_price')} placeholder="27" /></Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Rating (0–5)"><input style={inputStyle} type="number" step="0.1" min="0" max="5" value={d.rating} onChange={set('rating')} placeholder="4.9" /></Field>
        <Field label="Reviews Count"><input style={inputStyle} type="number" min="0" value={d.reviews_count} onChange={set('reviews_count')} placeholder="324" /></Field>
      </div>

      <SectionHeading title="Media & Overview" />
      <Field label="Image">
        <ImageUpload value={d.image} onChange={url => setD(p => ({ ...p, image: url }))} />
      </Field>
      <Field label="Description">
        <textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={d.description} onChange={set('description')} />
      </Field>
      <Field label="Highlights / Features" hint="Shown in Overview tab">
        <StringListInput
          items={d.features}
          onChange={features => setD(p => ({ ...p, features }))}
          placeholder="Skip the Line"
          addLabel="+ Add Feature"
        />
      </Field>

      <SectionHeading title="Inclusions & Exclusions" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Field label="Inclusions" hint="Shown in Inclusions tab">
          <StringListInput
            items={d.inclusions}
            onChange={inclusions => setD(p => ({ ...p, inclusions }))}
            placeholder="Professional guide"
            addLabel="+ Add Inclusion"
          />
        </Field>
        <Field label="Exclusions" hint="Shown in Exclusions tab">
          <StringListInput
            items={d.exclusions}
            onChange={exclusions => setD(p => ({ ...p, exclusions }))}
            placeholder="Personal expenses"
            addLabel="+ Add Exclusion"
          />
        </Field>
      </div>

      <SectionHeading title="Itinerary" />
      <Field label="Tour Schedule Steps" hint="Displayed in the Itinerary tab">
        <RepeaterList
          items={d.itinerary}
          onChange={itinerary => setD(p => ({ ...p, itinerary }))}
          addLabel="+ Add Itinerary Step"
          emptyItem={{ time: '', desc: '' }}
          fields={[
            { key: 'time', placeholder: 'Morning / 08:30 AM', width: '150px' },
            { key: 'desc', placeholder: 'Activity description…', multiline: true },
          ]}
        />
      </Field>

      <SectionHeading title="Add-on Options" />
      <Field label="Optional Paid Extras (per person)" hint="Users can select these when booking">
        <RepeaterList
          items={d.addons}
          onChange={addons => setD(p => ({ ...p, addons }))}
          addLabel="+ Add Optional Extra"
          emptyItem={idx => ({ id: `addon-${Date.now()}-${idx}`, label: '', price: '' })}
          fields={[
            { key: 'label', placeholder: 'Photographer / Lunch upgrade' },
            { key: 'price', type: 'number', placeholder: '30', width: '110px', prefix: `+${CURRENCY_MAP[d.currency || 'USD']?.symbol || '$'}` },
          ]}
        />
      </Field>

      <div style={{ display: 'flex', gap: 20, margin: '14px 0' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '.85rem', fontWeight: 600 }}><input type="checkbox" checked={d.is_active} onChange={set('is_active')} /> Active</label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '.85rem', fontWeight: 600 }}><input type="checkbox" checked={d.is_featured} onChange={set('is_featured')} /> Featured</label>
      </div>
      <SaveButton saving={saving} label={initial.id ? 'Update Tour' : 'Create Tour'} />
    </form>
  );
}

export default function DayToursManager() {
  const { data, loading, error, refetch } = useAdminList('/api/admin/day-tours', { per_page: 100 });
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
    const matchSearch  = !search.trim() || [t.title, t.location, t.country?.name].join(' ').toLowerCase().includes(search.toLowerCase());
    return matchCountry && matchSearch;
  });

  async function handleSave(payload) {
    setSaving(true); setMsg('');
    try {
      if (panel.mode === 'edit') {
        await adminPut(`/api/admin/day-tours/${panel.item.id}`, payload);
        setMsg('✓ Tour updated!');
      } else {
        if (!payload.slug) payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await adminPost('/api/admin/day-tours', payload);
        setMsg('✓ Tour created!');
      }
      refetch();
      setTimeout(() => setPanel(null), 900);
    } catch (e) { setMsg(`⚠️ ${e.message}`); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this tour?')) return;
    try { await adminDelete(`/api/admin/day-tours/${id}`); refetch(); } catch (e) { alert(e.message); }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setImporting(true); setImportMsg('');
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (!rows.length) { setImportMsg('⚠️ No data rows found in CSV'); return; }
      let ok = 0, fail = 0;
      for (const row of rows) {
        try {
          const payload = {
            title: row.title || row.Title || '',
            slug: row.slug || row.Slug || '',
            location: row.location || row.Location || '',
            price: parseFloat(row.price || row.Price) || 0,
            child_price: row.child_price ? (parseFloat(row.child_price) || null) : null,
            rating: row.rating ? (parseFloat(row.rating) || null) : null,
            reviews_count: row.reviews_count ? (parseInt(row.reviews_count, 10) || 0) : null,
            duration: row.duration || row.Duration || '',
            badge: row.badge || row.Badge || '',
            description: row.description || row.Description || '',
            image: row.image || row.Image || '',
            country_id: row.country_id || '',
            destination_id: row.destination_id || '',
            is_active: row.is_active !== 'false' && row.is_active !== '0',
            is_featured: row.is_featured === 'true' || row.is_featured === '1',
            features: row.features ? row.features.split('|').filter(Boolean) : [],
            inclusions: row.inclusions ? row.inclusions.split('|').filter(Boolean) : [],
            exclusions: row.exclusions ? row.exclusions.split('|').filter(Boolean) : [],
          };
          if (!payload.slug && payload.title) payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          await adminPost('/api/admin/day-tours', payload);
          ok++;
        } catch (_) { fail++; }
      }
      setImportMsg(`✓ Imported ${ok} tour${ok !== 1 ? 's' : ''}${fail ? ` — ${fail} failed` : ''}`);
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
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 900, color: '#0f172a' }}>🏖️ Day Tours</h2>
          <p style={{ margin: '2px 0 0', fontSize: '.82rem', color: '#64748b' }}>{filtered.length} of {all.length} tours</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Hidden file input for CSV */}
          <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImport} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            title="CSV columns: title, slug, location, price, duration, badge, description, image, country_id, destination_id, is_active, is_featured, features (pipe-separated)"
            style={{ padding: '10px 18px', background: importing ? '#e2e8f0' : '#fff', color: importing ? '#94a3b8' : '#0f172a', border: '1.5px solid #e2e8f0', borderRadius: 12, fontWeight: 700, fontSize: '.82rem', cursor: importing ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {importing ? '⏳ Importing…' : '📥 Import CSV'}
          </button>
          <button onClick={() => { setMsg(''); setPanel({ mode: 'create' }); }} style={{ background: 'linear-gradient(135deg,#f97316,#fb923c)', color: '#fff', border: 'none', borderRadius: 12, padding: '10px 20px', fontWeight: 800, fontSize: '.88rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(249,115,22,.3)' }}>+ Add Tour</button>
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
              {['Image', 'Title', 'Country', 'Location', 'Price', 'Rating', 'Status', 'Actions'].map(h => (
                <th key={h} style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 700, color: '#64748b', fontSize: '.68rem', textTransform: 'uppercase', letterSpacing: '.5px', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={8} />)
                : filtered.map(t => (
                  <tr key={t.id} style={{ borderTop: '1px solid #f8fafc' }}>
                    <td style={{ padding: '10px 14px' }}>{t.image && <img src={t.image} alt="" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 8 }} onError={e => e.target.style.display = 'none'} />}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{t.title}</div>
                      {t.badge && <span style={{ fontSize: '.68rem', background: '#fff7ed', color: '#ea580c', borderRadius: 50, padding: '2px 8px', fontWeight: 700 }}>{t.badge}</span>}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: '.75rem', background: '#f1f5f9', color: '#475569', borderRadius: 50, padding: '3px 10px', fontWeight: 700 }}>
                        {t.country?.flag} {t.country?.name || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{t.location || '—'}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>${t.price}</td>
                    <td style={{ padding: '10px 14px', color: '#f59e0b', fontWeight: 700 }}>★ {t.rating || '—'}</td>
                    <td style={{ padding: '10px 14px' }}><ActiveToggle active={t.is_active} onToggle={async () => { await adminPut(`/api/admin/day-tours/${t.id}`, { is_active: !t.is_active }); refetch(); }} /></td>
                    <td style={{ padding: '10px 14px' }}><TableActions onEdit={() => { setMsg(''); setPanel({ mode: 'edit', item: t }); }} onDelete={() => handleDelete(t.id)} /></td>
                  </tr>
                ))}
              {!loading && !filtered.length && (
                <tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
                  No tours found. {!countryId && <button onClick={() => setPanel({ mode: 'create' })} style={{ background: 'none', border: 'none', color: '#f97316', fontWeight: 700, cursor: 'pointer' }}>Add the first one →</button>}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {panel && (
        <SlidePanel title={panel.mode === 'edit' ? (panel.item?.title || 'Edit Tour') : 'Add New Day Tour'} sub="Day Tours Manager" onClose={() => setPanel(null)}>
          <TourForm initial={panel.item || {}} onSave={handleSave} saving={saving} msg={msg} />
        </SlidePanel>
      )}
    </div>
  );
}
