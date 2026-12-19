import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ImagePlus, MapPin, Plus } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, Sheet, UserRating, toast } from '../components/ui';
import { useT } from '../i18n';
import { ITEM_KINDS, ago, compressImage } from '../lib';
import type { BoardItem } from '../types';
import { Composer, MessageList } from './Chat';

const ITEM_EMOJI: Record<string, string> = { Clothes: '👕', Tools: '🔧', 'Baby items': '🍼', Books: '📚', Kitchen: '🍳', Furniture: '🪑', Other: '📦' };

/** Can this user see the item? Group items are for verified members only. */
function useVisible() {
  const me = useMe()!;
  const s = useStore();
  return (it: BoardItem) => {
    if (it.userId === me.id || me.role !== 'member') return true;
    const owner = s.users.find((u) => u.id === it.userId);
    if (!owner || me.blocked.includes(owner.id) || owner.blocked.includes(me.id)) return false;
    return !it.groupId || !!s.groups.find((g) => g.id === it.groupId)?.members.some((m) => m.userId === me.id && m.status === 'verified');
  };
}

export function Board() {
  const me = useMe()!;
  const items = useStore((s) => s.items);
  const t = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [kind, setKind] = useState<'all' | 'give' | 'lend'>('all');
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState(params.get('new') === '1');
  const visible = useVisible();
  const list = items.filter((x) => x.status !== 'done' && visible(x) && (kind === 'all' || x.kind === kind) && (!cat || x.category === cat));
  return (
    <div className="page no-tabs">
      <BackBar title={t('Give and borrow')} right={me.role === 'member' ? <button className="icon-btn" aria-label={t('Share an item')} onClick={() => setOpen(true)}><Plus size={20} /></button> : undefined} />
      <div className="hero col" style={{ gap: 6, padding: 18 }}>
        <b style={{ position: 'relative', zIndex: 1, fontSize: 17 }}>{t('Free things from neighbours')}</b>
        <span className="small muted" style={{ position: 'relative', zIndex: 1 }}>{t('Give away what you no longer need, or lend tools and baby items. No money changes hands. You earn points when you give.')}</span>
        {me.role === 'member' && <button className="btn primary sm" style={{ alignSelf: 'flex-start', position: 'relative', zIndex: 1, marginTop: 6 }} onClick={() => setOpen(true)}><Plus size={16} /> {t('Share an item')}</button>}
      </div>
      <div className="seg" style={{ marginTop: 12 }}>
        {(['all', 'give', 'lend'] as const).map((k) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{k === 'all' ? t('All') : k === 'give' ? t('Free to keep') : t('To borrow')}</button>)}
      </div>
      <div className="chips">
        <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>{t('All')}</button>
        {ITEM_KINDS.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{ITEM_EMOJI[c]} {t(c)}</button>)}
      </div>
      <div className="grid">{list.map((x) => <ItemCard key={x.id} item={x} />)}</div>
      {!list.length && <Empty emoji="🤲" title={t('Nothing here yet')} text={t('Be the first to share something with your neighbours.')} />}
      <ItemSheet open={open} onClose={() => setOpen(false)} groupId={params.get('group') ?? ''} onDone={(id) => nav(`/board/${id}`)} />
    </div>
  );
}

export function ItemCard({ item }: { item: BoardItem }) {
  const s = useStore();
  const now = useNow();
  const t = useT();
  const u = s.users.find((x) => x.id === item.userId);
  return (
    <Link to={`/board/${item.id}`} className="card row fade-in" style={{ gap: 12, alignItems: 'flex-start' }}>
      {item.photo ? <img className="item-thumb" src={item.photo} alt="" /> : <span className="item-thumb">{ITEM_EMOJI[item.category] ?? '📦'}</span>}
      <div className="grow col" style={{ gap: 4, minWidth: 0 }}>
        <b className="ellipsis">{item.title}</b>
        <span className="tiny muted ellipsis">{u?.name.split(' ')[0]} · <MapPin size={11} /> {item.area} · {ago(item.createdAt, now, t)}</span>
        <div className="row" style={{ gap: 6 }}>
          <span className={`type-badge ${item.kind === 'give' ? 'type-free' : 'type-pts'}`}>{item.kind === 'give' ? `💛 ${t('Free to keep')}` : `🔁 ${t('To borrow')}`}</span>
          {item.status === 'reserved' && <span className="badge b-progress">{t('Reserved')}</span>}
        </div>
      </div>
    </Link>
  );
}

