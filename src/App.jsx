import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect, useState, lazy, Suspense } from 'react'
import { Analytics } from '@vercel/analytics/react'
import './index.css'

import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Nav from './components/Nav'
import Footer from './components/Footer'
import SEO from './components/SEO'
import GlobalNetworkMonitor from './components/GlobalNetworkMonitor'

// ── Eagerly loaded (critical path) ──
import Home from './pages/Home'

// ── Lazy loaded (code-split into separate chunks) ──
const AboutPage = lazy(() => import('./pages/AboutPage'))
const SolutionPage = lazy(() => import('./pages/SolutionPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const AnalysisPage = lazy(() => import('./pages/AnalysisPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const TermsOfService = lazy(() => import('./pages/TermsOfService'))
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'))
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignUpPage = lazy(() => import('./pages/SignUpPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const EventRegistrationPage = lazy(() => import('./pages/EventRegistrationPage'))

// ── Loading Fallback ──
function PageLoader() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '60vh', color: 'var(--muted-foreground)',
      fontFamily: 'var(--ff-body)', fontSize: '0.95rem',
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: 40, height: 40, border: '3px solid var(--border)',
          borderTopColor: 'var(--primary)', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
          margin: '0 auto 1rem',
        }} />
        Loading...
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1)
      const target = document.getElementById(id)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

const REDIRECT_TO_HOME_PATHS = [
  '/renewable-energy-solutions',
  '/industrial-solar-energy',
  '/group-captive-solar',
  '/open-access-renewable-energy',
  '/renewable-energy-for-msmes',
]

function PageSEO() {
  const { pathname } = useLocation();
  const getSEO = (path) => {
    switch (path) {
      case '/':
        return {
          title: 'Renewable Energy Solutions India',
          description:
            'Sun Sutra is a leading renewable energy company in India led by CEO Aryan Dhangar and CTO Rohit Bej, offering industrial solar energy, group captive solar power, and open access solar for MSMEs.',
          keywords:
            'Renewable energy solutions India, Renewable energy company, clean energy solutions, Renewable energy solutions, Renewable power solutions India, Industrial solar energy, Solar power for industries, Group captive solar power, Group captive renewable energy, Open access renewable energy, Open access solar power, Renewable energy for MSMEs, Reduce industrial electricity costs, Sun Sutra Group, Aryan Dhangar, Aryan Dhangar CEO Sun Sutra, Rohit Bej, Rohit Bej CTO Sun Sutra',
          url: '/',
        };
      case '/about': return { title: 'About Us', description: 'Learn about Sun Sutra (Sun Sutra Group), led by Founder & CEO Aryan Dhangar and CTO Rohit Bej, delivering industrial solar energy, group captive solar power, and open access renewable energy in India.', keywords: 'About Sun Sutra, Sun Sutra leadership, Aryan Dhangar CEO Sun Sutra, Rohit Bej CTO Sun Sutra, Aryan Dhangar Founder, Rohit Bej, Sun Sutra Group, group captive solar power, open access renewable energy', url: '/about' };
      case '/solutions': return { title: 'Renewable & Industrial Solar Solutions', description: 'Explore industrial solar energy, group captive solar power, and open access solar power solutions designed to reduce industrial electricity costs in India.', url: '/solutions' };
      case '/contact': return { title: 'Contact Us', description: 'Partner with Sun Sutra for renewable energy solutions in India, industrial solar power, and custom open access procurement to reduce electricity costs.', url: '/contact' };
      case '/event-registration': return { title: 'Event Registration', description: 'Register for Sun Sutra’s upcoming live webinar on reducing electricity costs, solar and wind PPAs, rooftop solar, and renewable energy procurement options.', url: '/event-registration' };
      case '/analysis': return { title: 'Solar Cost Analysis', description: 'Detailed solar savings analysis and instant electricity cost reduction estimator for industries and MSMEs.', url: '/analysis' };
      case '/admin': return { title: 'Admin Dashboard', description: 'Sun Sutra Administration', url: '/admin', noindex: true };
      case '/login': return { title: 'Login', description: 'Login to your Sun Sutra account.', url: '/login', noindex: true };
      case '/signup': return { title: 'Sign Up', description: 'Create a new Sun Sutra account.', url: '/signup', noindex: true };
      case '/profile': return { title: 'Profile', description: 'Manage your Sun Sutra profile.', url: '/profile', noindex: true };
      case '/privacy': return { title: 'Privacy Policy', description: 'Privacy Policy of Sun Sutra.', url: '/privacy' };
      case '/terms': return { title: 'Terms of Service', description: 'Terms of Service for Sun Sutra.', url: '/terms' };
      case '/cookies': return { title: 'Cookie Policy', description: 'Cookie Policy for Sun Sutra.', url: '/cookies' };
      case '/refund': return { title: 'Refund Policy', description: 'Refund Policy for Sun Sutra.', url: '/refund' };
      default: return { title: 'Page Not Found', description: '404 - Page not found.', url: path, noindex: true };
    }
  }
  
  const seoData = getSEO(pathname);
  return <SEO {...seoData} />;
}

function Layout({ children }) {
  const { pathname } = useLocation()
  const isAdmin = pathname === '/admin'
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <>
      {/* Background Elements */}
      <div className="bg-text-container">
        {/* Dynamic Floating Elements */}
        <div className="ambient-orb orb-1"></div>
        <div className="ambient-orb orb-2"></div>

        <div className="bg-text-large">SUN SUTRA</div>
      </div>

      {/* Main Card */}
      {isAdmin ? (
         children 
      ) : (
        <div className={`main-app-card ${scrolled ? 'expanded' : ''}`}>
          <Nav />
          <main style={{ flex: '1', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 2 }}>
            <div key={pathname} className="page-transition-wrapper" style={{ flex: '1', display: 'flex', flexDirection: 'column' }}>
              {children}
            </div>
          </main>
          <Footer />
        </div>
      )}
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <PageSEO />
        <GlobalNetworkMonitor />
        <Layout>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              {REDIRECT_TO_HOME_PATHS.map((path) => (
                <Route key={path} path={path} element={<Navigate to="/" replace />} />
              ))}
              <Route path="/about" element={<AboutPage />} />
              <Route path="/solutions" element={<SolutionPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/event-registration" element={<EventRegistrationPage />} />
              <Route path="/events/register" element={<Navigate to="/event-registration" replace />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/analysis" element={<AnalysisPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/cookies" element={<CookiePolicy />} />
              <Route path="/refund" element={<RefundPolicy />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </Layout>
        <Analytics />
      </Router>
    </AuthProvider>
  )
}
