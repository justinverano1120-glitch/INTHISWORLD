import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { robloxAudio } from '../audio/robloxAudio';
import {
  MATCHSTICK_PUZZLES,
  createMatchstickBoard,
  evaluateMatchstickBoard,
  type MatchstickBoardPart,
  type MatchstickBoardState,
  type MatchstickPickRef,
} from '../game/matchstickLogic';

interface MatchstickGameModalProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onClose: () => void;
}

const DIGIT_SLOT_POSITIONS: readonly string[] = [
  'h-[12px] w-[44px] left-[12px] top-[4px] sm:h-[14px] sm:w-[56px] sm:left-[14px] sm:top-[5px]', // a (top)
  'w-[12px] h-[44px] top-[13px] right-[3px] sm:w-[14px] sm:h-[56px] sm:top-[16px] sm:right-[4px]', // b (top-right)
  'w-[12px] h-[44px] top-[65px] right-[3px] sm:w-[14px] sm:h-[56px] sm:top-[80px] sm:right-[4px]', // c (bottom-right)
  'h-[12px] w-[44px] left-[12px] top-[108px] sm:h-[14px] sm:w-[56px] sm:left-[14px] sm:top-[133px]', // d (bottom)
  'w-[12px] h-[44px] top-[65px] left-[3px] sm:w-[14px] sm:h-[56px] sm:top-[80px] sm:left-[4px]', // e (bottom-left)
  'w-[12px] h-[44px] top-[13px] left-[3px] sm:w-[14px] sm:h-[56px] sm:top-[16px] sm:left-[4px]', // f (top-left)
  'h-[12px] w-[44px] left-[12px] top-[56px] sm:h-[14px] sm:w-[56px] sm:left-[14px] sm:top-[69px]', // g (middle)
];

const DIGIT_IS_VERTICAL: readonly boolean[] = [
  false,
  true,
  true,
  false,
  true,
  true,
  false,
];

const OP_SLOT_POSITIONS: readonly string[] = [
  'h-[12px] w-[46px] top-[56px] left-[6px] sm:h-[14px] sm:w-[58px] sm:top-[69px] sm:left-[7px]', // horizontal
  'w-[12px] h-[46px] top-[39px] left-[23px] sm:w-[14px] sm:h-[58px] sm:top-[47px] sm:left-[29px]', // vertical
];

