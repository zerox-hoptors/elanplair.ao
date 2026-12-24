import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { GameSet } from '../bank';
import { Spin } from '../ui';
import { Match, Memory, Quiz, Search, Teams, Truth, Word } from './flat';
import { beep, MODES, sound, wordsOf } from './list';

const Race = lazy(() => import('./deep').then(m => ({ default: m.Race }))), ArcadeGame = lazy(() => import('./deep').then(m => ({ default: m.ArcadeGame })));
type Result = { score: number; max: number; text?: string };
export function Player({ set, mode, exit }: { set: GameSet; mode: string; exit: () => void }) {
  const [round, setRound] = useState(0), [res, setRes] = useState<Result | null>(null), [snd, setSnd] = useState(sound.on), box = useRef<HTMLDivElement>(null), m = MODES.find(x => x.id === mode)!;
  useEffect(() => { document.body.classList.add('playing'); return () => document.body.classList.remove('playing') }, []);
  const done = (r: Result) => { setRes(r); if (mode !== 'race') beep('win') };
  const lack = m.uses === 'questions' ? set.questions.length < 2 : ['word', 'search'].includes(mode) ? wordsOf(set, mode === 'search' ? 11 : 12).length < 3 : set.pairs.length < 3;
  const p = { set, done };
  const game = () => { switch (mode) { case 'match': return <Match {...p} key={round} />; case 'memory': return <Memory {...p} key={round} />; case 'quiz': return <Quiz {...p} key={round} />; case 'teams': return <Teams {...p} key={round} />; case 'truth': return <Truth {...p} key={round} />; case 'word': return <Word {...p} key={round} />; case 'search': return <Search {...p} key={round} />; case 'race': return <Race {...p} key={round} />; default: return <ArcadeGame {...p} key={round} id={mode} /> } };
  const share = res && res.max ? res.score / res.max : 1;
  return <div className={'player' + (m.is3d ? ' is3d' : '')} ref={box}>
    <header><button className="icon" aria-label="Ойыннан шығу" onClick={exit}><ArrowLeft size={20} /></button><div><b>{m.name}</b><span>{set.title}</span></div><button className="icon" aria-label={snd ? 'Дыбысты өшіру' : 'Дыбысты қосу'} onClick={() => { sound.on = !snd; localStorage.setItem('sound', snd ? '0' : '1'); setSnd(!snd) }}>{snd ? <Volume2 size={20} /> : <VolumeX size={20} />}</button><button className="icon" aria-label="Толық экран" onClick={() => document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.().catch(() => {})}><Maximize size={20} /></button></header>
    <main>{lack ? <div className="setup"><h2>Бұл жинақ сәйкес келмейді</h2><p>{m.uses === 'questions' ? 'Кемінде 2 сұрақ керек.' : 'Бұл ойынға бір сөзден тұратын кемінде 3 ұғым керек.'}</p><button className="btn" onClick={exit}>Басқа ойын таңдау</button></div>
      : res ? <div className="setup result"><Trophy size={64} /><h2>{share >= .8 ? 'Өте жақсы!' : share >= .5 ? 'Жақсы нәтиже' : 'Тағы бір рет қайталайық'}</h2>{res.max > 0 && <p className="big">{res.score} / {res.max}</p>}{res.text && <p>{res.text}</p>}<div className="row"><button className="btn" onClick={() => { setRes(null); setRound(round + 1) }}><RotateCcw size={18} />Қайта ойнау</button><button className="btn plain" onClick={exit}>Басқа ойын</button></div></div>
        : <Suspense fallback={<Spin text="3D дүние жүктелуде…" />}>{game()}</Suspense>}</main></div>;
}
