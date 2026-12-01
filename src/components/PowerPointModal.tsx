import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Hammer,
  Highlighter,
  LayoutGrid,
  MonitorPlay,
  Pencil,
  Search,
  Sparkles,
  Undo2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BARANGAY_BACAO_PROPOSAL,
  NAMED_NPCS,
  POWERPOINT_DECKS,
  buildNpcPowerPointDeck,
  type PowerPointSlide,
} from '../data/aralin7Data';
import { getReporterForSlide } from '../data/reporterMapping';
import {
  autoPaginateSlides,
  computeProjectBudgetTotal,
  formatPeso,
  type PaginatedPowerPointSlide,
} from '../game/logic';
import {
  SLIDE_VFX_META,
  getKineticTransitionClasses,
  pickRandomKineticTransition,
  pickRandomSlideTransition,
  type KineticTransitionInfo,
  type SlideVfxId,
} from '../game/powerpointFx';
import { robloxAudio } from '../audio/robloxAudio';
import { SlideVfxOverlay } from './SlideVfxOverlay';
import { ReporterPetOverlay } from './ReporterPetOverlay';
import { PowerPointLessonDiagram } from './PowerPointDiagrams';

interface PowerPointModalProps {
  deckId?: string | null;
  npcId?: string | null;
  onClose: () => void;
  onSwitchDeck?: (nextDeckId: string) => void;
}

interface SlideTheme {
  bgStyle: string;
  headerBadge: string;
  cardBg: string;
  cardBorder: string;
  accentBg: string;
  accentLight: string;
  textPrimary: string;
}

interface DrawStroke {
  points: Array<{ x: number; y: number }>;
  color: string;
  isHighlighter: boolean;
}

interface ExitingSlideSnapshot {
  key: string;
  slide: PaginatedPowerPointSlide;
  exitClass: string;
}

const PEN_TOOLS = [
  { id: 'red', label: 'Red', color: '#ef4444', isHighlighter: false },
  { id: 'yellow', label: 'Highlight', color: '#fde047', isHighlighter: true },
  { id: 'blue', label: 'Blue', color: '#3b82f6', isHighlighter: false },
  { id: 'green', label: 'Green', color: '#22c55e', isHighlighter: false },
] as const;

const HIGHLIGHT_REGEX =
  /(\b(?:SIMPLE|Breakwater|Dr\. Phil Bartle|Phil Bartle|Besim Nebiu|Miner & Miner|Feasibility Study|Panukalang Proyekto|Barangay Pagkakaisa|Barangay Bacao)\b|PHP\s?[\d,]+\.\d{2})/gi;

