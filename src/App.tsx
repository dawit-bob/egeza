import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Share, X } from 'lucide-react';
import { useStore } from './store';
import { ScrollTop, TabBar, Toaster } from './components/ui';
import Welcome from './pages/Welcome';
import Explore from './pages/Explore';
import TaskDetail from './pages/TaskDetail';
import PostTask from './pages/PostTask';
import MyTasks from './pages/MyTasks';
import { Chat, Inbox } from './pages/Chat';
import DisputePage from './pages/Dispute';
import { Account, Notifications, SupportDesk, UserProfile, Wallet } from './pages/Account';
import { isIOS, isNativeApp, isStandalone } from './pwa';
import { useLang, useT } from './i18n';

function IOSInstallHint() {
  const t = useT();
  const [show, setShow] = useState(() => isIOS() && !isStandalone() && !isNativeApp() && !localStorage.getItem('egeza-ios-hint'));
  if (!show) return null;
  return (
    <div className="card row small fade-in" style={{ position: 'fixed', left: 12, right: 12, bottom: 96, zIndex: 30, maxWidth: 496, margin: '0 auto' }}>
      <Share size={22} color="var(--primary-dark)" />
      <span className="grow">{t('Install Egeza on your iPhone: tap Share, then Add to Home Screen.')}</span>
      <button onClick={() => { localStorage.setItem('egeza-ios-hint', '1'); setShow(false); }} aria-label={t('Dismiss')}><X size={18} /></button>
    </div>
  );
}

function Shell() {
  const meId = useStore((s) => s.meId);
  const tick = useStore((s) => s.tick);
  const { pathname } = useLocation();
  const lang = useLang((s) => s.lang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { tick(); const i = setInterval(tick, 15000); return () => clearInterval(i); }, [tick]);
  if (!meId) return <><Welcome /><Toaster /></>;
  const showTabs = ['/', '/my', '/inbox', '/me'].includes(pathname);
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Explore />} />
        <Route path="/task/:id" element={<TaskDetail />} />
        <Route path="/post" element={<PostTask />} />
        <Route path="/my" element={<MyTasks />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/chat/:id" element={<Chat />} />
        <Route path="/dispute/:id" element={<DisputePage />} />
        <Route path="/me" element={<Account />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/user/:id" element={<UserProfile />} />
        <Route path="/support" element={<SupportDesk />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TabBar hideOnMobile={!showTabs} />
      {showTabs && <IOSInstallHint />}
      <Toaster />
    </>
  );
}

export default function App() {
  return <HashRouter><Shell /></HashRouter>;
}