export const MatchstickGameModal: React.FC<MatchstickGameModalProps> = ({
  soundEnabled,
  onToggleSound,
  onClose,
}) => {
  const [currentLevel, setCurrentLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [board, setBoard] = useState<MatchstickBoardState>(() =>
    createMatchstickBoard(MATCHSTICK_PUZZLES[0])
  );
  const [pickedStick, setPickedStick] = useState<MatchstickPickRef | null>(null);
  const [levelSolved, setLevelSolved] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [shakeBoard, setShakeBoard] = useState(false);
  const [statusTheme, setStatusTheme] = useState<
    'amber' | 'picked' | 'success' | 'error'
  >('amber');
  const [solvedSummary, setSolvedSummary] = useState<string | null>(null);

  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrongResetTimerRef = useRef<number | null>(null);
  const confettiRafRef = useRef<number | null>(null);

  const puzzle = MATCHSTICK_PUZZLES[currentLevel];
  const totalLevels = MATCHSTICK_PUZZLES.length;
  const isLastLevel = currentLevel === totalLevels - 1;

  const clearTimers = useCallback(() => {
    if (wrongResetTimerRef.current !== null) {
      window.clearTimeout(wrongResetTimerRef.current);
      wrongResetTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (confettiRafRef.current !== null) {
        cancelAnimationFrame(confettiRafRef.current);
      }
    };
  }, [clearTimers]);

  const launchConfetti = useCallback(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      '#f59e0b',
      '#ef4444',
      '#10b981',
      '#3b82f6',
      '#a855f7',
      '#facc15',
    ];
    const particles = Array.from({ length: 85 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 180,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 12 - 4,
      size: Math.random() * 8 + 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
    }));

    if (confettiRafRef.current !== null) {
      cancelAnimationFrame(confettiRafRef.current);
    }

    let frame = 0;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.rotation += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });

      frame += 1;
      if (frame < 95) {
        confettiRafRef.current = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiRafRef.current = null;
      }
    };
    confettiRafRef.current = requestAnimationFrame(animate);
  }, []);

  const loadLevel = useCallback(
    (idx: number) => {
      clearTimers();
      setCurrentLevel(idx);
      setBoard(createMatchstickBoard(MATCHSTICK_PUZZLES[idx]));
      setPickedStick(null);
      setLevelSolved(false);
      setHintVisible(false);
      setShakeBoard(false);
      setStatusTheme('amber');
      setSolvedSummary(null);
    },
    [clearTimers]
  );

  const handleReset = () => {
    robloxAudio.playMatchstickSound('pickup');
    loadLevel(currentLevel);
  };

  const handleShowHint = () => {
    robloxAudio.playMatchstickSound('pickup');
    setHintVisible((v) => !v);
  };

  const handleNextLevel = () => {
    robloxAudio.playMatchstickSound('pickup');
    if (currentLevel < totalLevels - 1) {
      loadLevel(currentLevel + 1);
    } else {
      setScore(0);
      loadLevel(0);
    }
  };

  const handleSlotClick = (part: MatchstickBoardPart, index: number) => {
    if (levelSolved) return;

    const active = board[part][index] === 1;

    // Case 1: Nothing picked yet -> Pick active stick
    if (!pickedStick) {
      if (!active) return;
      setPickedStick({ part, index });
      setStatusTheme('picked');
      robloxAudio.playMatchstickSound('pickup');
      return;
    }

    // Case 2: Put picked stick back down in same slot
    if (pickedStick.part === part && pickedStick.index === index) {
      setPickedStick(null);
      setStatusTheme('amber');
      robloxAudio.playMatchstickSound('place');
      return;
    }

    // Case 3: Switch selection to another active stick
    if (active) {
      setPickedStick({ part, index });
      setStatusTheme('picked');
      robloxAudio.playMatchstickSound('pickup');
      return;
    }

    // Case 4: Place picked stick into empty slot and evaluate equation
    const nextBoard: MatchstickBoardState = {
      left: [...board.left],
      op: [...board.op] as [0 | 1, 0 | 1],
      right: [...board.right],
      result: [...board.result],
    };
    nextBoard[pickedStick.part][pickedStick.index] = 0;
    nextBoard[part][index] = 1;

    setBoard(nextBoard);
    setPickedStick(null);
    robloxAudio.playMatchstickSound('place');

    const evalRes = evaluateMatchstickBoard(nextBoard);
    if (evalRes.valid) {
      setLevelSolved(true);
      setScore((s) => s + 100);
      setStatusTheme('success');
      setSolvedSummary(
        `${evalRes.left} ${evalRes.op} ${evalRes.right} = ${evalRes.result}`
      );
      robloxAudio.playMatchstickSound('win');
      launchConfetti();
    } else {
      robloxAudio.playMatchstickSound('wrong');
      setStatusTheme('error');
      setShakeBoard(false);
      window.requestAnimationFrame(() => setShakeBoard(true));
      clearTimers();
      wrongResetTimerRef.current = window.setTimeout(() => {
        setBoard(createMatchstickBoard(MATCHSTICK_PUZZLES[currentLevel]));
        setPickedStick(null);
        setStatusTheme('amber');
        setShakeBoard(false);
      }, 1250);
    }
  };

  const renderDigit = (part: 'left' | 'right' | 'result', segments: readonly (0 | 1)[]) => (
    <div className="relative h-[124px] w-[68px] shrink-0 sm:h-[152px] sm:w-[84px]">
      {segments.map((isActive, idx) => {
        const isVertical = DIGIT_IS_VERTICAL[idx];
        const isPicked =
          pickedStick?.part === part && pickedStick.index === idx;
        const canDrop = !isActive && pickedStick !== null;

        let slotLookClass = '';
        if (isPicked) {
          slotLookClass = isVertical
            ? 'matchstick-stick-picked-v'
            : 'matchstick-stick-picked-h';
        } else if (isActive) {
          slotLookClass = `${isVertical ? 'matchstick-stick-v' : 'matchstick-stick-h'} hover:scale-[1.09] hover:shadow-[0_0_14px_rgba(253,224,71,0.8),0_4px_8px_rgba(0,0,0,0.5)]`;
        } else if (canDrop) {
          slotLookClass = 'matchstick-slot-drop';
        } else {
          slotLookClass = 'matchstick-slot-empty';
        }

        return (
          <button
            key={`${part}-${idx}`}
            type="button"
            data-testid={`slot-${part}-${idx}`}
            aria-label={`${part} segment ${idx}`}
            onClick={() => handleSlotClick(part, idx)}
            className={`absolute cursor-pointer rounded-full transition-all duration-150 ${DIGIT_SLOT_POSITIONS[idx]} ${slotLookClass}`}
          />
        );
      })}
    </div>
  );

  const renderOperator = () => (
    <div className="relative h-[124px] w-[58px] shrink-0 sm:h-[152px] sm:w-[72px]">
      {board.op.map((isActive, idx) => {
        const isVertical = idx === 1;
        const isPicked =
          pickedStick?.part === 'op' && pickedStick.index === idx;
        const canDrop = !isActive && pickedStick !== null;

        let slotLookClass = '';
        if (isPicked) {
          slotLookClass = isVertical
            ? 'matchstick-stick-picked-v'
            : 'matchstick-stick-picked-h';
        } else if (isActive) {
          slotLookClass = `${isVertical ? 'matchstick-stick-v' : 'matchstick-stick-h'} hover:scale-[1.09] hover:shadow-[0_0_14px_rgba(253,224,71,0.8),0_4px_8px_rgba(0,0,0,0.5)]`;
        } else if (canDrop) {
          slotLookClass = 'matchstick-slot-drop';
        } else {
          slotLookClass = 'matchstick-slot-empty';
        }

        return (
          <button
            key={`op-${idx}`}
            type="button"
            data-testid={`slot-op-${idx}`}
            aria-label={`operator bar ${idx === 0 ? 'horizontal' : 'vertical'}`}
            onClick={() => handleSlotClick('op', idx)}
            className={`absolute cursor-pointer rounded-full transition-all duration-150 ${OP_SLOT_POSITIONS[idx]} ${slotLookClass}`}
          />
        );
      })}
    </div>
  );

  const renderEquals = () => (
    <div className="relative h-[124px] w-[58px] shrink-0 sm:h-[152px] sm:w-[72px]">
      <div className="matchstick-stick-h absolute left-[7px] top-[44px] h-[12px] w-[44px] rounded-full sm:left-[9px] sm:top-[54px] sm:h-[14px] sm:w-[54px]" />
      <div className="matchstick-stick-h absolute left-[7px] top-[68px] h-[12px] w-[44px] rounded-full sm:left-[9px] sm:top-[84px] sm:h-[14px] sm:w-[54px]" />
    </div>
  );

  const bannerThemeClass =
    statusTheme === 'picked'
      ? 'bg-yellow-100 border-yellow-400 text-amber-950 shadow-sm'
      : statusTheme === 'success'
        ? 'bg-emerald-100 border-emerald-400 text-emerald-950 shadow-sm'
        : statusTheme === 'error'
          ? 'bg-rose-100 border-rose-400 text-rose-950'
          : 'bg-amber-50 border-amber-200 text-amber-950';

  return (
    <div
      data-testid="matchstick-game-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-5 select-none"
    >
      <canvas
        ref={confettiCanvasRef}
        className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
      />

      <main className="font-display relative mx-auto w-full max-w-2xl rounded-[32px] border-4 border-amber-500 bg-[#fffdf9] p-4 sm:p-7 text-amber-950 shadow-[0_18px_0_#d97706,0_26px_40px_rgba(0,0,0,0.45)]">
        {/* Top Header */}
        <header className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
          <div className="flex items-center gap-2">
            <span
              data-testid="matchstick-level-badge"
              className="rounded-full bg-amber-500 px-3.5 py-1.5 text-sm font-bold text-white shadow-sm sm:text-base"
            >
              Level {currentLevel + 1} / {totalLevels}
            </span>
            <div className="flex items-center gap-1 rounded-full border-2 border-amber-300 bg-amber-100 px-3 py-1">
              <span className="text-lg">⭐</span>
              <span
                data-testid="matchstick-score-display"
                className="text-sm font-bold text-amber-900 sm:text-base"
              >
                {score}
              </span>
            </div>
          </div>

          <h2 className="hidden text-xl font-bold tracking-tight text-amber-900 sm:block">
            🔥 Matchstick Math
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="matchstick-sound-btn"
              onClick={onToggleSound}
              title="Toggle Sound"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-amber-300 bg-amber-100 text-lg text-amber-900 shadow-[0_3px_0_#fcd34d] transition-transform hover:bg-amber-200 active:translate-y-1"
            >
              {soundEnabled ? '🔊' : '🔇'}
            </button>
            <button
              type="button"
              data-testid="close-matchstick-btn"
              aria-label="Close Matchstick Math"
              onClick={() => {
                robloxAudio.playMatchstickSound('place');
                onClose();
              }}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-rose-300 bg-rose-100 text-rose-800 shadow-[0_3px_0_#fda4af] transition-transform hover:bg-rose-200 active:translate-y-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Live Status Banner */}
        <div
          data-testid="matchstick-status-banner"
          className={`mb-4 rounded-2xl border-2 px-4 py-2.5 text-center transition-all ${bannerThemeClass}`}
        >
          {statusTheme === 'picked' && (
            <p className="text-sm font-semibold sm:text-base">
              🔥 <strong>1 Matchstick Picked Up!</strong> Click any glowing empty slot to place it.
            </p>
          )}
          {statusTheme === 'success' && (
            <p className="text-sm font-semibold sm:text-base">
              {isLastLevel ? (
                <>
                  🏆 <strong>AMAZING!</strong> {solvedSummary}! You beat all {totalLevels} levels!
                </>
              ) : (
                <>
                  🎉 <strong>Awesome!</strong> {solvedSummary} is TRUE!
                </>
              )}
            </p>
          )}
          {statusTheme === 'error' && (
            <p className="text-sm font-semibold sm:text-base">
              🤔 <strong>Not quite!</strong> Try moving a different stick...
            </p>
          )}
          {statusTheme === 'amber' && (
            <p className="text-sm font-semibold sm:text-base">
              Move <span className="font-bold text-red-600 underline">1 matchstick</span> to make the equation true!
            </p>
          )}
        </div>

        {/* Felt Play Mat */}
        <section
          className={`mb-4 flex items-center justify-center rounded-[24px] border-4 border-[#162b23] bg-gradient-to-br from-[#2b4c3f] to-[#1e382e] px-3 py-6 shadow-[inset_0_6px_14px_rgba(0,0,0,0.45),0_4px_0_rgba(255,255,255,0.6)] sm:px-6 sm:py-8 ${
            shakeBoard ? 'matchstick-shake' : ''
          }`}
        >
          <div className="flex items-center justify-center gap-1.5 sm:gap-3">
            {renderDigit('left', board.left)}
            {renderOperator()}
            {renderDigit('right', board.right)}
            {renderEquals()}
            {renderDigit('result', board.result)}
          </div>
        </section>

        {/* Hint Box */}
        {hintVisible && (
          <div
            data-testid="matchstick-hint-box"
            className="mb-4 rounded-2xl border-2 border-sky-300 bg-sky-50 px-4 py-2.5 text-center text-sm font-medium text-sky-900 sm:text-base"
          >
            💡 {puzzle.hint}
          </div>
        )}

        {/* Footer Controls */}
        <footer className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            data-testid="matchstick-reset-btn"
            onClick={handleReset}
            className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-rose-500 px-4 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#be123c] transition-transform hover:bg-rose-600 active:translate-y-1 sm:px-5 sm:text-base"
          >
            🔄 Reset Stick
          </button>

          <button
            type="button"
            data-testid="matchstick-hint-btn"
            onClick={handleShowHint}
            className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#0369a1] transition-transform hover:bg-sky-600 active:translate-y-1 sm:px-5 sm:text-base"
          >
            💡 Hint
          </button>

          {levelSolved && (
            <button
              type="button"
              data-testid="matchstick-next-btn"
              onClick={handleNextLevel}
              className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#047857] ring-4 ring-emerald-300/80 transition-transform hover:bg-emerald-600 active:translate-y-1 sm:px-6 sm:text-base"
            >
              {isLastLevel ? 'Play Again 🔄' : 'Next Level ➡️'}
            </button>
          )}
        </footer>
      </main>
    </div>
  );
};
