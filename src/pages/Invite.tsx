import { Copy, Share2 } from 'lucide-react';
import { useMe, useStore } from '../store';
import { Avatar, BackBar, toast } from '../components/ui';
import { useT } from '../i18n';
import { POINTS, inviteCodeFor } from '../lib';

const SITE = 'https://dawit-bob.github.io/egeza/';

/** Invite-a-friend: both people earn points once the friend is verified and finishes a first task. */
export default function Invite() {
  const me = useMe()!;
  const users = useStore((s) => s.users);
  const t = useT();
  const code = me.inviteCode ?? inviteCodeFor(me.id);
  const link = `${SITE}?invite=${code}`;
  const friends = users.filter((u) => u.invitedBy === me.id);
  const text = t('Join me on Egeza, where neighbours help each other. Use my code {code}: {link}', { code, link });
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Egeza', text });
      else { await navigator.clipboard.writeText(text); toast(t('Copied')); }
    } catch { /* cancelled */ }
  };
  return (
    <div className="page no-tabs">
      <BackBar title={t('Invite friends')} />
      <div className="hero col" style={{ gap: 8, padding: 20, textAlign: 'center', alignItems: 'center' }}>
        <span className="z1" style={{ fontSize: 40 }}>💌</span>
        <h2 className="z1" style={{ margin: 0 }}>{t('Give {n}, get {n}', { n: POINTS.invite })}</h2>
        <span className="small muted z1">{t('When a friend joins with your code, verifies their Fayda ID and finishes a first task, you both get {n} points.', { n: POINTS.invite })}</span>
      </div>
      <div className="code-big" style={{ marginTop: 14 }}>{code}</div>
      <div className="row" style={{ gap: 8, marginTop: 10 }}>
        <button className="btn outline grow" onClick={async () => { try { await navigator.clipboard.writeText(code); toast(t('Copied')); } catch { toast(code); } }}><Copy size={17} /> {t('Copy code')}</button>
        <button className="btn primary grow" onClick={share}><Share2 size={17} /> {t('Share link')}</button>
      </div>
      <a className="btn block" style={{ marginTop: 8, background: '#25D366', color: '#fff' }} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a className="btn block" style={{ marginTop: 8, background: '#229ED9', color: '#fff' }} href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">Telegram</a>
      <div className="section-title">{t('Friends who joined')}</div>
      {friends.map((u) => (
        <div key={u.id} className="card row" style={{ gap: 10 }}>
          <Avatar user={u} size={34} /><b className="grow small">{u.name}</b>
          <span className={`badge ${u.inviteRewarded ? 'b-done' : 'b-progress'}`}>{u.inviteRewarded ? `+${POINTS.invite} ${t('pts')}` : !u.verified.id ? t('Not verified yet') : t('Waiting for first task')}</span>
        </div>
      ))}
      {!friends.length && <div className="card flat center small muted">{t('No friends yet. Share your code to get started.')}</div>}
      <p className="tiny muted center" style={{ marginTop: 12 }}>{t('Fair-play rules: one account per Fayda ID, up to {n} rewarded invites every 30 days, and no reward for accounts that are banned.', { n: POINTS.inviteMonthly })}</p>
    </div>
  );
}