function ItemSheet({ open, onClose, onDone, groupId: g0 }: { open: boolean; onClose: () => void; onDone: (id: string) => void; groupId: string }) {
  const me = useMe()!;
  const s = useStore();
  const t = useT();
  const [kind, setKind] = useState<'give' | 'lend'>('give');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState('Clothes');
  const [area, setArea] = useState(me.location.split(',')[0]);
  const [photo, setPhoto] = useState<string | undefined>();
  const [groupId, setGroupId] = useState(g0);
  const myGroups = s.groups.filter((g) => g.members.some((m) => m.userId === me.id && m.status === 'verified'));
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Share an item')}</h2>
      <div className="seg">
        <button className={kind === 'give' ? 'on' : ''} onClick={() => setKind('give')}>💛 {t('Give away')}</button>
        <button className={kind === 'lend' ? 'on' : ''} onClick={() => setKind('lend')}>🔁 {t('Lend')}</button>
      </div>
      <div className="field"><label>{t('What is it?')}</label><input className="input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'give' ? t('e.g. Kids’ winter jacket, size 6') : t('e.g. Electric drill')} /></div>
      <div className="chips" style={{ marginTop: 0 }}>{ITEM_KINDS.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{ITEM_EMOJI[c]} {t(c)}</button>)}</div>
      <div className="field"><label>{t('Details')} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={500} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t('Condition, size, when it can be picked up…')} /></div>
      <div className="field"><label>{t('Pickup area')}</label><input className="input" maxLength={60} value={area} onChange={(e) => setArea(e.target.value)} /></div>
      {myGroups.length > 0 && <div className="field"><label>{t('Who can see it')}</label><select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">{t('Everyone nearby')}</option>{myGroups.map((g) => <option key={g.id} value={g.id}>{t('Only {group}', { group: g.name })}</option>)}</select></div>}
      <label className="btn outline block">
        <ImagePlus size={18} /> {photo ? t('Change photo') : t('Add a photo')}
        <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f || !f.type.startsWith('image/')) return; try { setPhoto(await compressImage(f)); } catch { /* unreadable */ } }} />
      </label>
      {photo && <img className="item-photo" src={photo} alt="" />}
      <button className="btn primary block" disabled={title.trim().length < 3 || area.trim().length < 2} onClick={() => {
        const r = s.postItem({ kind, title, description: desc, category: cat, area, photo, groupId });
        if (typeof r === 'object') return toast(t(r.error));
        toast(t('Shared with your neighbours')); setTitle(''); setDesc(''); setPhoto(undefined); onClose(); onDone(r);
      }}>{t('Share')}</button>
    </Sheet>
  );
}

