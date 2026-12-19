import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMe, useStore } from '../store';
import { Empty, LangPicker, TaskCard } from '../components/ui';
import { amt, money } from '../lib';
import { useT } from '../i18n';

export default function MyTasks() {
  const me = useMe()!;
  const tasks = useStore((s) => s.tasks);
  const offers = useStore((s) => s.offers);
  const txs = useStore((s) => s.transactions);
  const t = useT();
  const [tab, setTab] = useState<'posted' | 'doing' | 'offers'>('posted');

  const posted = tasks.filter((t) => t.posterId === me.id);
  const doing = tasks.filter((t) => t.doerId === me.id);
  const myOffers = offers.filter((o) => o.doerId === me.id && o.status === 'pending');
  const active = (l: typeof tasks) => [...l].sort((a, b) => rank(a.status) - rank(b.status) || b.createdAt - a.createdAt);
  const held = posted.filter((t) => (t.currency ?? 'ETB') === 'ETB').filter((t) => t.escrow === 'held' || t.escrow === 'locked').reduce((a, t) => a + t.budget, 0);
  const earned = txs.filter((t) => t.userId === me.id && (t.type === 'payout' || t.type === 'fee')).reduce((a, t) => a + t.amount, 0);

  return (
    <div className="page wide">
      <div className="page-head"><h1>{t('My tasks')}</h1><LangPicker /></div>
      <div className="row">
        <div className="stat"><div className="tiny muted bold">{t('In escrow')}</div><div className="v">{money(held)}</div></div>
        <div className="stat"><div className="tiny muted bold">{t('Earned')}</div><div className="v">{money(earned)}</div></div>
        <div className="stat"><div className="tiny muted bold">{t('Active')}</div><div className="v">{[...posted, ...doing].filter((x) => ['open', 'in_progress', 'pending_review', 'disputed'].includes(x.status)).length}</div></div>
      </div>
      <div className="seg">
        <button className={tab === 'posted' ? 'on' : ''} onClick={() => setTab('posted')}>{t('Posted ({n})', { n: posted.length })}</button>
        <button className={tab === 'doing' ? 'on' : ''} onClick={() => setTab('doing')}>{t('Doing ({n})', { n: doing.length })}</button>
        <button className={tab === 'offers' ? 'on' : ''} onClick={() => setTab('offers')}>{t('Offers ({n})', { n: myOffers.length })}</button>
      </div>
      {tab === 'posted' && (posted.length ? <div className="grid">{active(posted).map((x) => <TaskCard key={x.id} task={x} />)}</div> : <Empty emoji="📝" title={t('No tasks posted yet')} text={t('Post your first task and get offers in minutes.')} action={<Link to="/post" className="btn primary sm">{t('Post a task')}</Link>} />)}
      {tab === 'doing' && (doing.length ? <div className="grid">{active(doing).map((x) => <TaskCard key={x.id} task={x} />)}</div> : <Empty emoji="🧰" title={t('No assigned tasks yet')} text={t('Browse open tasks and make offers to start earning.')} action={<Link to="/" className="btn primary sm">{t('Find tasks')}</Link>} />)}
      {tab === 'offers' && (myOffers.length ? <div className="grid">{myOffers.map((o) => {
        const task = tasks.find((x) => x.id === o.taskId);
        if (!task) return null;
        return (
          <div key={o.id} className="col" style={{ gap: 6 }}>
            <span className="small muted">{t('You offered {amount}', { amount: amt(o.amount, task.currency, t) })}</span>
            <TaskCard task={task} />
          </div>
        );
      })}</div> : <Empty emoji="🤝" title={t('No pending offers')} />)}
    </div>
  );
}

function rank(s: string) {
  return ['disputed', 'pending_review', 'in_progress', 'open', 'completed', 'cancelled'].indexOf(s);
}
