import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Crosshair,
  Hand,
  Lightbulb,
  Target,
} from 'lucide-react';

interface MobileControlsOverlayProps {
  visible: boolean;
  flyMode: boolean;
  isDrivingCar: boolean;
  tricycleMode: 'auto' | 'drive' | null;
  rifleEquipped: boolean;
  isScoped: boolean;
  hasNearbyPrompt: boolean;
  promptLabel?: string;
  onMove: (forward: number, right: number) => void;
  onFlyVertical: (dir: number) => void;
  onJump: () => void;
  onInteract: () => void;
  onToggleLights: () => void;
  onToggleScope: () => void;
  onFireSniper: () => void;
}

export const MobileControlsOverlay: React.FC<MobileControlsOverlayProps> = ({
  visible,
  flyMode,
  isDrivingCar,
  tricycleMode,
  rifleEquipped,
  isScoped,
  hasNearbyPrompt,
  promptLabel,
  onMove,
  onFlyVertical,
  onJump,
  onInteract,
  onToggleLights,
  onToggleScope,
  onFireSniper,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [touchCapable, setTouchCapable] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        typeof window !== 'undefined' &&
        (window.matchMedia?.('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          navigator.maxTouchPoints > 0 ||
          window.innerWidth < 1024);
      setTouchCapable(Boolean(hasTouch));
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    if (!visible) {
      pointerIdRef.current = null;
      setKnobOffset({ x: 0, y: 0 });
      onMove(0, 0);
      onFlyVertical(0);
    }
  }, [visible, onMove, onFlyVertical]);

  if (!visible || !touchCapable) return null;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius && dist > 0) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    const normX = dx / maxRadius;
    const normY = -dy / maxRadius;
    const mag = Math.hypot(normX, normY);
    if (mag < 0.14) {
      onMove(0, 0);
    } else {
      onMove(normY, normX);
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const showInteract = hasNearbyPrompt || isDrivingCar || tricycleMode !== null;
  const interactShortLabel = isDrivingCar
    ? 'Labas'
    : tricycleMode !== null
      ? 'Baba'
      : promptLabel?.includes('Sakay')
        ? 'Sakay'
        : 'Buksan';

  return (
    <div
      data-testid="mobile-controls-overlay"
      className="pointer-events-none fixed inset-0 z-25 flex items-end justify-between px-3 pb-[84px] sm:pb-24 select-none"
    >
      {/* Left-Thumb Virtual Analog Stick */}
      <div
        ref={padRef}
        data-testid="mobile-joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        className="pointer-events-auto relative flex h-[116px] w-[116px] items-center justify-center rounded-full bg-[#191b1d]/82 border-2 border-white/30 touch-none shadow-xl"
      >
        <div className="h-[74px] w-[74px] rounded-full border border-white/15" />
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className="absolute h-12 w-12 rounded-full bg-white/85 border-2 border-slate-900 shadow-lg"
        />
      </div>

      {/* Right-Thumb Touch Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5 touch-none">
        {rifleEquipped && !isDrivingCar && tricycleMode === null && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="mobile-scope-btn"
              onClick={(e) => {
                e.stopPropagation();
                onToggleScope();
              }}
              className={`flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-xl active:scale-95 ${
                isScoped
                  ? 'bg-sky-500 border-white text-slate-950'
                  : 'bg-[#191b1d]/80 border-white/40 text-white'
              }`}
              aria-label="Toggle Scope"
            >
              <Crosshair className="h-5 w-5" />
            </button>
            <button
              type="button"
              data-testid="mobile-fire-btn"
              onClick={(e) => {
                e.stopPropagation();
                onFireSniper();
              }}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600/95 border-2 border-amber-300 text-white shadow-xl active:scale-95"
              aria-label="Fire Sniper"
            >
              <Target className="h-6 w-6" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          {isDrivingCar && (
            <button
              type="button"
              data-testid="mobile-lights-btn"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLights();
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#191b1d]/80 border-2 border-amber-300/60 text-amber-300 shadow-xl active:scale-95"
              aria-label="Toggle Headlights"
            >
              <Lightbulb className="h-5 w-5" />
            </button>
          )}

          {showInteract && (
            <button
              type="button"
              data-testid="mobile-interact-btn"
              onClick={(e) => {
                e.stopPropagation();
                onInteract();
              }}
              className="flex h-13 min-w-[54px] items-center justify-center gap-1 rounded-full bg-[#00b06f]/95 border-2 border-white/85 px-3 text-xs font-extrabold text-white shadow-xl active:scale-95"
              aria-label="Interact"
            >
              <Hand className="h-4 w-4" />
              <span>{interactShortLabel}</span>
            </button>
          )}

          {flyMode ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="mobile-fly-down-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onFlyVertical(-1);
                }}
                onPointerUp={() => onFlyVertical(0)}
                onPointerCancel={() => onFlyVertical(0)}
                onPointerLeave={() => onFlyVertical(0)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-700/90 border-2 border-white/70 text-white shadow-xl active:scale-95"
                aria-label="Fly Down"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                data-testid="mobile-fly-up-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onFlyVertical(1);
                }}
                onPointerUp={() => onFlyVertical(0)}
                onPointerCancel={() => onFlyVertical(0)}
                onPointerLeave={() => onFlyVertical(0)}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-500/95 border-2 border-white text-slate-950 shadow-xl active:scale-95"
                aria-label="Fly Up"
              >
                <ArrowUp className="h-6 w-6" />
              </button>
            </div>
          ) : (
            !isDrivingCar &&
            tricycleMode === null && (
              <button
                type="button"
                data-testid="mobile-jump-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-[#191b1d]/80 border-2 border-white/70 text-white shadow-xl active:scale-90"
                aria-label="Jump"
              >
                <ArrowUp className="h-6 w-6" />
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};