export function ItemDetail() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const nav = useNavigate();
  const visible = useVisible();
  const [ask, setAsk] = useState(false);
  const [msg, setMsg] = useState('');
  const it = s.items.find((x) => x.id === id);
  if (!it || !visible(it)) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title={t('Item not found')} /></div>;
  const owner = s.users.find((u) => u.id === it.userId)!;
  const mine = it.userId === me.id;
  const asked = it.requests.some((r) => r.userId === me.id);
  const inThread = !!it.reservedFor && (mine || it.reservedFor === me.id);
  const group = it.groupId && s.groups.find((g) => g.id === it.groupId);
  return (
    <div className="page no-tabs" style={{ paddingBottom: inThread ? 100 : undefined }}>
      <BackBar title={it.kind === 'give' ? t('Free to keep') : t('To borrow')} />
      {it.photo && <img className="item-photo" src={it.photo} alt={it.title} />}
      <div className="card col" style={{ gap: 8, marginTop: it.photo ? 12 : 0 }}>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <span className={`type-badge ${it.kind === 'give' ? 'type-free' : 'type-pts'}`}>{it.kind === 'give' ? `💛 ${t('Free to keep')}` : `🔁 ${t('To borrow')}`}</span>
          <span className="badge b-muted">{ITEM_EMOJI[it.category]} {t(it.category)}</span>
          {group && <span className="badge b-open">🏢 {group.name}</span>}
          {it.status === 'reserved' && <span className="badge b-progress">{t('Reserved')}</span>}
          {it.status === 'done' && <span className="badge b-done">{it.kind === 'give' ? t('Given') : t('Lent')}</span>}
        </div>
        <h2 style={{ margin: 0 }}>{it.title}</h2>
        {it.description && <p className="small" style={{ margin: 0 }}>{it.description}</p>}
        <span className="small muted"><MapPin size={13} /> {it.area} · {ago(it.createdAt, now, t)}</span>
        <Link to={`/user/${owner.id}`} className="row" style={{ marginTop: 4 }}><Avatar user={owner} size={36} /><div className="grow col" style={{ gap: 2 }}><b className="small">{owner.name}</b><UserRating userId={owner.id} /></div></Link>
      </div>

      {mine && it.status === 'available' && (
        <>
          <div className="section-title">{t('Who wants it')}</div>
          {it.requests.map((r) => { const u = s.users.find((x) => x.id === r.userId); return (
            <div key={r.userId} className="card col" style={{ gap: 8 }}>
              <div className="row"><Avatar user={u} size={32} /><div className="grow col" style={{ gap: 0 }}><b className="small">{u?.name}</b><UserRating userId={r.userId} /></div></div>
              {r.message && <span className="small">“{r.message}”</span>}
              <button className="btn primary sm" onClick={() => { const x = s.reserveItem(it.id, r.userId); if (x.error) return toast(t(x.error)); toast(t('Reserved for {name}', { name: u?.name.split(' ')[0] ?? '' })); }}>{t('Reserve for {name}', { name: u?.name.split(' ')[0] ?? '' })}</button>
            </div>
          ); })}
          {!it.requests.length && <div className="card flat center small muted">{t('No requests yet. Neighbours will see your item.')}</div>}
        </>
      )}

      {inThread && it.status === 'reserved' && (
        <>
          <div className="note small" style={{ marginTop: 12 }}>{t('Meet in a safe public place. Never pay for a free item.')}</div>
          {mine && <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => { s.completeItem(it.id); toast(t('Thank you for helping a neighbour! 💛')); }}>{it.kind === 'give' ? t('Mark as given') : t('Mark as lent')}</button>}
          <div className="section-title">{t('Messages')}</div>
          <MessageList threadId={`item:${it.id}`} />
          <Composer threadId={`item:${it.id}`} />
        </>
      )}

      {!mine && me.role === 'member' && it.status === 'available' && (
        <div className="sticky-actions">
          {asked ? <button className="btn outline grow" disabled>{t('Request sent')}</button> : <button className="btn primary grow" onClick={() => setAsk(true)}>{it.kind === 'give' ? t('I’d like this') : t('Ask to borrow')}</button>}
        </div>
      )}
      {(mine || me.role === 'admin') && it.status !== 'done' && (
        <button className="btn ghost block" style={{ marginTop: 16 }} onClick={() => { s.removeItem(it.id); toast(t('Removed')); nav('/board'); }}>{t('Remove item')}</button>
      )}

      <Sheet open={ask} onClose={() => setAsk(false)}>
        <h2>{it.kind === 'give' ? t('I’d like this') : t('Ask to borrow')}</h2>
        <div className="field"><label>{t('Message to {name}', { name: owner.name.split(' ')[0] })} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={300} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t('When could you pick it up?')} /></div>
        <button className="btn primary block" onClick={() => { const r = s.requestItem(it.id, msg); if (r.error) return toast(t(r.error)); setAsk(false); toast(t('Request sent')); }}>{t('Send request')}</button>
      </Sheet>
    </div>
  );
}
