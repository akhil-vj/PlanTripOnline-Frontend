import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';

const TYPE_LABELS = {
  tour: 'Day Tour',
  package: 'Tour Package',
  transfer: 'Transfer',
};

export default function BookingCartDrawer() {
  const { items, isOpen, closeCart, removeItem, clearCart } = useCart();
  const { currency, convert, formatAmount } = useCurrency();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const totalConverted = items.reduce(
    (sum, item) => sum + convert(item.totalAmount || 0, item.currency || 'USD', currency),
    0
  );

  const handleEdit = (item) => {
    closeCart();
    if (item.routePath) {
      navigate(item.routePath, {
        state: {
          editCartItem: item,
        },
      });
    }
  };

  const handleCheckoutAll = () => {
    if (items.length === 0) return;
    closeCart();
    const token = localStorage.getItem('token');
    const targetState = { cartItems: items };
    if (!token) {
      navigate('/login', {
        state: {
          from: { pathname: '/book-trip', search: '', state: targetState },
        },
      });
      return;
    }
    navigate('/book-trip', { state: targetState });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2500,
        display: 'flex',
        justifyContent: 'flex-end',
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
      }}
      onMouseDown={closeCart}
    >
      <aside
        role="dialog"
        aria-label="Booking Cart"
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 440,
          height: '100%',
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(15, 23, 42, 0.25)',
          fontFamily: "'Inter', system-ui, sans-serif",
        }}
      >
        {/* Header */}
        <div style={{
          padding: '18px 22px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#0f172a',
          color: '#fff',
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
              🧳 Booking Cart ({items.length})
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
              Your saved tours &amp; entered details
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#fff',
              width: 34,
              height: 34,
              borderRadius: '50%',
              fontSize: '1.1rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, background: '#f8fafc' }}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
              <div style={{ fontSize: '2.6rem', marginBottom: 10 }}>🗺️</div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', color: '#0f172a' }}>
                Your booking cart is empty
              </h3>
              <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.5 }}>
                Fill in a tour, package, or transfer booking form and click <strong>Add to Cart</strong> to save it while you explore more.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {items.map((item) => {
                const converted = convert(item.totalAmount || 0, item.currency || 'USD', currency);
                const s = item.summary || {};
                return (
                  <div
                    key={item.cartItemId}
                    style={{
                      background: '#fff',
                      borderRadius: 14,
                      border: '1px solid #e2e8f0',
                      padding: 14,
                      boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 12 }}>
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
                          style={{
                            width: 72,
                            height: 72,
                            borderRadius: 10,
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: '#fff7ed',
                            color: '#ea580c',
                          }}>
                            {TYPE_LABELS[item.type] || 'Trip'}
                          </span>
                          {item.country && (
                            <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                              {item.country}
                            </span>
                          )}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a', lineHeight: 1.3 }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 4, lineHeight: 1.45 }}>
                          {s.date && <div>📅 {s.date}</div>}
                          <div>
                            👥 {s.adults || 1} Adult{(s.adults || 1) > 1 ? 's' : ''}
                            {s.childrenCount > 0 ? `, ${s.childrenCount} Child${s.childrenCount > 1 ? 'ren' : ''}` : ''}
                          </div>
                          {s.pickup && <div>📍 {s.pickup}</div>}
                          {s.vehicle && <div>🚗 {s.vehicle}</div>}
                          {s.addonsCount > 0 && <div>✨ {s.addonsCount} Add-on{s.addonsCount > 1 ? 's' : ''}</div>}
                        </div>
                      </div>
                    </div>

                    <div style={{
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: '1px solid #f1f5f9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}>
                      <div style={{ fontWeight: 800, fontSize: '1.02rem', color: '#ea580c' }}>
                        {formatAmount(converted, currency)} <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{currency}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {item.routePath && (
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: 8,
                              border: '1px solid #cbd5e1',
                              background: '#fff',
                              color: '#334155',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Edit Details
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem(item.cartItemId)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div style={{
            padding: '16px 20px',
            borderTop: '1px solid #e2e8f0',
            background: '#fff',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
              <span style={{ fontSize: '0.86rem', color: '#64748b', fontWeight: 600 }}>
                Estimated Total ({items.length} item{items.length > 1 ? 's' : ''})
              </span>
              <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                {formatAmount(totalConverted, currency)} <span style={{ fontSize: '0.82rem', color: '#64748b' }}>{currency}</span>
              </span>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={clearCart}
                style={{
                  padding: '11px 14px',
                  borderRadius: 10,
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleCheckoutAll}
                style={{
                  flex: 1,
                  padding: '12px 18px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, #f97316, #ea580c)',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(234, 88, 12, 0.3)',
                }}
              >
                Proceed to Checkout →
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
