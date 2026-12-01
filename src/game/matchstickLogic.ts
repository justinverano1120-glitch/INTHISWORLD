export type MatchstickSegmentState = 0 | 1;

export type MatchstickOperator = '+' | '-';

export interface MatchstickPuzzle {
  id: number;
  left: number;
  op: MatchstickOperator;
  right: number;
  result: number;
  hint: string;
}

export type MatchstickBoardPart = 'left' | 'op' | 'right' | 'result';

export interface MatchstickBoardState {
  left: MatchstickSegmentState[];
  op: [MatchstickSegmentState, MatchstickSegmentState];
  right: MatchstickSegmentState[];
  result: MatchstickSegmentState[];
}

export interface MatchstickPickRef {
  part: MatchstickBoardPart;
  index: number;
}

/**
 * 7-Segment Lookup Map for Digits 0-9
 * Segment order: [a (top), b (top-right), c (bottom-right), d (bottom), e (bottom-left), f (top-left), g (middle)]
 */
export const DIGIT_SEGMENTS: Record<number, readonly MatchstickSegmentState[]> = {
  0: [1, 1, 1, 1, 1, 1, 0],
  1: [0, 1, 1, 0, 0, 0, 0],
  2: [1, 1, 0, 1, 1, 0, 1],
  3: [1, 1, 1, 1, 0, 0, 1],
  4: [0, 1, 1, 0, 0, 1, 1],
  5: [1, 0, 1, 1, 0, 1, 1],
  6: [1, 0, 1, 1, 1, 1, 1],
  7: [1, 1, 1, 0, 0, 0, 0],
  8: [1, 1, 1, 1, 1, 1, 1],
  9: [1, 1, 1, 1, 0, 1, 1],
};

/**
 * Curated 2-Level Matchstick Math Puzzle Curriculum (only 2 puzzles).
 */
export const MATCHSTICK_PUZZLES: readonly MatchstickPuzzle[] = [
  {
    id: 1,
    left: 6,
    op: '+',
    right: 4,
    result: 4,
    hint: "Try turning the '+' into a '-', or change the 6 into a 0!",
  },
  {
    id: 2,
    left: 3,
    op: '+',
    right: 3,
    result: 8,
    hint: 'Slide one stick on either 3 to turn it into a 5.',
  },
];

export function createMatchstickBoard(
  puzzle: MatchstickPuzzle
): MatchstickBoardState {
  return {
    left: [...(DIGIT_SEGMENTS[puzzle.left] ?? DIGIT_SEGMENTS[0])],
    op: [1, puzzle.op === '+' ? 1 : 0],
    right: [...(DIGIT_SEGMENTS[puzzle.right] ?? DIGIT_SEGMENTS[0])],
    result: [...(DIGIT_SEGMENTS[puzzle.result] ?? DIGIT_SEGMENTS[0])],
  };
}

export function decodeMatchstickDigit(
  segments: readonly MatchstickSegmentState[]
): number | null {
  if (segments.length !== 7) return null;
  for (let d = 0; d <= 9; d++) {
    const target = DIGIT_SEGMENTS[d];
    let match = true;
    for (let i = 0; i < 7; i++) {
      if (segments[i] !== target[i]) {
        match = false;
        break;
      }
    }
    if (match) return d;
  }
  return null;
}

export function decodeMatchstickOperator(
  opSegments: readonly [MatchstickSegmentState, MatchstickSegmentState]
): MatchstickOperator | null {
  if (opSegments[0] === 1 && opSegments[1] === 1) return '+';
  if (opSegments[0] === 1 && opSegments[1] === 0) return '-';
  return null;
}

export function evaluateMatchstickBoard(board: MatchstickBoardState): {
  valid: boolean;
  left: number | null;
  op: MatchstickOperator | null;
  right: number | null;
  result: number | null;
} {
  const left = decodeMatchstickDigit(board.left);
  const op = decodeMatchstickOperator(board.op);
  const right = decodeMatchstickDigit(board.right);
  const result = decodeMatchstickDigit(board.result);

  if (left === null || op === null || right === null || result === null) {
    return { valid: false, left, op, right, result };
  }

  const computed = op === '+' ? left + right : left - right;
  return {
    valid: computed === result,
    left,
    op,
    right,
    result,
  };
}
