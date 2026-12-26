import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Trash2 } from 'lucide-react';
import { GRADES } from '../../shared/price.js';
import { call, date, useApp, useLoad } from '../api';
import { Field, Grades, Modal, Note, Spin } from '../ui';
import { about, Picker, tenge, type Order } from './Price';

/** Transfers that teachers have reported. The administrator looks into Kaspi and answers. */
export function Payments({ changed }: { changed: () => void }) {
  const { toast } = useApp(), { data, error, reload } = useLoad<{ orders: Order[] }>('orders'), [busy, setBusy] = useState(''), [pic, setPic] = useState('');
  const decide = async (o: Order, approve: boolean) => {
    const note = approve ? '' : prompt('Неге қабылданбады? Ұстаз осыны көреді.', 'Каспиде төлем табылмады.'); if (note === null) return;
    if (approve && !confirm(`Каспиге ${tenge(o.amount)} түскенін тексердіңіз бе? Код: ${o.code}, жіберуші: ${o.payer}.`)) return;
    setBusy(o.id); try { await call('POST', 'orders', { id: o.id, approve, note }); toast(approve ? 'Сынып ашылды' : 'Төлем қабылданбады') } catch (e) { toast((e as Error).message, true) } setBusy(''); reload(); changed();
  };
  if (error) return <Note bad>{error}</Note>; if (!data) return <Spin />;
  return <>{data.orders.length ? <ul className="cards">{data.orders.map(o => <li key={o.id} className={o.status}><div><b>{tenge(o.amount)}, код {o.code}</b><span>{o.name}, {o.email}</span><span>{about(o)}{o.amount > 0 && `. Каспиде жіберуші: ${o.payer}`}</span>{o.promo && <span>Промокод {o.promo}, −{o.off} %</span>}{o.note && <p>{o.note}</p>}<small>{date(o.sent)}{o.status === 'paid' && '. Ашылды'}{o.status === 'rejected' && '. Қабылданбады'}</small></div>
    <div className="row">{o.receipt > 0 && <button className="btn plain" onClick={() => call<{ receipt: string }>('GET', 'receipt?id=' + o.id).then(r => setPic(r.receipt), e => toast(e.message, true))}>Чекті көру</button>}{o.status === 'sent' && <><button className="btn" disabled={Boolean(busy)} onClick={() => decide(o, true)}><Check size={18} />Ақша түсті, ашу</button><button className="btn plain" disabled={Boolean(busy)} onClick={() => decide(o, false)}>Қабылдамау</button></>}</div></li>)}</ul> : <p className="empty">Төлем жоқ. Ұстаз «Төледім» дегенде осында шығады.</p>}
    {pic && <Modal title="Чек" close={() => setPic('')}><img src={pic} alt="Төлем чегі" /></Modal>}</>;
}
/** Opens or closes grades by hand, for cash, gifts and mistakes. */
export function Access({ who, close }: { who: { id: string; name: string }; close: () => void }) {
  const { toast } = useApp(), [open, setOpen] = useState<Record<string, number> | null>(null), run = (p: Promise<{ access: Record<string, number> }>, ok = '') => p.then(r => { setOpen(r.access); if (ok) toast(ok) }, e => toast(e.message, true));
  useEffect(() => { run(call('GET', 'access?user=' + who.id)) }, [who.id]);
  return <Modal title={`${who.name}: жазылым`} close={close}>{!open ? <Spin /> : Object.keys(open).length ? <ul className="cards">{Object.entries(open).map(([g, t]) => <li key={g}><div><b>{g}-сынып</b><small>{date(t)} дейін</small></div><button className="icon" aria-label={`${g}-сыныпты жабу`} onClick={() => { if (confirm(`${g}-сынып жабылсын ба?`)) run(call('DELETE', 'access', { user: who.id, grade: +g }), 'Сынып жабылды') }}><Trash2 size={18} /></button></li>)}</ul> : <p>Ашық сынып жоқ.</p>}
    <p>Каспиден бөлек төлегендерге қолмен ашасыз. Бар мерзімнің үстіне қосылады.</p><Picker action={(grades, period) => <button className="btn gold" disabled={!grades.length} onClick={() => run(call('POST', 'access', { user: who.id, grades, period }), 'Сынып ашылды')}>Ашу</button>} /></Modal>;
}
