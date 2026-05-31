export interface Difficulty {
  minesCount: number
  rows: number
  columns: number
}

export const difficulties: Record<'easy' | 'medium' | 'hard', Difficulty> = {
  easy: {
    minesCount: 10,
    columns: 6,
    rows: 12,
  },
  medium: {
    minesCount: 35,
    columns: 10,
    rows: 19,
  },
  hard: {
    minesCount: 75,
    columns: 14,
    rows: 26,
  },
}
