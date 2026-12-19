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
import { LiveView, SafetyCenter, VerifyFayda } from './pages/Safety';
import Rewards from './pages/Rewards';
import { TripDetail, Trips } from './pages/Trips';
import Admin from './pages/Admin';
import { GroupDetail, Groups } from './pages/Groups';
import { Board, ItemDetail } from './pages/Board';
import { RideDetail, Rides } from './pages/Rides';
import { Buddies, MeetupDetail } from './pages/Buddies';
import { Community, EventDetail } from './pages/Community';
import Invite from './pages/Invite';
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

/** Shows a system notification for new in-app alerts when the user turned push on. */
function PushBridge() {
  const t = useT();
  useEffect(() => useStore.subscribe((st, prev) => {
    if (st.notifications === prev.notifications || !('Notification' in window) || window.Notification.permission !== 'granted') return;
    const me = st.users.find((u) => u.id === st.meId);
    if (!me?.notify?.push) return;
    const seen = new Set(prev.notifications.map((n) => n.id));
    for (const n of st.notifications) {
      if (seen.has(n.id) || n.userId !== me.id || !(n.kind === 'safety' || me.notify.kinds.includes(n.kind))) continue;
      try { new window.Notification('Egeza', { body: t(n.text, n.params), icon: 'icons/icon-192.png', tag: n.id }); } catch { /* some browsers only allow it from a service worker */ }
    }
  }), [t]);
  return null;
}

function Shell() {
  const meId = useStore((s) => s.meId);
  const needsId = useStore((s) => { const u = s.users.find((x) => x.id === s.meId); return !!u && u.role === 'member' && !u.verified.id; });
  const tick = useStore((s) => s.tick);
  const { pathname } = useLocation();
  const lang = useLang((s) => s.lang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { tick(); const i = setInterval(tick, 15000); return () => clearInterval(i); }, [tick]);
  // The trusted-contact live page works without an account.
  if (pathname.startsWith('/live/')) return <><Routes><Route path="/live/:token" element={<LiveView />} /></Routes><Toaster /></>;
  if (!meId) return <><Welcome /><Toaster /></>;
  if (needsId) return <><VerifyFayda /><Toaster /></>;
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
        <Route path="/safety" element={<SafetyCenter />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/trips" element={<Trips />} />
        <Route path="/trips/:id" element={<TripDetail />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/groups/:id" element={<GroupDetail />} />
        <Route path="/board" element={<Board />} />
        <Route path="/board/:id" element={<ItemDetail />} />
        <Route path="/rides" element={<Rides />} />
        <Route path="/rides/:id" element={<RideDetail />} />
        <Route path="/buddies" element={<Buddies />} />
        <Route path="/buddies/:id" element={<MeetupDetail />} />
        <Route path="/community" element={<Community />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/invite" element={<Invite />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <PushBridge />
      <TabBar hideOnMobile={!showTabs} />
      {showTabs && <IOSInstallHint />}
      <Toaster />
    </>
  );
}

export default function App() {
  return <HashRouter><Shell /></HashRouter>;
}
