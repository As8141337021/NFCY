'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The one designed interactive moment.
 *
 * The visitor holds a drawn card against a drawn phone. Progress builds while
 * they hold, eases back down if they let go early, and completing it assembles
 * the profile on screen. Reduced motion gets the finished state with no hold.
 */
export default function DemoHold() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const [done, setDone] = useState(false);
  const [lit, setLit] = useState(0);

  useEffect(() => {
    const stage = stageRef.current;
    const card = cardRef.current;
    if (!stage || !card) return;

    let hold = 0;
    let holding = false;
    let raf: number | null = null;
    let last = 0;
    let finished = false;

    function paint() {
      stage!.style.setProperty('--hold', hold.toFixed(3));
      card!.style.setProperty('--hold', hold.toFixed(3));
    }

    function complete() {
      if (finished) return;
      finished = true;
      holding = false;
      hold = 1;
      paint();
      setDone(true);
      [1, 2, 3].forEach((n) => setTimeout(() => setLit(n), 260 + (n - 1) * 220));
    }

    function step(now: number) {
      const dt = Math.min(80, now - (last || now));
      last = now;
      hold = holding ? Math.min(1, hold + dt / 1100) : Math.max(0, hold - dt / 900);
      paint();

      if (hold >= 1 && !finished) complete();

      if ((holding && hold < 1) || (!holding && hold > 0)) {
        raf = requestAnimationFrame(step);
      } else {
        raf = null;
        last = 0;
      }
    }

    // Somebody who has asked their system to stop animations gets the finished
    // state straight away, with nothing to hold.
    //
    // This used to sit at the top of the effect, where it called complete()
    // before `finished` had been declared. Function declarations are hoisted
    // but `let` is not, so it threw on the first line of complete() and took
    // the whole page down for every visitor with reduced motion switched on.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      complete();
      return;
    }

    const start = (e: Event) => {
      if (finished) return;
      if (e.cancelable) e.preventDefault();
      holding = true;
      if (raf === null) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    };
    const end = () => {
      holding = false;
      if (raf === null && hold > 0) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (e.type === 'keydown') start(e);
        else end();
      }
    };
    const noMenu = (e: Event) => e.preventDefault();

    card.addEventListener('pointerdown', start);
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    card.addEventListener('pointerleave', end);
    card.addEventListener('keydown', key);
    card.addEventListener('keyup', key);
    card.addEventListener('contextmenu', noMenu);

    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
      card.removeEventListener('pointerdown', start);
      card.removeEventListener('pointerup', end);
      card.removeEventListener('pointercancel', end);
      card.removeEventListener('pointerleave', end);
      card.removeEventListener('keydown', key);
      card.removeEventListener('keyup', key);
      card.removeEventListener('contextmenu', noMenu);
    };
  }, []);

  const claims = [
    'Their phone opens your profile in its browser.',
    'Nothing gets installed, on either side.',
    'You change what they see whenever you want.',
  ];

  return (
    <section className="sec demo" id="demo">
      <div className="wrap demo-wrap">
        <div className="demo-copy">
          <p className="kicker">Try it</p>
          <h2 className="h2">Press and hold the card.</h2>
          <p className="lede">This is the whole interaction, at the speed it actually happens.</p>

          <ol className="demo-claims">
            {claims.map((c, i) => (
              <li key={c} className={lit > i ? 'on' : ''}>
                <span className="dot" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ol>

          <p className={`demo-done${done ? ' on' : ''}`}>
            You’ve opened Meera Rao’s sample profile. Your customers can see your details in the same format.
          </p>
        </div>

        <div className={`demo-stage${done ? ' done' : ''}`} ref={stageRef}>
          <div className="phone" aria-hidden="true">
            <div className="phone-screen">
              <div className="pf" style={{ textAlign: 'center', color: '#f4f0e8', background: '#111110' }}>
                <div className="pf-cover" style={{ height: '30%', background: 'linear-gradient(145deg, #272118, #8d724c)' }} />
                <div className="pf-avatar" style={{ display: 'grid', placeItems: 'center', background: '#272118', color: '#e7c78d', fontWeight: 700 }}>MR</div>
                <div style={{ margin: '34px 8px 0', fontSize: 'clamp(11px, 2.5vw, 18px)', fontWeight: 700 }}>Meera Rao</div>
                <div style={{ margin: '3px 8px 0', fontSize: 10, color: '#c7bfb2' }}>Interior Designer · Studio Marigold</div>
                <div className="pf-btns" style={{ gap: 4, padding: '0 5px', marginTop: 10, fontSize: 8 }}>
                  <span style={{ background: '#d8b77d', color: '#111110', borderRadius: 5, padding: '5px 4px' }}>Save contact</span>
                  <span style={{ background: '#302a23', borderRadius: 5, padding: '5px 4px' }}>WhatsApp</span>
                </div>
                <div style={{ marginTop: 8, fontSize: 8, color: '#e7c78d' }}>Website · Directions · Exchange contact</div>
              </div>
              <div className="pf-idle">Ready to tap</div>
            </div>
          </div>

          <button className="tapcard" ref={cardRef} type="button" aria-describedby="tap-help">
            <span className="sr-only">Press and hold to tap the card against the phone</span>
            <svg viewBox="0 0 340 214" className="card-svg" aria-hidden="true">
              <image href="/images/kagzi/metal-front.webp" width="340" height="214" />
            </svg>
            <svg className="tapring" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="28" fill="none" stroke="var(--line)" strokeWidth="3" />
              <circle
                cx="32" cy="32" r="28" fill="none" stroke="var(--accent)" strokeWidth="3"
                strokeLinecap="round" strokeDasharray="176"
                style={{ strokeDashoffset: 'calc(176 - 176 * var(--hold,0))' }}
                transform="rotate(-90 32 32)"
              />
            </svg>
          </button>
          <p className="tap-help" id="tap-help">
            Hold the card, do not click it.
          </p>
        </div>
      </div>
    </section>
  );
}
