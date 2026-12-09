import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { LocaleProvider } from '@/i18n/LocaleProvider';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { PreferencesProvider } from '@/providers/PreferencesProvider';
import { PlayerProvider } from '@/providers/PlayerProvider';
import { LibraryProvider } from '@/providers/LibraryProvider';
import { FavouritesProvider } from '@/providers/FavouritesProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { PlayerBar } from '@/components/layout/PlayerBar';
import HomePage from '@/pages/HomePage';
import QuranIndexPage from '@/pages/QuranIndexPage';
import ReaderPage from '@/pages/ReaderPage';
import ListenPage from '@/pages/ListenPage';
import HadithPage from '@/pages/HadithPage';
import HadithCollectionPage from '@/pages/HadithCollectionPage';
import TafsirPage from '@/pages/TafsirPage';
import TafsirReaderPage from '@/pages/TafsirReaderPage';
import AzkarPage from '@/pages/AzkarPage';
import AzkarCategoryPage from '@/pages/AzkarCategoryPage';
import GalleryPage from '@/pages/GalleryPage';
import NotFoundPage from '@/pages/NotFoundPage';
import FavouritesPage from '@/pages/FavouritesPage';
import CompetitionsPage from '@/pages/CompetitionsPage';
import CompetitionPage from '@/pages/CompetitionPage';
import SignInPage from '@/pages/SignInPage';
import RegisterPage from '@/pages/RegisterPage';
import VerifyPage from '@/pages/VerifyPage';
import ForgotPage from '@/pages/ForgotPage';
import ResetPage from '@/pages/ResetPage';
import AccountPage from '@/pages/AccountPage';
import AdminLayout from '@/pages/admin/AdminLayout';
import NotificationsPage from '@/pages/NotificationsPage';
import SearchPage from '@/pages/SearchPage';
import ReviewQueuePage from '@/pages/admin/ReviewQueuePage';
import AuthoringPage from '@/pages/admin/AuthoringPage';
import AdminCompetitionsPage from '@/pages/admin/AdminCompetitionsPage';
import CompetitionEntriesPage from '@/pages/admin/CompetitionEntriesPage';
import LicencesPage from '@/pages/admin/LicencesPage';
import AuditPage from '@/pages/admin/AuditPage';
import UsersPage from '@/pages/admin/UsersPage';
/** Route changes should start at the top of the new page. */
function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [pathname]);
    return null;
}
/**
 * Provider order matters:
 *   Theme -> Locale -> Preferences -> Player
 * The player reads the chosen reciter from Preferences.
 */
export default function App() {
    return (<ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
        <PreferencesProvider>
          <LibraryProvider>
            <FavouritesProvider>
            <PlayerProvider>
            <ScrollToTop />
            <div className="flex min-h-dvh flex-col">
              <Header />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />}/>
                  <Route path="/quran" element={<QuranIndexPage />}/>
                  <Route path="/quran/:surahNumber" element={<ReaderPage />}/>
                  <Route path="/listen" element={<ListenPage />}/>
                  <Route path="/hadith" element={<HadithPage />}/>
                  <Route path="/hadith/:collectionId" element={<HadithCollectionPage />}/>
                  <Route path="/tafsir" element={<TafsirPage />}/>
                  <Route path="/tafsir/:slug" element={<TafsirReaderPage />}/>
                  <Route path="/azkar" element={<AzkarPage />}/>
                  <Route path="/azkar/:slug" element={<AzkarCategoryPage />}/>
                  <Route path="/gallery" element={<GalleryPage />}/>
                  <Route path="/favourites" element={<FavouritesPage />}/>
                  <Route path="/competitions" element={<CompetitionsPage />}/>
                  <Route path="/competitions/:slug" element={<CompetitionPage />}/>
                  <Route path="/signin" element={<SignInPage />}/>
                  <Route path="/register" element={<RegisterPage />}/>
                  <Route path="/verify" element={<VerifyPage />}/>
                  <Route path="/forgot" element={<ForgotPage />}/>
                  <Route path="/reset" element={<ResetPage />}/>
                  <Route path="/account" element={<AccountPage />}/>
                  <Route path="/notifications" element={<NotificationsPage />}/>
                  <Route path="/search" element={<SearchPage />}/>
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<ReviewQueuePage />}/>
                    <Route path="authoring" element={<AuthoringPage />}/>
                    <Route path="licences" element={<LicencesPage />}/>
                    <Route path="audit" element={<AuditPage />}/>
                    <Route path="users" element={<UsersPage />}/>
                    <Route path="competitions" element={<AdminCompetitionsPage />}/>
                    <Route path="competitions/:id" element={<CompetitionEntriesPage />}/>
                  </Route>
                  <Route path="*" element={<NotFoundPage />}/>
                </Routes>
              </main>
              <Footer />
              <PlayerBar />
              </div>
            </PlayerProvider>
            </FavouritesProvider>
          </LibraryProvider>
        </PreferencesProvider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>);
}