function renderHighlightedText(text: string, isMirror = false): React.ReactNode {
  const parts = text.split(HIGHLIGHT_REGEX);
  if (parts.length <= 1) return text;
  let popIdx = 0;
  return parts.map((part, i) => {
    if (!part) return null;
    if (i % 2 === 1) {
      const idx = popIdx++;
      return (
        <mark
          key={i}
          style={{ '--stagger': idx } as React.CSSProperties}
          className={`${
            isMirror ? '' : 'ppt-keyword-sweep'
          } bg-transparent font-extrabold text-slate-950`}
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function getSlideTheme(kind: PowerPointSlide['visualKind'], fallbackAccent: string): SlideTheme {
  switch (kind) {
    case 'question':
      return {
        bgStyle: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 55%, #e0e7ff 100%)',
        headerBadge: '#1d4ed8',
        cardBg: 'rgba(255,255,255,0.96)',
        cardBorder: '#bfdbfe',
        accentBg: '#2563eb',
        accentLight: '#dbeafe',
        textPrimary: '#0f172a',
      };
    case 'community':
      return {
        bgStyle: 'linear-gradient(135deg, #f8fafc 0%, #ecfeff 52%, #e0f2fe 100%)',
        headerBadge: '#0369a1',
        cardBg: 'rgba(255,255,255,0.96)',
        cardBorder: '#a5f3fc',
        accentBg: '#0284c7',
        accentLight: '#cffafe',
        textPrimary: '#0f172a',
      };
    case 'feasibility':
    case 'scholars':
      return {
        bgStyle: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 55%, #f5f3ff 100%)',
        headerBadge: '#1e40af',
        cardBg: 'rgba(255,255,255,0.96)',
        cardBorder: '#c7d2fe',
        accentBg: '#1d4ed8',
        accentLight: '#e0e7ff',
        textPrimary: '#0f172a',
      };
    case 'integrity':
    case 'needs':
    case 'pagkakaisa':
    case 'problems':
      return {
        bgStyle: 'linear-gradient(135deg, #f8fafc 0%, #ecfdf5 55%, #fefce8 100%)',
        headerBadge: '#047857',
        cardBg: 'rgba(255,255,255,0.96)',
        cardBorder: '#a7f3d0',
        accentBg: '#059669',
        accentLight: '#d1fae5',
        textPrimary: '#0f172a',
      };
    case 'simple':
    case 'plan':
    case 'bacao-plan':
      return {
        bgStyle: 'linear-gradient(135deg, #f8fafc 0%, #f0f9ff 55%, #ecfdf5 100%)',
        headerBadge: '#0369a1',
        cardBg: 'rgba(255,255,255,0.96)',
        cardBorder: '#bae6fd',
        accentBg: '#0284c7',
        accentLight: '#e0f2fe',
        textPrimary: '#0f172a',
      };
    case 'budget':
    case 'erasure':
    case 'bacao-budget':
      return {
        bgStyle: 'linear-gradient(135deg, #fffdf7 0%, #fef3c7 48%, #ecfdf5 100%)',
        headerBadge: '#b45309',
        cardBg: 'rgba(255,255,255,0.97)',
        cardBorder: '#fde68a',
        accentBg: '#d97706',
        accentLight: '#fef3c7',
        textPrimary: '#0f172a',
      };
    case 'balangkas':
      return {
        bgStyle: 'linear-gradient(135deg, #fcfaff 0%, #f3e8ff 52%, #eef2ff 100%)',
        headerBadge: '#7e22ce',
        cardBg: 'rgba(255,255,255,0.96)',
        cardBorder: '#e9d5ff',
        accentBg: '#9333ea',
        accentLight: '#f3e8ff',
        textPrimary: '#0f172a',
      };
    case 'bacao-problem':
    case 'benefits':
    default:
      return {
        bgStyle: 'linear-gradient(135deg, #f8fafc 0%, #ecfdf5 50%, #e0f2fe 100%)',
        headerBadge: fallbackAccent,
        cardBg: 'rgba(255,255,255,0.96)',
        cardBorder: '#99f6e4',
        accentBg: fallbackAccent,
        accentLight: '#ccfbf1',
        textPrimary: '#0f172a',
      };
  }
}

export const PowerPointModal: React.FC<PowerPointModalProps> = ({
  deckId,
  npcId,
  onClose,
  onSwitchDeck,
}) => {
  const deck = useMemo(() => {
    if (deckId && POWERPOINT_DECKS[deckId]) {
      return POWERPOINT_DECKS[deckId];
    }
    if (npcId) {
      const npc = NAMED_NPCS.find((n) => n.id === npcId);
      if (npc) return buildNpcPowerPointDeck(npc);
    }
    return null;
  }, [deckId, npcId]);

  const paginatedSlides = useMemo(
    () => (deck ? autoPaginateSlides(deck.slides) : []),
    [deck]
  );

  const [slideIndex, setSlideIndex] = useState(0);
  const [navDir, setNavDir] = useState<'next' | 'prev'>('next');
  const [activeVfx, setActiveVfx] = useState<SlideVfxId | null>(null);
  const [kinetic, setKinetic] = useState<KineticTransitionInfo>(() =>
    pickRandomKineticTransition(null)
  );
  const [vfxTriggerKey, setVfxTriggerKey] = useState(0);
  const [exitingSlide, setExitingSlide] = useState<ExitingSlideSnapshot | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const [overviewOpen, setOverviewOpen] = useState(false);

  // Interactive Presenter Tools: Magnifying Glass ([M]) & Drawing Pencil/Highlighter ([D]/[C])
  const [magnifierOn, setMagnifierOn] = useState(false);
  const [magnifierZoom, setMagnifierZoom] = useState(2.2);
  const [lensPos, setLensPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });

  const [drawOn, setDrawOn] = useState(false);
  const [selectedToolIdx, setSelectedToolIdx] = useState(0);
  const [strokeCount, setStrokeCount] = useState(0);
  const strokesRef = useRef<DrawStroke[]>([]);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const spawnBoxRef = useRef<HTMLDivElement | null>(null);
  const [spawnOrigin, setSpawnOrigin] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    robloxAudio.stopIntroVoiceover();
  }, [deckId, npcId]);

  useEffect(() => {
    setSlideIndex(0);
    setNavDir('next');
    setActiveVfx(null);
    setKinetic(pickRandomKineticTransition(null));
    setVfxTriggerKey(0);
    setExitingSlide(null);
    setOverviewOpen(false);
  }, [deckId, npcId]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const redrawCanvas = useCallback(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    for (const s of allStrokes) {
      if (s.points.length < 2) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.isHighlighter ? 24 : 5;
      ctx.globalAlpha = s.isHighlighter ? 0.42 : 0.96;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }, []);

  const handleUndoDraw = useCallback(() => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
  }, [redrawCanvas]);

  const handleClearDraw = useCallback(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawCanvas();
  }, [redrawCanvas]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const canvas = drawCanvasRef.current;
    if (!stage || !canvas) return;

    const syncStage = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        setStageSize({ w, h });
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          redrawCanvas();
        }
      }
    };
    syncStage();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncStage) : null;
    ro?.observe(stage);
    window.addEventListener('resize', syncStage);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncStage);
    };
  }, [redrawCanvas]);

  const triggerSlideChange = (nextIdx: number, dir: 'next' | 'prev') => {
    if (!deck || nextIdx === slideIndex) return;
    robloxAudio.playClick(dir === 'next' ? 1.08 : 0.95);
    const chosen = pickRandomSlideTransition(activeVfx);
    const nextKinetic = pickRandomKineticTransition(kinetic.id);
    const dirClasses = getKineticTransitionClasses(nextKinetic, dir);
    const outgoing = paginatedSlides[slideIndex];

    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }

    if (outgoing) {
      setExitingSlide({
        key: `${deck.id}-${slideIndex}-exit-${Date.now()}`,
        slide: outgoing,
        exitClass: dirClasses.exitClass,
      });
      exitTimerRef.current = window.setTimeout(() => {
        setExitingSlide(null);
        exitTimerRef.current = null;
      }, dirClasses.durationMs + 40);
    }

    setOverviewOpen(false);
    setNavDir(dir);
    setActiveVfx(chosen);
    setKinetic(nextKinetic);
    setVfxTriggerKey((k) => k + 1);
    setSlideIndex(nextIdx);
  };

  const goNext = () => {
    if (slideIndex < paginatedSlides.length - 1) {
      triggerSlideChange(Math.min(paginatedSlides.length - 1, slideIndex + 1), 'next');
    }
  };

  const goPrev = () => {
    if (slideIndex > 0) {
      triggerSlideChange(Math.max(0, slideIndex - 1), 'prev');
    }
  };

  useEffect(() => {
    if (!deck) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'PageDown') {
        if (slideIndex < paginatedSlides.length - 1) {
          e.preventDefault();
          triggerSlideChange(slideIndex + 1, 'next');
        }
      } else if (e.code === 'ArrowLeft' || e.code === 'PageUp') {
        if (slideIndex > 0) {
          e.preventDefault();
          triggerSlideChange(slideIndex - 1, 'prev');
        }
      } else if (e.code === 'KeyM' && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        robloxAudio.playClick();
        setMagnifierOn((v) => {
          const next = !v;
          if (next) setDrawOn(false);
          return next;
        });
      } else if (e.code === 'KeyD' && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        robloxAudio.playClick();
        setDrawOn((v) => {
          const next = !v;
          if (next) setMagnifierOn(false);
          return next;
        });
      } else if (e.code === 'KeyG' && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        robloxAudio.playClick();
        setOverviewOpen((v) => !v);
      } else if (e.code === 'KeyC' && !e.repeat) {
        if (drawOn || strokesRef.current.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          robloxAudio.playClick();
          handleClearDraw();
        }
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  });

  const measureSpawnOrigin = () => {
    const el = spawnBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const clampedX = Math.round(
        Math.max(56, Math.min(window.innerWidth - 56, rect.left + rect.width / 2))
      );
      const clampedY = Math.round(
        Math.max(150, Math.min(window.innerHeight - 110, rect.bottom - 4))
      );
      setSpawnOrigin((prev) => {
        if (
          prev &&
          Math.abs(prev.x - clampedX) <= 1 &&
          Math.abs(prev.y - clampedY) <= 1
        ) {
          return prev;
        }
        return { x: clampedX, y: clampedY };
      });
    }
  };

  useLayoutEffect(() => {
    measureSpawnOrigin();
    const rafId = requestAnimationFrame(measureSpawnOrigin);
    const timerId = window.setTimeout(measureSpawnOrigin, 400);
    const ro =
      typeof ResizeObserver !== 'undefined' && spawnBoxRef.current
        ? new ResizeObserver(measureSpawnOrigin)
        : null;
    if (ro && spawnBoxRef.current) ro.observe(spawnBoxRef.current);
    window.addEventListener('resize', measureSpawnOrigin);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro?.disconnect();
      window.removeEventListener('resize', measureSpawnOrigin);
    };
  }, [deck?.id, slideIndex]);

  if (!deck || paginatedSlides.length === 0) return null;

  const slide = paginatedSlides[slideIndex] || paginatedSlides[0];
  const totalSlides = paginatedSlides.length;
  const siblingDecks =
    deckId && POWERPOINT_DECKS[deckId]
      ? Object.values(POWERPOINT_DECKS).filter(
          (d) => d.buildingId === deck.buildingId
        )
      : [];
  const totalBudget = computeProjectBudgetTotal(BARANGAY_BACAO_PROPOSAL.budgetItems);
  const reporter = getReporterForSlide(
    deck.id,
    slide.originalSlideNumber,
    slide.partIndex
  );
  const activeVfxLabel = activeVfx
    ? SLIDE_VFX_META.find((m) => m.id === activeVfx)?.label
    : null;

  const directionalClasses = getKineticTransitionClasses(kinetic, navDir);
  const enterAnimClass =
    vfxTriggerKey === 0 ? 'ppt-enter-morph-next' : directionalClasses.enterClass;
  const glitchAnimClass =
    vfxTriggerKey > 0 && activeVfx === 'glitch' ? 'ppt-glitch-active' : '';

  const currentPen = PEN_TOOLS[selectedToolIdx];
  const lensRadius = 104;
  const progressPct = Math.round(((slideIndex + 1) / totalSlides) * 100);

  const renderSlideBody = (
    targetSlide: PaginatedPowerPointSlide,
    isMirror: boolean,
    isStaticExit: boolean
  ) => {
    const sTheme = getSlideTheme(targetSlide.visualKind, deck.accentHex);
    const sReporter = getReporterForSlide(
      deck.id,
      targetSlide.originalSlideNumber,
      targetSlide.partIndex
    );
    const noAnim = isMirror || isStaticExit;

    return (
      <div
        style={{ background: sTheme.bgStyle }}
        className="ppt-grid-pattern relative h-full w-full text-slate-900 flex flex-col overflow-hidden"
      >
        {/* Subtle Architectural Glow Accents */}
        <div
          className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full opacity-[0.14]"
          style={{ backgroundColor: sTheme.accentBg }}
        />
        <div
          className="pointer-events-none absolute -bottom-28 -left-24 h-64 w-64 rounded-full opacity-[0.1]"
          style={{ backgroundColor: deck.accentHex }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-3 right-6 font-display text-[clamp(4.5rem,9vw,8rem)] font-black leading-none text-slate-950/[0.045]"
        >
          {String(targetSlide.originalSlideNumber).padStart(2, '0')}
        </div>

        {/* Crisp Editorial Top Accent Strip */}
        <div
          className="h-1.5 w-full shrink-0"
          style={{ backgroundColor: deck.accentHex }}
        />

        <div className="relative z-10 flex-1 min-h-0 w-full px-5 sm:px-9 lg:px-14 py-4 sm:py-6 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.58fr)_minmax(0,1.02fr)] gap-5 sm:gap-8 items-center overflow-y-auto codex-scroll">
          {/* Left Content Column — Choreographed Masked & Staggered Typography */}
          <div className="space-y-3.5 sm:space-y-4">
            <div
              className={`${
                noAnim ? '' : 'ppt-anim-eyebrow'
              } flex flex-wrap items-center gap-2`}
            >
              <span
                className="rounded-md px-2.5 py-1 text-[11px] sm:text-xs font-black uppercase tracking-[0.12em] text-white shadow-sm"
                style={{ backgroundColor: sTheme.headerBadge }}
              >
                {targetSlide.kicker}
              </span>
              {targetSlide.totalParts > 1 && (
                <span className="rounded-md bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-slate-100">
                  Bahagi {targetSlide.partIndex} / {targetSlide.totalParts}
                </span>
              )}
              <span className="hidden sm:inline font-mono-num text-[11px] font-bold uppercase tracking-wider text-slate-500">
                · Aralin 7
              </span>
            </div>

            <div>
              <h3
                className={`${
                  noAnim ? '' : 'ppt-anim-title'
                } font-display text-[clamp(1.65rem,3.15vw,3.05rem)] font-bold text-slate-950 leading-[1.06] tracking-tight`}
              >
                {targetSlide.title}
              </h3>
              <div
                className={`${
                  noAnim ? '' : 'ppt-anim-underline'
                } mt-2.5 h-1.5 w-40 rounded-full`}
                style={{ backgroundColor: deck.accentHex }}
              />
            </div>

            {targetSlide.callout && (
              <div
                style={{
                  borderColor: sTheme.cardBorder,
                  borderLeftColor: sTheme.headerBadge,
                  '--stagger': 1,
                } as React.CSSProperties}
                className={`${
                  noAnim ? '' : 'ppt-anim-card'
                } rounded-2xl border border-l-[6px] bg-white/95 p-4 sm:p-5 space-y-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.08)]`}
              >
                <p
                  className="text-xs sm:text-sm font-black uppercase tracking-wider"
                  style={{ color: sTheme.headerBadge }}
                >
                  {targetSlide.callout.title}
                </p>
                <p className="text-[clamp(1.08rem,1.78vw,1.65rem)] font-bold text-slate-950 leading-snug">
                  {renderHighlightedText(targetSlide.callout.text, noAnim)}
                </p>
              </div>
            )}

            {targetSlide.paragraphs &&
              targetSlide.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  style={{
                    backgroundColor: sTheme.cardBg,
                    borderColor: sTheme.cardBorder,
                    borderLeftColor: deck.accentHex,
                    '--stagger': idx + 1,
                  } as React.CSSProperties}
                  className={`${
                    noAnim ? '' : 'ppt-anim-card'
                  } text-[clamp(1.02rem,1.52vw,1.46rem)] text-slate-900 leading-relaxed rounded-2xl border border-l-[5px] p-4 sm:p-5 font-semibold shadow-[0_6px_22px_rgba(15,23,42,0.06)]`}
                >
                  {renderHighlightedText(p, noAnim)}
                </p>
              ))}

            {targetSlide.bullets && (
              <ul className="space-y-2.5 sm:space-y-3">
                {targetSlide.bullets.map((b, idx) => (
                  <li
                    key={idx}
                    style={{
                      backgroundColor: sTheme.cardBg,
                      borderColor: sTheme.cardBorder,
                      '--stagger': idx + 1,
                    } as React.CSSProperties}
                    className={`${
                      noAnim ? '' : 'ppt-anim-bullet'
                    } flex items-start gap-3.5 rounded-2xl border p-3.5 sm:p-4 text-[clamp(0.98rem,1.42vw,1.34rem)] text-slate-900 leading-snug shadow-[0_6px_20px_rgba(15,23,42,0.06)]`}
                  >
                    <span
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-num text-xs font-black text-white shadow-sm"
                      style={{ backgroundColor: sTheme.headerBadge }}
                    >
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      {b.label && (
                        <strong
                          className="mr-2 font-extrabold"
                          style={{ color: sTheme.headerBadge }}
                        >
                          {b.label}
                        </strong>
                      )}
                      <span className="font-medium">
                        {renderHighlightedText(b.text, noAnim)}
                      </span>
                      {b.subBullets && b.subBullets.length > 0 && (
                        <ul className="mt-2 ml-4 space-y-1 text-[clamp(0.9rem,1.22vw,1.16rem)] text-slate-700 font-medium list-disc">
                          {b.subBullets.map((sb, sIdx) => (
                            <li key={sIdx}>{renderHighlightedText(sb, noAnim)}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {targetSlide.showBudgetTable && (
              <div
                style={{ '--stagger': 2 } as React.CSSProperties}
                className={`${
                  noAnim ? '' : 'ppt-anim-card'
                } overflow-x-auto rounded-2xl border border-amber-300 shadow-[0_12px_30px_rgba(15,23,42,0.1)] bg-white`}
              >
                <table className="w-full border-collapse text-base sm:text-xl">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="p-3.5 text-left font-bold">
                        IV. Badyet — Mga Gastusin
                      </th>
                      <th className="p-3.5 text-right font-bold whitespace-nowrap">
                        Halaga
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {BARANGAY_BACAO_PROPOSAL.budgetItems.map((item) => (
                      <tr key={item.code} className="bg-white">
                        <td className="p-3.5 text-slate-800 leading-snug font-medium">
                          <strong className="mr-1.5 text-slate-950">{item.code}</strong>
                          {item.description}
                        </td>
                        <td className="p-3.5 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                          {formatPeso(item.amount)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-emerald-50 font-extrabold">
                      <td className="p-3.5 text-slate-950">Kabuoang Halaga</td>
                      <td className="p-3.5 text-right font-mono-num text-emerald-800 whitespace-nowrap">
                        {formatPeso(totalBudget)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right Lesson-Connected Visual Panel + Reporter Pet Spawn Box */}
          <div className="flex flex-col gap-3 sm:gap-4 pb-8 lg:pb-0">
            <PowerPointLessonDiagram
              visualKind={targetSlide.visualKind}
              accentHex={deck.accentHex}
            />

            {/* Dedicated Reporter Spawn Box */}
            <div
              data-testid={noAnim ? undefined : 'reporter-spawn-box'}
              style={{ borderColor: sTheme.cardBorder }}
              className="relative rounded-2xl border-2 border-dashed bg-white/92 px-4 py-3 flex items-center justify-between gap-3 min-h-[100px] shadow-[0_8px_22px_rgba(15,23,42,0.06)]"
            >
              <div className="min-w-0 pr-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <Hammer className="inline h-3 w-3 mr-1" />
                  {sReporter.roleLabel}
                </p>
                <p className="font-display text-base sm:text-lg font-bold text-slate-950 truncate">
                  {sReporter.name}
                </p>
                <p className="text-[11px] font-semibold text-slate-600">
                  {sReporter.gender === 'boy'
                    ? 'Tagapag-ulat (Boy)'
                    : 'Tagapag-ulat (Girl)'}{' '}
                  · Live Presenter
                </p>
              </div>
              <div
                ref={noAnim ? undefined : spawnBoxRef}
                className="h-20 w-24 shrink-0 rounded-xl bg-slate-900/5 border border-slate-300/80"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex h-full w-full max-w-full flex-col bg-[#0b1120] text-white overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`PowerPoint: ${deck.title}`}
      data-testid="powerpoint-modal"
    >
      {/* Top Edge-to-Edge Presenter Header Bar */}
      <div className="relative z-[75] flex w-full max-w-full shrink-0 flex-wrap sm:flex-nowrap items-center justify-between gap-2 border-b border-white/10 bg-[#111827] px-3 sm:px-5 py-2">
        <div className="order-1 flex flex-1 items-center gap-2.5 min-w-0">
          <div
            className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg text-white font-display font-bold shadow"
            style={{ backgroundColor: deck.accentHex }}
          >
            <MonitorPlay className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-400 truncate">
              {deck.screenCode} · {kinetic.label}
            </p>
            <h2 className="font-display text-sm sm:text-base font-bold text-white leading-tight truncate">
              {deck.title}
            </h2>
          </div>
        </div>

        {/* Floating Presenter Tools: Slide Grid [G] + Magnify [M] + Draw [D] */}
        <div
          data-testid="ppt-presenter-toolbar"
          className="order-3 sm:order-2 flex w-full sm:w-auto items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
        >
          <button
            type="button"
            data-testid="ppt-overview-toggle"
            onClick={() => {
              robloxAudio.playClick();
              setOverviewOpen((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              overviewOpen
                ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Slides [G]</span>
          </button>

          <button
            type="button"
            data-testid="ppt-magnifier-toggle"
            onClick={() => {
              robloxAudio.playClick();
              setMagnifierOn((v) => {
                const next = !v;
                if (next) setDrawOn(false);
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              magnifierOn
                ? 'bg-sky-500 border-sky-300 text-slate-950 shadow'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-100'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span>Magnify [M]{magnifierOn ? ` (${magnifierZoom.toFixed(1)}x)` : ''}</span>
          </button>

          <button
            type="button"
            data-testid="ppt-draw-toggle"
            onClick={() => {
              robloxAudio.playClick();
              setDrawOn((v) => {
                const next = !v;
                if (next) setMagnifierOn(false);
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              drawOn
                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-100'
            }`}
          >
            {currentPen.isHighlighter ? (
              <Highlighter className="h-3.5 w-3.5" />
            ) : (
              <Pencil className="h-3.5 w-3.5" />
            )}
            <span>Draw [D]</span>
          </button>

          {(drawOn || strokeCount > 0) && (
            <div className="flex items-center gap-1 rounded-lg bg-slate-900/95 border border-white/15 px-1.5 py-1">
              {PEN_TOOLS.map((tool, idx) => (
                <button
                  key={tool.id}
                  type="button"
                  title={tool.label}
                  data-testid={`ppt-pen-${tool.id}`}
                  onClick={() => {
                    robloxAudio.playClick();
                    setSelectedToolIdx(idx);
                    if (!drawOn) {
                      setDrawOn(true);
                      setMagnifierOn(false);
                    }
                  }}
                  className={`flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-bold cursor-pointer ${
                    selectedToolIdx === idx
                      ? 'ring-2 ring-white bg-slate-700 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-white/40"
                    style={{ backgroundColor: tool.color }}
                  />
                  <span className="hidden xl:inline">{tool.label}</span>
                </button>
              ))}
              <button
                type="button"
                data-testid="ppt-draw-undo"
                disabled={strokeCount === 0}
                onClick={() => {
                  robloxAudio.playClick();
                  handleUndoDraw();
                }}
                className="inline-flex h-6 items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-1.5 text-[10px] font-bold text-white cursor-pointer"
                title="Undo"
              >
                <Undo2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                data-testid="ppt-draw-clear"
                disabled={strokeCount === 0}
                onClick={() => {
                  robloxAudio.playClick();
                  handleClearDraw();
                }}
                className="inline-flex h-6 items-center gap-1 rounded bg-rose-700 hover:bg-rose-600 disabled:opacity-40 px-2 text-[10px] font-bold text-white cursor-pointer"
                title="Clear Drawings [C]"
              >
                <Eraser className="h-3 w-3" />
                <span>Clear</span>
              </button>
            </div>
          )}

          {/* Reporter Header Badge */}
          <div
            data-testid="ppt-reporter-badge"
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-800/90 px-2.5 py-1.5 text-[11px] font-bold text-white whitespace-nowrap shrink-0"
          >
            <UserCheck className="h-3.5 w-3.5 text-amber-300" />
            <span className="text-amber-300">{reporter.name}</span>
          </div>

          {siblingDecks.length > 1 &&
            onSwitchDeck &&
            siblingDecks.map((sd) => (
              <button
                key={sd.id}
                type="button"
                onClick={() => {
                  robloxAudio.playClick();
                  onSwitchDeck(sd.id);
                }}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  sd.id === deck.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {sd.shortLabel}
              </button>
            ))}
        </div>

        <button
          type="button"
          data-testid="ppt-close"
          onClick={() => {
            robloxAudio.playClick();
            onClose();
          }}
          className="order-2 sm:order-3 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
        >
          <X className="h-4 w-4" />
          <span className="hidden sm:inline">Isara [Esc]</span>
        </button>

        {/* Smooth Live Slide Progress Rail */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-white/10">
          <div
            className="h-full transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%`, backgroundColor: deck.accentHex }}
          />
        </div>
      </div>

      {/* Interactive Slide Navigator Strip Drawer ([G]) */}
      {overviewOpen && (
        <div
          data-testid="ppt-overview-drawer"
          className="relative z-[74] shrink-0 border-b border-white/10 bg-[#0f172a] px-4 py-2.5 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-stretch gap-2">
            {paginatedSlides.map((s, idx) => {
              const active = idx === slideIndex;
              const previewText =
                s.bullets?.[0]?.label ||
                s.bullets?.[0]?.text ||
                s.paragraphs?.[0] ||
                s.callout?.title ||
                '';
              return (
                <button
                  key={`${s.slideNumber}-${s.partIndex}-${idx}`}
                  type="button"
                  onClick={() => triggerSlideChange(idx, idx >= slideIndex ? 'next' : 'prev')}
                  className={`flex w-48 shrink-0 flex-col items-start justify-between rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50'
                      : 'border-white/10 bg-slate-800/80 hover:bg-slate-800 hover:border-white/25'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] font-black text-emerald-400">
                      #{idx + 1}
                      {s.totalParts > 1 ? ` · ${s.partIndex}/${s.totalParts}` : ''}
                    </span>
                    <span className="truncate text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      {s.kicker}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs font-bold text-white leading-snug">
                    {s.title}
                  </p>
                  {previewText && (
                    <p className="mt-1 truncate w-full text-[10px] font-medium text-slate-300/80">
                      {previewText}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Edge-to-Edge Full-Viewport Dual-Layer 3D Slide Stage */}
      <div
        ref={stageRef}
        data-testid="ppt-slide-stage"
        onPointerMove={(e) => {
          if (!magnifierOn || !stageRef.current) return;
          const rect = stageRef.current.getBoundingClientRect();
          setLensPos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            visible: true,
          });
        }}
        onPointerLeave={() => {
          if (magnifierOn) {
            setLensPos((p) => ({ ...p, visible: false }));
          }
        }}
        onWheel={(e) => {
          if (!magnifierOn) return;
          e.preventDefault();
          setMagnifierZoom((z) =>
            Math.max(1.4, Math.min(4.0, Number((z - Math.sign(e.deltaY) * 0.2).toFixed(1))))
          );
        }}
        className={`ppt-stage-3d relative flex-1 min-h-0 w-full overflow-hidden flex flex-col ${
          magnifierOn ? 'cursor-none' : ''
        }`}
      >
        {/* Exiting Outgoing Slide Layer (dual-layer kinetic handoff) */}
        {exitingSlide && (
          <div
            key={exitingSlide.key}
            data-testid="ppt-slide-exiting"
            className={`pointer-events-none absolute inset-0 z-10 h-full w-full flex flex-col overflow-hidden ${exitingSlide.exitClass}`}
          >
            {renderSlideBody(exitingSlide.slide, false, true)}
          </div>
        )}

        {/* Active Incoming Slide Layer */}
        <div
          key={`${deck.id}-${slideIndex}`}
          data-testid="ppt-slide-card"
          onAnimationEnd={measureSpawnOrigin}
          className={`relative z-20 h-full w-full flex flex-col overflow-hidden ${enterAnimClass}`}
        >
          <div className={`h-full w-full flex flex-col overflow-hidden ${glitchAnimClass}`}>
            {renderSlideBody(slide, false, false)}
          </div>
        </div>

        {/* Interactive Circular Magnifying Glass Lens ([M]) */}
        {magnifierOn && lensPos.visible && (
          <div
            data-testid="ppt-magnifier-lens"
            style={{
              width: `${lensRadius * 2}px`,
              height: `${lensRadius * 2}px`,
              left: `${lensPos.x - lensRadius}px`,
              top: `${lensPos.y - lensRadius}px`,
            }}
            className="pointer-events-none absolute z-[72] rounded-full border-4 border-sky-400 shadow-[0_14px_38px_rgba(2,132,199,0.55)] overflow-hidden bg-white"
          >
            <div
              style={{
                width: `${stageSize.w}px`,
                height: `${stageSize.h}px`,
                transform: `translate(${lensRadius - lensPos.x * magnifierZoom}px, ${
                  lensRadius - lensPos.y * magnifierZoom
                }px) scale(${magnifierZoom})`,
                transformOrigin: '0 0',
              }}
            >
              {renderSlideBody(slide, true, false)}
            </div>
            <div
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/60"
              style={{
                background:
                  'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 60%)',
              }}
            />
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-slate-950/85 px-2 py-0.5 font-mono-num text-[10px] font-black text-sky-300">
              {magnifierZoom.toFixed(1)}x 🔍
            </span>
          </div>
        )}

        {/* Transparent Annotation Drawing Canvas ([D] / [C]) */}
        <canvas
          ref={drawCanvasRef}
          data-testid="ppt-draw-canvas"
          onPointerDown={(e) => {
            if (!drawOn || !drawCanvasRef.current) return;
            const rect = drawCanvasRef.current.getBoundingClientRect();
            const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            drawCanvasRef.current.setPointerCapture(e.pointerId);
            activeStrokeRef.current = {
              points: [pt, { x: pt.x + 0.5, y: pt.y + 0.5 }],
              color: currentPen.color,
              isHighlighter: currentPen.isHighlighter,
            };
            redrawCanvas();
          }}
          onPointerMove={(e) => {
            if (!drawOn || !activeStrokeRef.current || !drawCanvasRef.current) return;
            const rect = drawCanvasRef.current.getBoundingClientRect();
            activeStrokeRef.current.points.push({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
            redrawCanvas();
          }}
          onPointerUp={() => {
            if (!activeStrokeRef.current) return;
            strokesRef.current.push(activeStrokeRef.current);
            activeStrokeRef.current = null;
            setStrokeCount(strokesRef.current.length);
            redrawCanvas();
          }}
          onPointerCancel={() => {
            activeStrokeRef.current = null;
            redrawCanvas();
          }}
          className={`absolute inset-0 z-[68] h-full w-full ${
            drawOn ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
          }`}
        />

        {/* Randomized 12+ VFX Transition Layer */}
        <SlideVfxOverlay
          effect={activeVfx}
          triggerKey={vfxTriggerKey}
          accentHex={deck.accentHex}
        />

        {/* Interactive Shimeji-Style Roblox Boy/Girl Reporter Pet */}
        <ReporterPetOverlay
          reporter={reporter}
          spawnOrigin={spawnOrigin}
          slideKey={`${deck.id}-${slideIndex}`}
        />
      </div>

      {/* Bottom PowerPoint Controls Footer */}
      <div className="relative z-[75] flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#111827] px-3 sm:px-6 py-2.5">
        <button
          type="button"
          data-testid="ppt-prev"
          disabled={slideIndex === 0}
          onClick={goPrev}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Nakaraan</span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span
            data-testid="ppt-counter"
            className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400 whitespace-nowrap"
          >
            Slide {slideIndex + 1} / {totalSlides}
          </span>
          {activeVfxLabel && (
            <span
              data-testid="ppt-vfx-badge"
              className="hidden md:inline-flex items-center gap-1 rounded-md bg-amber-500/15 border border-amber-400/35 px-2 py-0.5 text-[11px] font-bold text-amber-300 whitespace-nowrap"
            >
              <Sparkles className="h-3 w-3" />
              {activeVfxLabel}
            </span>
          )}
          <div className="hidden sm:flex items-center gap-1.5">
            {paginatedSlides.map((s, idx) => (
              <button
                key={`${s.slideNumber}-${s.partIndex}-${idx}`}
                type="button"
                aria-label={`Go to Slide ${idx + 1}`}
                onClick={() => {
                  if (idx !== slideIndex) {
                    triggerSlideChange(idx, idx >= slideIndex ? 'next' : 'prev');
                  }
                }}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === slideIndex
                    ? 'w-7 bg-emerald-400'
                    : 'w-2.5 bg-slate-600 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
          <span className="hidden xl:inline text-[11px] font-semibold text-slate-400 whitespace-nowrap">
            ← / → Slide · [G] Grid · [M] Magnify · [D] Draw
          </span>
        </div>

        {slideIndex < totalSlides - 1 ? (
          <button
            type="button"
            data-testid="ppt-next"
            onClick={goNext}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00b06f] hover:bg-[#00c97e] px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer transition-colors shadow-lg"
          >
            <span>Susunod</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            data-testid="ppt-finish"
            onClick={() => {
              robloxAudio.playPop();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00b06f] hover:bg-[#00c97e] px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer transition-colors shadow-lg"
          >
            <span>Tapos na (Isara)</span>
          </button>
        )}
      </div>
    </div>
  );
};

