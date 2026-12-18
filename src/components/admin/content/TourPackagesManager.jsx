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
import { getCountryDefaultCurrency } from '../../../context/CurrencyContext';

const toList = val => Array.isArray(val) ? val : (typeof val === 'string' && val.trim() ? val.split('\n').map(s => s.trim()).filter(Boolean) : []);
const cleanList = arr => (Array.isArray(arr) ? arr.map(s => String(s).trim()).filter(Boolean) : []);

function PackageForm({ initial = {}, onSave, saving, msg }) {
  const [d, setD] = useState({
    country_id: '', destination_id: '', slug: '', title: '', subtitle: '', image: '', badge: '',
    duration: '', duration_days: '', duration_nights: '',
    currency: 'USD', price: '', child_price: '',
    description: '', terms: '',
    is_active: true, is_featured: false,
    ...sanitize(initial),
    includes: toList(initial.includes),
    highlights: toList(initial.highlights),
    inclusions: toList(initial.inclusions),
    exclusions: toList(initial.exclusions),
    itinerary: Array.isArray(initial.itinerary) ? initial.itinerary : [],
  });
  const set = k => e => setD(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = e => {
    e.preventDefault();
    const childPrice = d.child_price !== '' ? parseFloat(d.child_price) : null;
    onSave({
      ...d,
      price: parseFloat(d.price) || 0,
      child_price: Number.isFinite(childPrice) ? childPrice : null,
      duration_days: d.duration_days !== '' ? (parseInt(d.duration_days, 10) || null) : null,
      duration_nights: d.duration_nights !== '' ? (parseInt(d.duration_nights, 10) || null) : null,
      includes: cleanList(d.includes),
      highlights: cleanList(d.highlights),
      inclusions: cleanList(d.inclusions),
      exclusions: cleanList(d.exclusions),
      itinerary: (d.itinerary || []).filter(s => s.day?.trim() || s.title?.trim() || s.desc?.trim()),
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
        <Field label="Destination City" hint="Which destination does this package cover?">
          <DestinationSelect countryId={d.country_id} value={d.destination_id} onChange={v => setD(p => ({ ...p, destination_id: v }))} />
        </Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Title" required><input style={inputStyle} value={d.title} onChange={set('title')} required placeholder="Best of Thailand 7 Days" /></Field>
        <Field label="Slug" hint="Auto-generated if blank"><input style={inputStyle} value={d.slug} onChange={set('slug')} placeholder="best-of-thailand-7d" /></Field>
        <Field label="Badge"><input style={inputStyle} value={d.badge} onChange={set('badge')} placeholder="Most Popular" /></Field>
        <Field label="Duration Label"><input style={inputStyle} value={d.duration} onChange={set('duration')} placeholder="7D/6N" /></Field>
        <Field label="Days"><input style={inputStyle} type="number" min="1" value={d.duration_days} onChange={set('duration_days')} placeholder="7" /></Field>
        <Field label="Nights"><input style={inputStyle} type="number" min="0" value={d.duration_nights} onChange={set('duration_nights')} placeholder="6" /></Field>
      </div>
      <Field label="Subtitle / Route Summary"><input style={inputStyle} value={d.subtitle} onChange={set('subtitle')} placeholder="Bangkok • Chiang Mai • Phuket" /></Field>

      <SectionHeading title="Pricing" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <Field label="Currency" required>
          <CurrencySelect value={d.currency} onChange={v => setD(p => ({ ...p, currency: v }))} />
        </Field>
        <Field label={`Adult Price (${d.currency || 'USD'})`} required><input style={inputStyle} type="number" step="0.01" min="0" value={d.price} onChange={set('price')} required placeholder="1299" /></Field>
        <Field label={`Child Price (${d.currency || 'USD'})`} hint="Default: 70% of adult price"><input style={inputStyle} type="number" step="0.01" min="0" value={d.child_price} onChange={set('child_price')} placeholder="909" /></Field>
      </div>

      <SectionHeading title="Media & Overview" />
      <Field label="Image">
        <ImageUpload value={d.image} onChange={url => setD(p => ({ ...p, image: url }))} />
      </Field>
      <Field label="Description"><textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={d.description} onChange={set('description')} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Field label="Quick Include Chips" hint="Shown on package cards & Overview">
          <StringListInput
            items={d.includes}
            onChange={includes => setD(p => ({ ...p, includes }))}
            placeholder="Hotels"
            addLabel="+ Add Include Chip"
          />
        </Field>
        <Field label="Highlights" hint="Key trip highlights">
          <StringListInput
            items={d.highlights}
            onChange={highlights => setD(p => ({ ...p, highlights }))}
            placeholder="Private island boat tour"
            addLabel="+ Add Highlight"
          />
        </Field>
      </div>

      <SectionHeading title="Inclusions & Exclusions" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Field label="Inclusions" hint="Shown in Inclusions tab">
          <StringListInput
            items={d.inclusions}
            onChange={inclusions => setD(p => ({ ...p, inclusions }))}
            placeholder="Hotel accommodation as per package"
            addLabel="+ Add Inclusion"
          />
        </Field>
        <Field label="Exclusions" hint="Shown in Exclusions tab">
          <StringListInput
            items={d.exclusions}
            onChange={exclusions => setD(p => ({ ...p, exclusions }))}
            placeholder="International flights"
            addLabel="+ Add Exclusion"
          />
        </Field>
      </div>

      <SectionHeading title="Day-by-Day Itinerary" />
      <Field label="Itinerary Days" hint="Displayed in the Itinerary tab">
        <RepeaterList
          items={d.itinerary}
          onChange={itinerary => setD(p => ({ ...p, itinerary }))}
          addLabel="+ Add Day"
          emptyItem={idx => ({ day: `Day ${idx + 1}`, title: '', desc: '' })}
          fields={[
            { key: 'day', placeholder: 'Day 1', width: '82px' },
            { key: 'title', placeholder: 'Day Title (e.g. Arrival)', width: '180px' },
            { key: 'desc', placeholder: 'Day activities & details…', multiline: true },
          ]}
        />
      </Field>

      <SectionHeading title="Terms & Policies" />
      <Field label="Terms & Cancellation Policy">
        <textarea style={{ ...inputStyle, minHeight: 64, resize: 'vertical' }} value={d.terms} onChange={set('terms')} placeholder="Free cancellation up to 7 days before departure…" />
      </Field>

      <div style={{ display: 'flex', gap: 20, margin: '14px 0' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '.85rem', fontWeight: 600 }}><input type="checkbox" checked={d.is_active} onChange={set('is_active')} /> Active</label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '.85rem', fontWeight: 600 }}><input type="checkbox" checked={d.is_featured} onChange={set('is_featured')} /> Featured</label>
      </div>
      <SaveButton saving={saving} label={initial.id ? 'Update Package' : 'Create Package'} />
    </form>
  );
}

export default function TourPackagesManager() {
  const { data, loading, error, refetch } = useAdminList('/api/admin/tour-packages', { per_page: 100 });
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
    const matchSearch  = !search.trim() || t.title?.toLowerCase().includes(search.toLowerCase());
    return matchCountry && matchSearch;
  });

  async function handleSave(payload) {
    setSaving(true); setMsg('');
    try {
      if (panel.mode === 'edit') {
        await adminPut(`/api/admin/tour-packages/${panel.item.id}`, payload);
        setMsg('✓ Package updated!');
      } else {
        if (!payload.slug) payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await adminPost('/api/admin/tour-packages', payload);
        setMsg('✓ Package created!');
      }
      refetch(); setTimeout(() => setPanel(null), 900);
    } catch (e) { setMsg(`⚠️ ${e.message}`); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this package?')) return;
    try { await adminDelete(`/api/admin/tour-packages/${id}`); refetch(); } catch (e) { alert(e.message); }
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
          const payload = {
            title: row.title || '', slug: row.slug || '',
            subtitle: row.subtitle || '', badge: row.badge || '',
            price: parseFloat(row.price) || 0,
            child_price: row.child_price ? (parseFloat(row.child_price) || null) : null,
            duration: row.duration || '',
            duration_days: row.duration_days ? (parseInt(row.duration_days, 10) || null) : null,
            duration_nights: row.duration_nights ? (parseInt(row.duration_nights, 10) || null) : null,
            description: row.description || '', terms: row.terms || '', image: row.image || '',
            country_id: row.country_id || '', destination_id: row.destination_id || '',
            is_active: row.is_active !== 'false' && row.is_active !== '0',
            is_featured: row.is_featured === 'true' || row.is_featured === '1',
            includes: row.includes ? row.includes.split('|').filter(Boolean) : [],
            highlights: row.highlights ? row.highlights.split('|').filter(Boolean) : [],
            inclusions: row.inclusions ? row.inclusions.split('|').filter(Boolean) : [],
            exclusions: row.exclusions ? row.exclusions.split('|').filter(Boolean) : [],
          };
          if (!payload.slug && payload.title) payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          await adminPost('/api/admin/tour-packages', payload);
          ok++;
        } catch (_) { fail++; }
      }
      setImportMsg(`✓ Imported ${ok} package${ok !== 1 ? 's' : ''}${fail ? ` — ${fail} failed` : ''}`);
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
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 900, color: '#0f172a' }}>📦 Tour Packages</h2>
          <p style={{ margin: '2px 0 0', fontSize: '.82rem', color: '#64748b' }}>{filtered.length} of {all.length} packages</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImport} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            title="CSV columns: title, slug, subtitle, badge, price, duration, description, image, country_id, destination_id, is_active, is_featured, includes (pipe-separated)"
            style={{ padding: '10px 18px', background: importing ? '#e2e8f0' : '#fff', color: importing ? '#94a3b8' : '#0f172a', border: '1.5px solid #e2e8f0', borderRadius: 12, fontWeight: 700, fontSize: '.82rem', cursor: importing ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {importing ? '⏳ Importing…' : '📥 Import CSV'}
          </button>
          <button onClick={() => { setMsg(''); setPanel({ mode: 'create' }); }} style={{ background: 'linear-gradient(135deg,#f97316,#fb923c)', color: '#fff', border: 'none', borderRadius: 12, padding: '10px 20px', fontWeight: 800, fontSize: '.88rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(249,115,22,.3)' }}>+ Add Package</button>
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
              {['Image', 'Title', 'Country', 'Duration', 'Price', 'Badge', 'Status', 'Actions'].map(h => (
                <th key={h} style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 700, color: '#64748b', fontSize: '.68rem', textTransform: 'uppercase', letterSpacing: '.5px', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {loading ? Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} cols={8} />)
                : filtered.map(t => (
                  <tr key={t.id} style={{ borderTop: '1px solid #f8fafc' }}>
                    <td style={{ padding: '10px 14px' }}>{t.image && <img src={t.image} alt="" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 8 }} onError={e => e.target.style.display = 'none'} />}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{t.title}</div>
                      <div style={{ fontSize: '.72rem', color: '#94a3b8' }}>{t.subtitle}</div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: '.75rem', background: '#f1f5f9', color: '#475569', borderRadius: 50, padding: '3px 10px', fontWeight: 700 }}>{t.country?.flag} {t.country?.name || '—'}</span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{t.duration || '—'}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>${t.price}</td>
                    <td style={{ padding: '10px 14px' }}>{t.badge && <span style={{ fontSize: '.68rem', background: '#fff7ed', color: '#ea580c', borderRadius: 50, padding: '2px 8px', fontWeight: 700 }}>{t.badge}</span>}</td>
                    <td style={{ padding: '10px 14px' }}><ActiveToggle active={t.is_active} onToggle={async () => { await adminPut(`/api/admin/tour-packages/${t.id}`, { is_active: !t.is_active }); refetch(); }} /></td>
                    <td style={{ padding: '10px 14px' }}><TableActions onEdit={() => { setMsg(''); setPanel({ mode: 'edit', item: t }); }} onDelete={() => handleDelete(t.id)} /></td>
                  </tr>
                ))}
              {!loading && !filtered.length && (<tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>No packages found.</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
      {panel && (
        <SlidePanel title={panel.mode === 'edit' ? (panel.item?.title || 'Edit Package') : 'Add Tour Package'} sub="Tour Packages Manager" onClose={() => setPanel(null)}>
          <PackageForm initial={panel.item || {}} onSave={handleSave} saving={saving} msg={msg} />
        </SlidePanel>
      )}
    </div>
  );
}
