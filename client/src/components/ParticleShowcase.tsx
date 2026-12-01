import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowDownRight, ArrowUpRight, Aperture, Box, Sparkles, Orbit } from 'lucide-react';
import { createParticleMorph, type ParticleMorph } from '@/motion/particleMorph';
import { cn } from '@/utils/cn';

const COLLECTION = [
  { image: '/images/camera.jpg', label: 'Capture', title: 'See things differently.', description: 'Cameras & creative gear', keyword: 'camera', alt: 'Canon camera on a neutral background' },
  { image: '/images/camp.jpg', label: 'Explore', title: 'Make the outdoors yours.', description: 'Camping & adventure', keyword: 'camping', alt: 'A tent overlooking a forest' },
  { image: '/images/speaker.jpg', label: 'Play', title: 'Turn up the good times.', description: 'Audio & entertainment', keyword: 'speaker', alt: 'Portable Bluetooth speaker' },
  { image: '/images/tools.jpg', label: 'Build', title: 'Make something happen.', description: 'Tools & DIY essentials', keyword: 'drill', alt: 'Cordless drill' },
];

export function ParticleShowcase() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ParticleMorph | null>(null);
  const desired = useRef(0);
  const heldPointer = useRef<number | null>(null);
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState(0);
  const [orb, setOrb] = useState(false);
  const [holding, setHolding] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    setReady(false);
    setOrb(false);
    setHolding(false);
    heldPointer.current = null;
    if (reduced || !canvas.current || !stage.current) {
      setActive(desired.current);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const start = desired.current;
    createParticleMorph({
      canvas: canvas.current,
      stage: stage.current,
      images: COLLECTION.map(item => item.image),
      initial: start,
      signal: controller.signal,
      onPhoto: (index) => { if (!cancelled) setActive(index); },
    }).then((instance) => {
      if (cancelled) { instance.destroy(); return; }
      renderer.current = instance;
      setActive(start);
      instance.select(desired.current);
      setReady(true);
    }).catch(() => {
      // The ordinary image browser still works if accelerated canvas is unavailable.
      if (!cancelled) setActive(desired.current);
    });
    return () => {
      cancelled = true;
      controller.abort();
      renderer.current?.destroy();
      renderer.current = null;
    };
  }, [reduced]);

  const choose = (index: number) => {
    desired.current = index;
    setSelected(index);
    if (renderer.current) renderer.current.select(index);
    else setActive(index);
  };

  const toggle = () => {
    if (!ready || !renderer.current) return;
    const next = !orb;
    renderer.current.setOrb(next);
    setOrb(next);
  };

  const release = (pointerId: number) => {
    if (heldPointer.current !== pointerId) return;
    heldPointer.current = null;
    setHolding(false);
    renderer.current?.setOrb(orb);
  };

  const item = COLLECTION[active];
  return (
    <div className="particle-showcase">
      <div className="showcase-topline">
        <span><Aperture className="size-3.5" /> The Rentora collection</span>
        <span className="showcase-index">0{selected + 1}<span>/ 0{COLLECTION.length}</span></span>
      </div>
      <div
        className="particle-stage"
        ref={stage}
        data-mode="photo"
        data-interactive={ready && !reduced}
        onPointerDown={event => {
          // The dedicated toggle is the keyboard and touch alternative.
          if (!ready || orb || event.pointerType !== 'mouse' || event.button !== 0 ||
              (event.target instanceof Element && event.target.closest('a,button'))) return;
          event.preventDefault();
          heldPointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          setHolding(true);
          renderer.current?.setOrb(true);
        }}
        onPointerUp={event => release(event.pointerId)}
        onPointerCancel={event => release(event.pointerId)}
        onLostPointerCapture={event => release(event.pointerId)}
        onPointerMove={event => {
          if (event.pointerType !== 'mouse') return;
          const rect = event.currentTarget.getBoundingClientRect();
          renderer.current?.point(2 * (event.clientX - rect.left) / rect.width - 1, 2 * (event.clientY - rect.top) / rect.height - 1);
        }}
        onPointerLeave={() => renderer.current?.point(0, 0)}
      >
        <div className="particle-photo">
          <img key={item.image} draggable={false} src={item.image} alt={item.alt} fetchPriority={active === 0 ? 'high' : 'auto'} />
          <div className="particle-photo-grad" />
        </div>
        <canvas ref={canvas} aria-hidden="true" className="particle-canvas" />
        <div className="particle-stage-grid" aria-hidden="true" />
        <div className="showcase-corner showcase-corner-tl" aria-hidden="true" />
        <div className="showcase-corner showcase-corner-br" aria-hidden="true" />
        <span className="showcase-mode"><span /> {orb || holding ? 'Particle mode' : 'Rentora / Studio'}</span>
        <div className="showcase-photo-caption" aria-live="polite">
          <div key={item.title} className="showcase-title">
            <p>{item.description}</p>
            <strong>{item.title}</strong>
          </div>
          <Link to={`/explore?q=${encodeURIComponent(item.keyword)}`} className="showcase-explore" aria-label={`Explore ${item.description}`}>
            <ArrowUpRight className="size-5" />
          </Link>
        </div>
      </div>
      <div className="showcase-action-row">
        <span className="showcase-hint"><ArrowDownRight className="size-4" /><span className="showcase-hint-default">Choose a world to explore</span>{ready && !reduced && <span className="showcase-hint-hold">Hold the photo to remix</span>}</span>
        {ready && !reduced && (
          <button type="button" className={cn('morph-toggle', orb && 'is-active')} aria-pressed={orb} onClick={toggle}>
            {orb ? <Box className="size-4" /> : <Orbit className="size-4" />}
            {orb ? 'Restore photo' : 'Morph particles'}
            {!orb && <Sparkles className="size-3.5" />}
          </button>
        )}
      </div>
      <div className="showcase-tabs" aria-label="Choose a collection photo">
        {COLLECTION.map((entry, index) => (
          <button key={entry.label} type="button" aria-pressed={selected === index} onClick={() => choose(index)} className="showcase-tab">
            <span className="showcase-tab-image"><img src={entry.image} alt="" /></span>
            <span>{entry.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
