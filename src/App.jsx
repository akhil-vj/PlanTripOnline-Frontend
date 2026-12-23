import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/layout/Layout'
import CountryLayout from './components/country/CountryLayout'
import HomePage from './pages/HomePage'
import AboutPage from './pages/AboutPage'
import ContactPage from './pages/ContactPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import AdminDashboard from './pages/AdminDashboard'
import UserDashboard from './pages/UserDashboard'
import FaqPage from './pages/FaqPage'
import PrivacyPage from './pages/PrivacyPage'
import TermsPage from './pages/TermsPage'
import CookiesPage from './pages/CookiesPage'
import EnquiryPage from './pages/EnquiryPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import NotFoundPage from './pages/NotFoundPage'
import CountryPage from './pages/country/CountryPage'
import DayTours from './components/country/DayTours'
import TourPackages from './components/country/TourPackages'
import Hotels from './components/country/Hotels'
import HotelDetail from './components/country/HotelDetail'
import Destinations from './components/country/Destinations'
import DestinationDetail from './components/country/DestinationDetail'
import Transfers from './components/country/Transfers'
import CustomizedPackages from './components/country/CustomizedPackages'
import TourDetail from './components/country/TourDetail'
import TransferDetail from './components/country/TransferDetail'
import PackageDetail from './components/country/PackageDetail'
import ScrollToTop from './components/ScrollToTop'
import BookingCartDrawer from './components/layout/BookingCartDrawer'
import PlanTripPage from './pages/PlanTripPage'
import DestinationToursPage from './pages/DestinationToursPage'
import BookingPage from './pages/BookingPage'

export default function App() {
  return (
    <>
      <ScrollToTop />
      <BookingCartDrawer />
      <Routes>
        {/* Auth and Dashboard Routes without Header/Footer */}
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignupPage />} />
        {/* ── Admin Dashboard — explicit sub-routes beat /:country/* in RR scoring ── */}
        {[
          '', 'home-page', 'bookings', 'enquiries', 'users', 'promo-codes',
          'day-tours', 'tour-packages', 'hotels', 'transfers', 'destinations',
          'reviews', 'settings', 'offices', 'countries', 'profile',
        ].map(sub => (
          <Route
            key={`admin-${sub}`}
            path={sub ? `admin-dashboard/${sub}` : 'admin-dashboard'}
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
        ))}

        {/* ── User Dashboard ─────────────────────────────────────────────────── */}
        <Route path="user-dashboard/*" element={
          <ProtectedRoute userOnly>
            <UserDashboard />
          </ProtectedRoute>
        } />

        <Route path="enquiry" element={<EnquiryPage />} />
        <Route path="plan-trip" element={<PlanTripPage />} />
        <Route path="destination-tours" element={<DestinationToursPage />} />
        <Route path="book-trip" element={
          <ProtectedRoute>
            <BookingPage />
          </ProtectedRoute>
        } />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="cookies" element={<CookiesPage />} />

          <Route path=":country" element={<CountryLayout />}>
            <Route index element={<CountryPage />} />
            <Route path="day-tours" element={<DayTours />} />
            <Route path="tour-packages" element={<TourPackages />} />
            <Route path="hotels" element={<Hotels />} />
            <Route path="hotels/:hotelSlug" element={<HotelDetail />} />
            <Route path="destinations" element={<Destinations />} />
            <Route path="destinations/:destSlug" element={<DestinationDetail />} />
            <Route path="transfers" element={<Transfers />} />
            <Route path="transfers/:transferSlug" element={<TransferDetail />} />
            <Route path="customized-packages" element={<CustomizedPackages />} />
            <Route path="tours/:tourSlug" element={<TourDetail />} />
            <Route path="package/:packageSlug" element={<PackageDetail />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
