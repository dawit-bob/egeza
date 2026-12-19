import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMe, useStore } from '../store';
import { Empty, TaskCard } from '../components/ui';
import { money } from '../lib';

export default function MyTasks() {
  const me = useMe()!;
  const tasks = useStore((s) => s.tasks);
  const offers = useStore((s) => s.offers);
  const txs = useStore((s) => s.transactions);
  const [tab, setTab] = useState<'posted' | 'doing' | 'offers'>('posted');

  const posted = tasks.filter((t) => t.posterId === me.id);
  const doing = tasks.filter((t) => t.doerId === me.id);
  const myOffers = offers.filter((o) => o.doerId === me.id && o.status === 'pending');
  const active = (l: typeof tasks) => [...l].sort((a, b) => rank(a.status) - rank(b.status) || b.createdAt - a.createdAt);
  const held = posted.filter((t) => t.escrow === 'held' || t.escrow === 'locked').reduce((a, t) => a + t.budget, 0);
  const earned = txs.filter((t) => t.userId === me.id && (t.type === 'payout' || t.type === 'fee')).reduce((a, t) => a + t.amount, 0);

  return (
    <div className="page">
      <h1>My tasks</h1>
      <div className="row">
        <div className="stat"><div className="tiny muted bold">In escrow</div><div className="v">{money(held)}</div></div>
        <div className="stat"><div className="tiny muted bold">Earned</div><div className="v">{money(earned)}</div></div>
        <div className="stat"><div className="tiny muted bold">Active</div><div className="v">{[...posted, ...doing].filter((t) => ['open', 'in_progress', 'pending_review', 'disputed'].includes(t.status)).length}</div></div>
      </div>
      <div className="seg">
        <button className={tab === 'posted' ? 'on' : ''} onClick={() => setTab('posted')}>Posted ({posted.length})</button>
        <button className={tab === 'doing' ? 'on' : ''} onClick={() => setTab('doing')}>Doing ({doing.length})</button>
        <button className={tab === 'offers' ? 'on' : ''} onClick={() => setTab('offers')}>Offers ({myOffers.length})</button>
      </div>
      {tab === 'posted' && (posted.length ? active(posted).map((t) => <TaskCard key={t.id} task={t} />) : <Empty emoji="📝" title="No tasks posted yet" text="Post your first task and get offers in minutes." action={<Link to="/post" className="btn primary sm">Post a task</Link>} />)}
      {tab === 'doing' && (doing.length ? active(doing).map((t) => <TaskCard key={t.id} task={t} />) : <Empty emoji="🧰" title="No assigned tasks yet" text="Browse open tasks and make offers to start earning." action={<Link to="/" className="btn primary sm">Find tasks</Link>} />)}
      {tab === 'offers' && (myOffers.length ? myOffers.map((o) => {
        const t = tasks.find((x) => x.id === o.taskId)!;
        return (
          <div key={o.id} className="col" style={{ gap: 6 }}>
            <span className="small muted">You offered <b style={{ color: 'var(--ink)' }}>{money(o.amount)}</b></span>
            <TaskCard task={t} />
          </div>
        );
      }) : <Empty emoji="🤝" title="No pending offers" />)}
    </div>
  );
}

function rank(s: string) {
  return ['disputed', 'pending_review', 'in_progress', 'open', 'completed', 'cancelled'].indexOf(s);
}
