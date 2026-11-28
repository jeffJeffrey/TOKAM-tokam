'use client';
import type { CSSProperties } from 'react';

import { useEffect, useRef, useState } from 'react';

/**
 * Le bouton « ecouter » de TOKAM : toujours safran, toujours la meme forme. Il joue un
 * enregistrement humain (jamais une voix de synthese).
 */
export function Ecouter({ sources, libelle, grand = false, sousTitre }: { sources: string[]; libelle: string; grand?: boolean; sousTitre?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [etat, setEtat] = useState<'arret' | 'lecture' | 'chargement'>('arret');
  const [progression, setProgression] = useState(0);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const maj = () => setProgression(a.duration ? a.currentTime / a.duration : 0);
    const fin = () => { setEtat('arret'); setProgression(0); };
    const joue = () => setEtat('lecture');
    const attend = () => setEtat('chargement');
    const pause = () => setEtat('arret');
    a.addEventListener('timeupdate', maj);
    a.addEventListener('ended', fin);
    a.addEventListener('playing', joue);
    a.addEventListener('waiting', attend);
    a.addEventListener('pause', pause);
    return () => {
      a.removeEventListener('timeupdate', maj);
      a.removeEventListener('ended', fin);
      a.removeEventListener('playing', joue);
      a.removeEventListener('waiting', attend);
      a.removeEventListener('pause', pause);
    };
  }, []);

  const basculer = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      // Un seul enregistrement a la fois sur la page.
      document.querySelectorAll('audio').forEach((x) => x !== a && x.pause());
      setEtat('chargement');
      void a.play().catch(() => setEtat('arret'));
    } else a.pause();
  };

  return (
    <span className={grand ? 'ecouter ecouter--grand' : 'ecouter'}>
      <button type="button" className="ecouter__bouton" onClick={basculer} aria-pressed={etat !== 'arret'}
        aria-label={`${libelle}${sousTitre ? ` — ${sousTitre}` : ''}`} style={{ '--p': progression } as CSSProperties}>
        <svg viewBox="0 0 24 24" aria-hidden="true" width={grand ? 34 : 22} height={grand ? 34 : 22}>
          {etat === 'arret' ? <path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
        </svg>
      </button>
      <span className="ecouter__texte">
        <span className="ecouter__libelle">{libelle}</span>
        {sousTitre ? <span className="ecouter__sous">{sousTitre}</span> : null}
      </span>
      <audio ref={audio} preload="none">
        {sources.map((s) => <source key={s} src={s} type={s.endsWith('.opus') ? 'audio/ogg; codecs=opus' : 'audio/mpeg'} />)}
      </audio>
    </span>
  );
}
