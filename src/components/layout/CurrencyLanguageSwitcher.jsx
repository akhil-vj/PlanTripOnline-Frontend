import { useState, useEffect, useRef } from 'react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';

export default function CurrencyLanguageSwitcher({ compact = false }) {
  const { currency, setCurrency, currencies } = useCurrency();
  const { language, setLanguage, languages, currentLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('currency'); // 'currency' | 'language'
  const containerRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const activeCurrencyObj = currencies.find(c => c.code === currency) || currencies[0];
  const priorityCurrencies = currencies.filter(c => c.priority);
  const otherCurrencies = currencies.filter(c => !c.priority);

  return (
    <div className={`pt-switcher-group${compact ? ' pt-switcher-compact' : ''}`} ref={containerRef}>
      {/* <div className="pt-switcher-item">
        <button
          type="button"
          className="pt-switcher-btn"
          onClick={() => setIsOpen(prev => !prev)}
          aria-label="Change language and currency"
          aria-expanded={isOpen}
        >
          <span className="pt-switcher-globe" aria-hidden="true">🌐</span>
          <span className="pt-switcher-label">
            {currentLanguage.short}/{activeCurrencyObj.code}{' '}
            <span className="pt-switcher-symbol">{activeCurrencyObj.symbol}</span>
          </span>
        </button>

        {isOpen && (
          <div className="pt-switcher-dropdown pt-switcher-unified" role="menu">
            <div className="pt-switcher-tabs">
              <button
                type="button"
                className={`pt-switcher-tab${activeTab === 'currency' ? ' active' : ''}`}
                onClick={() => setActiveTab('currency')}
              >
                {activeCurrencyObj.symbol} {t('switcher.currency')} ({activeCurrencyObj.code})
              </button>
              <button
                type="button"
                className={`pt-switcher-tab${activeTab === 'language' ? ' active' : ''}`}
                onClick={() => setActiveTab('language')}
              >
                🌐 {t('switcher.language')} ({currentLanguage.short})
              </button>
            </div>

            {activeTab === 'currency' ? (
              <div className="pt-switcher-panel">
                <div className="pt-switcher-section-title">{t('switcher.priorityCurrencies')}</div>
                {priorityCurrencies.map(c => (
                  <button
                    key={c.code}
                    type="button"
                    className={`pt-switcher-option${currency === c.code ? ' active' : ''}`}
                    onClick={() => { setCurrency(c.code); setIsOpen(false); }}
                  >
                    <span><strong>{c.code}</strong> · {c.name}</span>
                    <span className="pt-switcher-opt-sym">{c.symbol}</span>
                  </button>
                ))}
                <div className="pt-switcher-divider" />
                <div className="pt-switcher-section-title">{t('switcher.moreCurrencies')}</div>
                {otherCurrencies.map(c => (
                  <button
                    key={c.code}
                    type="button"
                    className={`pt-switcher-option${currency === c.code ? ' active' : ''}`}
                    onClick={() => { setCurrency(c.code); setIsOpen(false); }}
                  >
                    <span><strong>{c.code}</strong> · {c.name}</span>
                    <span className="pt-switcher-opt-sym">{c.symbol}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="pt-switcher-panel">
                <div className="pt-switcher-section-title">{t('switcher.selectLanguage')}</div>
                {languages.map(l => (
                  <button
                    key={l.code}
                    type="button"
                    className={`pt-switcher-option${language === l.code ? ' active' : ''}`}
                    onClick={() => { setLanguage(l.code); setIsOpen(false); }}
                  >
                    <span>{l.label}</span>
                    <span className="pt-switcher-opt-sym">{l.short}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div> */}
    </div>
  );
}
