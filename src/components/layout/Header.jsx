import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { brandInfo, contactInfo, featuredCountries } from '../../data/global';
import CurrencyLanguageSwitcher from './CurrencyLanguageSwitcher';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import { clearUserAuth } from '../../utils/userProfile';
import '../../styles/header.css';

// Known country slugs for detection
const COUNTRY_SLUGS = featuredCountries.map(c => c.slug);

// Navigation items config
const NAV_ITEMS = [
  { key: 'nav.destinations',  label: 'Destinations',  path: 'destinations' },
  { key: 'nav.dayTours',      label: 'Day Tours',     path: 'day-tours' },
  { key: 'nav.transfers',     label: 'Transfers',     path: 'transfers' },
  { key: 'nav.tourPackages',  label: 'Tour Packages', path: 'tour-packages' },
  { key: 'nav.customizeTrip', label: 'Customize Trip',path: 'customized-packages' },
  { key: 'nav.hotels',        label: 'Hotels',        path: 'hotels' },
];

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // which nav item is click-locked open
  const navRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const { count: cartCount, openCart } = useCart();

  // Detect if we're on a country page
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const currentCountrySlug = COUNTRY_SLUGS.includes(pathSegments[0]) ? pathSegments[0] : null;
  const currentCountry = currentCountrySlug
    ? featuredCountries.find(c => c.slug === currentCountrySlug)
    : null;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const [userName, setUserName] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedName = localStorage.getItem('userName');
    if (token) {
      setIsLoggedIn(true);
      setUserName(storedName || 'User');
    }
  }, []);

  const handleLogout = () => {
    clearUserAuth();
    setIsLoggedIn(false);
    navigate('/');
  };

  const [isProfileClicked, setIsProfileClicked] = useState(false);
  const profileMenuRef = useRef(null);

  // Close both profile dropdown and nav dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileClicked(false);
      }
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close locked menu on route change
  useEffect(() => { setOpenMenu(null); }, [location.pathname]);

  const handleNavClick = useCallback((path) => {
    setOpenMenu(prev => prev === path ? null : path);
  }, []);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  return (
    <header className={`main-header ${isScrolled ? 'scrolled' : ''}`}>
      <div className="container">
        <div className="header-content">
          <Link to="/" className="logo">
            <span className="logo-text">
              <span className="logo-white">{brandInfo.displayName.part1}</span>
              <span className="logo-accent">{brandInfo.displayName.accent}</span>
              <span className="logo-white">{brandInfo.displayName.part2}</span>
            </span>
          </Link>

          {/* Country Indicator Badge — shows when on a country page */}
          {currentCountry && (
            <Link to={`/${currentCountrySlug}`} className="country-badge">
              <span className="country-badge-name">{currentCountry.name}</span>
            </Link>
          )}

          <nav className="nav-desktop" ref={navRef}>
            {NAV_ITEMS.map(item => {
              const isLocked = openMenu === item.path;
              return (
                <div
                  className={`nav-item${isLocked ? ' nav-item--open' : ''}`}
                  key={item.path}
                >
                  {currentCountrySlug ? (
                    /* COUNTRY MODE: Direct link, no dropdown */
                    <Link
                      to={`/${currentCountrySlug}/${item.path}`}
                      className={`nav-button nav-link ${
                        location.pathname === `/${currentCountrySlug}/${item.path}` ? 'nav-active' : ''
                      }`}
                    >
                      <span>{t(item.key, item.label)}</span>
                    </Link>
                  ) : (
                    /* HOMEPAGE MODE: hover + click-lock dropdown */
                    <>
                      <button
                        className={`nav-button${isLocked ? ' nav-button--active' : ''}`}
                        onClick={() => handleNavClick(item.path)}
                        aria-expanded={isLocked}
                        aria-haspopup="true"
                      >
                        <span>{t(item.key, item.label)}</span>
                        <svg
                          className={`chevron${isLocked ? ' chevron--up' : ''}`}
                          viewBox="0 0 24 24"
                        >
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                      </button>
                      <div className={`dropdown${isLocked ? ' dropdown--locked' : ''}`}>
                        <div className="dropdown-items">
                          {featuredCountries.map(country => (
                            <Link
                              key={country.slug}
                              to={`/${country.slug}/${item.path}`}
                              className="dropdown-item"
                              onClick={() => setOpenMenu(null)}
                            >
                              {country.flag} {country.name} {t(item.key, item.label)}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="header-right">
            <CurrencyLanguageSwitcher />
            <button
              type="button"
              className="pt-cart-btn"
              onClick={openCart}
              aria-label={`Open booking cart (${cartCount} items)`}
              title="Booking Cart"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              {cartCount > 0 && <span className="pt-cart-badge">{cartCount}</span>}
            </button>
            <button className="enquire-button" onClick={() => navigate('/enquiry')}>
              {t('nav.enquire')}
            </button>
            {isLoggedIn ? (
              <div className="nav-item user-profile" ref={profileMenuRef}>
                <button 
                  className="nav-button profile-btn" 
                  style={{ gap: '8px' }}
                  onClick={() => setIsProfileClicked(!isProfileClicked)}
                >
                  <div className="profile-avatar">
                    {userName ? userName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="profile-name" style={{ color: 'white', fontWeight: 500, fontSize: '0.95rem' }}>{userName}</span>
                  <svg className="chevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                <div 
                  className="dropdown profile-dropdown"
                  style={{ 
                    display: isProfileClicked ? 'block' : '', 
                    right: 0, 
                    left: 'auto' 
                  }}
                  onClick={() => setIsProfileClicked(false)}
                >
                  <div className="profile-dropdown-header">
                    {t('nav.signedInAs')} <strong>{userName}</strong>
                  </div>
                  <div className="dropdown-divider"></div>
                  <Link to={userName?.toLowerCase() === 'admin' ? "/admin-dashboard" : "/user-dashboard"} className="dropdown-item">
                    {t('nav.dashboard')}
                  </Link>
                  <button onClick={handleLogout} className="dropdown-item logout-item">
                    {t('nav.logout')}
                  </button>
                </div>
              </div>
            ) : (
              <button className="login-button" onClick={() => navigate('/login')}>
                <span className="login-button-text">{t('nav.login')}</span>
                <div className="login-button-shine"></div>
              </button>
            )}
          </div>

          <button className="mobile-menu-button" onClick={toggleMobileMenu}>
            <svg className="menu-icon" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </>
              ) : (
                <>
                  <line x1="3" y1="12" x2="21" y2="12"></line>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <line x1="3" y1="18" x2="21" y2="18"></line>
                </>
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Navigation */}
        <div className={`nav-mobile ${mobileMenuOpen ? 'active' : ''}`}>
          {/* Country indicator on mobile */}
          {currentCountry && (
            <div className="mobile-country-indicator">
              <span>{t('nav.exploring')} {currentCountry.name}</span>
            </div>
          )}

          {NAV_ITEMS.map(item => (
            <div className="nav-mobile-item" key={item.path}>
              {currentCountrySlug ? (
                /* COUNTRY MODE: Direct link */
                <Link
                  to={`/${currentCountrySlug}/${item.path}`}
                  className={`nav-mobile-button nav-mobile-link ${
                    location.pathname === `/${currentCountrySlug}/${item.path}` ? 'nav-mobile-active' : ''
                  }`}
                >
                  {t(item.key, item.label)}
                </Link>
              ) : (
                /* HOMEPAGE MODE: Show country list */
                <details className="mobile-dropdown">
                  <summary className="nav-mobile-button">{t(item.key, item.label)}</summary>
                  <div className="mobile-dropdown-content">
                    {featuredCountries.map(country => (
                      <Link key={country.slug} to={`/${country.slug}/${item.path}`} className="mobile-dropdown-item">
                        {country.flag} {country.name}
                      </Link>
                    ))}
                  </div>
                </details>
              )}
            </div>
          ))}

          <div className="mobile-login-section">
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <CurrencyLanguageSwitcher compact />
              <button
                type="button"
                className="pt-cart-btn"
                onClick={() => { setMobileMenuOpen(false); openCart(); }}
                aria-label={`Open booking cart (${cartCount} items)`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                {cartCount > 0 && <span className="pt-cart-badge">{cartCount}</span>}
              </button>
            </div>
            <button className="mobile-enquire-button" onClick={() => navigate('/enquiry')}>{t('nav.enquire')}</button>
            {isLoggedIn ? (
              <details className="mobile-dropdown user-mobile-dropdown">
                <summary className="nav-mobile-button" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '10px' }}>
                  <div className="profile-avatar" style={{ width: '28px', height: '28px', fontSize: '0.9rem' }}>
                    {userName ? userName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  {userName}
                </summary>
                <div className="mobile-dropdown-content" style={{ textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                  <Link to={userName?.toLowerCase() === 'admin' ? "/admin-dashboard" : "/user-dashboard"} className="mobile-dropdown-item">{t('nav.dashboard')}</Link>
                  <button onClick={handleLogout} className="mobile-dropdown-item" style={{ color: '#ef4444', background: 'none', border: 'none', width: '100%', cursor: 'pointer' }}>
                    {t('nav.logout')}
                  </button>
                </div>
              </details>
            ) : (
              <button className="mobile-login-button" onClick={() => navigate('/login')}>
                  <span className="login-button-text">{t('nav.login')}</span>
                  <div className="login-button-shine"></div>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
