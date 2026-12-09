import { useNavigate } from 'react-router-dom';
import { featuredCountries } from '../../data/global';
import { useLanguage } from '../../context/LanguageContext';

export default function PackagesGrid() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleButtonClick = (url) => {
    navigate(url);
  };

  return (
    <section className="section packages-section">
      <div className="container">
        <h2 className="section-title">{t('home.chooseYour')} <span>{t('home.journeyWord')}</span></h2>
        <p className="section-subtitle" style={{ color: '#cbd5e1' }}>{t('home.packagesSubtitle')}</p>
        <div className="packages-grid" id="packages-container">
          {featuredCountries.map((country, index) => {
            const slug = country.slug;
            return (
              <div key={index} className="package-card">
                <div className="package-header">
                  <div className="package-emoji">{country.flag}</div>
                  <h3 className="package-title">{country.name}</h3>
                </div>
                <div className="package-buttons">
                  <button 
                    className="package-btn package-btn-primary"
                    onClick={() => handleButtonClick(`/${slug}/day-tours`)}
                  >
                    <span className="btn-label">{t('nav.dayTours')}</span>
                    <span className="btn-info">{country.tourCount || '10+'} {t('home.toursCount')}</span>
                  </button>
                  <button 
                    className="package-btn package-btn-secondary"
                    onClick={() => handleButtonClick(`/${slug}/tour-packages`)}
                  >
                    <span className="btn-label">{t('nav.tourPackages')}</span>
                    <span className="btn-info">{country.packageCount || '5+'} {t('home.packagesCount')}</span>
                  </button>
                  <button 
                    className="package-btn package-btn-secondary"
                    onClick={() => handleButtonClick(`/${slug}/customized-packages`)}
                  >
                    <span className="btn-label">{t('nav.customizeTrip')}</span>
                    <span className="btn-custom-label">{t('home.planYourTrip')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
