import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { globalImages, homePageContent, featuredCountries, brandInfo } from '../../data/global';
import { useHomepageConfig } from '../../services/homepageService';
import { useLanguage } from '../../context/LanguageContext';

export default function Hero() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { heroCountries } = useHomepageConfig();
  const { t } = useLanguage();

  // Only display countries toggled active/visible in the Admin Homepage manager
  const visibleCountries = heroCountries !== undefined ? heroCountries : featuredCountries;

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      const country = featuredCountries.find(c => lowerQuery.includes(c.name.toLowerCase()));
      
      if (country) {
        navigate(`/${country.slug}/destinations`);
      } else {
        alert(`Searching for: ${searchQuery}`);
      }
    }
  };

  return (
    <section className="hero" style={{ backgroundImage: `url(${globalImages.homeHeroBackground})` }}>
      <div className="hero-bg-text">PLANTRIPONLINE</div>
      <div className="hero-content">
        <h1 id="hero-heading">
          <span className="gradient-line">{t('hero.mainHeading', homePageContent.hero.mainHeading)}</span> <br /> <span className="gradient-line">{t('hero.with')}</span>
          {' '}
          <span className="brand">
            <span className="main plantrip">{brandInfo.displayName.part1}</span>
            <span className="accent o">{brandInfo.displayName.accent}</span>
            <span className="main nline">{brandInfo.displayName.part2}</span>
          </span>
        </h1>
        <p id="hero-subheading">{t('hero.subheading', homePageContent.hero.subheading)}</p>
        
        <form className="search-bar" onSubmit={handleSearch}>
          <input 
            type="text" 
            id="search-placeholder"
            placeholder={t('hero.searchPlaceholder', homePageContent.hero.searchPlaceholder)} 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" id="search-button">
            {t('hero.searchButton', homePageContent.hero.searchButtonText)}
          </button>
        </form>
      </div>

      {visibleCountries.length > 0 && (
        <div className="hero-destinations">
          <p>{t('hero.popularDestinations')}</p>
          <div className="hero-destinations-list" id="hero-destinations-list">
            {visibleCountries.map(country => (
              <span key={country.slug}>
                <a href={`/${country.slug}`}>{country.name}</a>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
