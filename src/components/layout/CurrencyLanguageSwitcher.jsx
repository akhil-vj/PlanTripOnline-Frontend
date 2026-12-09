import { useState, useEffect, useRef } from 'react';
import { useCurrency } from '../../context/CurrencyContext';

const LANGUAGES = [
  { code: 'en',    label: 'English',           short: 'EN' },
  { code: 'hi',    label: 'हिन्दी (Hindi)',     short: 'HI' },
  { code: 'ms',    label: 'Bahasa Melayu',     short: 'MS' },
  { code: 'th',    label: 'ไทย (Thai)',         short: 'TH' },
  { code: 'ar',    label: 'العربية (Arabic)',  short: 'AR' },
  { code: 'zh-CN', label: '中文 (Chinese)',     short: 'ZH' },
  { code: 'fr',    label: 'Français',          short: 'FR' },
  { code: 'de',    label: 'Deutsch',           short: 'DE' },
  { code: 'es',    label: 'Español',           short: 'ES' },
  { code: 'ja',    label: '日本語 (Japanese)',  short: 'JA' },
  { code: 'ko',    label: '한국어 (Korean)',    short: 'KO' },
  { code: 'ru',    label: 'Русский',           short: 'RU' },
];

function getSavedLang() {
  const match = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([^;]+)/);
  return match ? decodeURIComponent(match[1]) : 'en';
}

function setGoogTransCookie(langCode) {
  const val = langCode === 'en' ? '' : `/en/${langCode}`;
  if (val) {
    document.cookie = `googtrans=${val}; path=/`;
    document.cookie = `googtrans=${val}; path=/; domain=${window.location.hostname}`;
  } else {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname}`;
  }
}

export default function CurrencyLanguageSwitcher({ compact = false }) {
  const { currency, setCurrency, currencies } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('currency'); // 'currency' | 'language'
  const [currentLang, setCurrentLang] = useState(getSavedLang);
  const [showAllLangWidget, setShowAllLangWidget] = useState(false);
  const containerRef = useRef(null);

  // Load Google Translate script once globally
  useEffect(() => {
    if (window.__ptGoogleTranslateLoaded) return;
    window.__ptGoogleTranslateLoaded = true;

    window.googleTranslateElementInit = () => {
      const target = document.getElementById('pt-google-translate-el');
      if (target && window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            autoDisplay: false,
          },
          'pt-google-translate-el'
        );
      }
    };

    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSelectLanguage = (langCode) => {
    setCurrentLang(langCode);
    setGoogTransCookie(langCode);

    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      combo.value = langCode === 'en' ? '' : langCode;
      combo.dispatchEvent(new Event('change'));
      if (langCode === 'en') {
        window.location.reload();
      }
    } else if (langCode !== 'en') {
      window.location.reload();
    }
    setIsOpen(false);
  };

  const activeCurrencyObj = currencies.find(c => c.code === currency) || currencies[0];
  const activeLangObj = LANGUAGES.find(l => l.code === currentLang) || {
    code: currentLang,
    label: currentLang.toUpperCase(),
    short: currentLang.toUpperCase(),
  };
  const priorityCurrencies = currencies.filter(c => c.priority);
  const otherCurrencies = currencies.filter(c => !c.priority);

  return (
    <div className={`pt-switcher-group${compact ? ' pt-switcher-compact' : ''}`} ref={containerRef}>
      {/* Hidden/embedded Google Translate mount point */}
      <div
        id="pt-google-translate-el"
        style={{
          position: 'fixed',
          bottom: 12,
          right: 12,
          zIndex: 9999,
          display: showAllLangWidget ? 'block' : 'none',
          background: '#fff',
          padding: '8px 12px',
          borderRadius: 12,
          boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
        }}
      />

      <div className="pt-switcher-item">
        <button
          type="button"
          className="pt-switcher-btn"
          onClick={() => setIsOpen(prev => !prev)}
          aria-label="Change language and currency"
          aria-expanded={isOpen}
        >
          <span className="pt-switcher-globe" aria-hidden="true">🌐</span>
          <span className="pt-switcher-label">
            {activeLangObj.short}/{activeCurrencyObj.code}{' '}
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
                {activeCurrencyObj.symbol} Currency ({activeCurrencyObj.code})
              </button>
              <button
                type="button"
                className={`pt-switcher-tab${activeTab === 'language' ? ' active' : ''}`}
                onClick={() => setActiveTab('language')}
              >
                🌐 Language ({activeLangObj.short})
              </button>
            </div>

            {activeTab === 'currency' ? (
              <div className="pt-switcher-panel">
                <div className="pt-switcher-section-title">Priority Currencies</div>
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
                <div className="pt-switcher-section-title">More Currencies</div>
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
                <div className="pt-switcher-section-title">Language (Google Translate)</div>
                {LANGUAGES.map(l => (
                  <button
                    key={l.code}
                    type="button"
                    className={`pt-switcher-option${currentLang === l.code ? ' active' : ''}`}
                    onClick={() => handleSelectLanguage(l.code)}
                  >
                    <span>{l.label}</span>
                    <span className="pt-switcher-opt-sym">{l.short}</span>
                  </button>
                ))}
                <div className="pt-switcher-divider" />
                <button
                  type="button"
                  className="pt-switcher-option"
                  onClick={() => {
                    setShowAllLangWidget(prev => !prev);
                    setIsOpen(false);
                  }}
                >
                  <span>All Languages (Google Widget)</span>
                  <span className="pt-switcher-opt-sym">▾</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
