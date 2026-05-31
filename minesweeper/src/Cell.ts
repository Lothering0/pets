import { Difficulty } from './difficulties'

export enum CellType {
  EMPTY = 'empty',
  MINE = 'mine',
}

export interface Store {
  flags: number
  startTime: number | null
  endTime: number | null
  timer: NodeJS.Timeout | null
}

export const store: Store = {
  flags: 0,
  startTime: null,
  endTime: null,
  timer: null,
}

class GameEvent<T = void> {
  listeners = new Set<(data: T) => void>()

  constructor(public name: string) {}

  trigger(data: T) {
    for (const listener of this.listeners) {
      listener(data)
    }
    return this
  }

  listen(cb: (data: T) => void) {
    this.listeners.add(cb)
    return () => {
      this.listeners.delete(cb)
    }
  }
}

export const events = {
  win: new GameEvent('win'),
  loose: new GameEvent('loose'),
  end: new GameEvent('end'),
}

export class Cell {
  matrix: Cell[][]
  type = CellType.EMPTY
  surroundedBy = 0
  isOpened = false
  isFlagged = false
  x: number
  y: number

  constructor(params: { matrix: Cell[][]; x: number; y: number }) {
    this.matrix = params.matrix
    this.x = params.x
    this.y = params.y
  }

  flag() {
    if (store.endTime) {
      return
    }
    if (this.isOpened) {
      return
    }
    if (!this.isFlagged && store.flags > 0) {
      this.isFlagged = true
      store.flags--
    } else {
      this.isFlagged = false
      store.flags++
    }
  }

  open() {
    if (store.endTime) {
      return
    }
    if (this.isOpened) {
      return
    }
    if (this.type === CellType.MINE) {
      for (let y = 0; y < this.matrix.length; y++) {
        for (let x = 0; x < this.matrix[y]!.length; x++) {
          this.matrix[y]![x]!.isOpened = true
        }
      }
      events.end.trigger()
      events.loose.trigger()
      return
    }
    this.isOpened = true
    this.checkEmptyCellsLeft()
    if (this.surroundedBy > 0) {
      return
    }
    const surroundingCells = [
      this.matrix[this.y - 1]?.[this.x - 1],
      this.matrix[this.y - 1]?.[this.x],
      this.matrix[this.y - 1]?.[this.x + 1],
      this.matrix[this.y]?.[this.x - 1],
      this.matrix[this.y]?.[this.x + 1],
      this.matrix[this.y + 1]?.[this.x - 1],
      this.matrix[this.y + 1]?.[this.x],
      this.matrix[this.y + 1]?.[this.x + 1],
    ].filter((cell) => cell !== undefined)
    for (const cell of surroundingCells) {
      if (cell.type === CellType.MINE) {
        continue
      }
      if (cell.isOpened) {
        continue
      }
      if (cell.surroundedBy > 0) {
        cell.isOpened = true
        this.checkEmptyCellsLeft()
        continue
      }
      cell.open()
    }
  }

  private checkEmptyCellsLeft() {
    const areEmptyCellsLeft = this.matrix
      .flat()
      .some((cell) => !cell.isOpened && cell.type === CellType.EMPTY)
    if (!areEmptyCellsLeft) {
      events.end.trigger()
      events.win.trigger()
    }
  }
}

export const getMatrix = (
  difficulty: Difficulty,
  initialCell: { x: number; y: number },
): Cell[][] => {
  const matrix: Cell[][] = []

  for (let y = 0; y < difficulty.rows; y++) {
    const row: Cell[] = []
    for (let x = 0; x < difficulty.columns; x++) {
      row.push(new Cell({ matrix, x, y }))
    }
    matrix.push(row)
  }

  let minesCount = difficulty.minesCount

  const getCellType = (params: { x: number; y: number }) => {
    const isLastRow = params.y === difficulty.rows - 1
    const cellsAroundInitial = [
      matrix[initialCell.y - 1]?.[initialCell.x - 1],
      matrix[initialCell.y - 1]?.[initialCell.x],
      matrix[initialCell.y - 1]?.[initialCell.x + 1],
      matrix[initialCell.y]?.[initialCell.x - 1],
      matrix[initialCell.y]?.[initialCell.x],
      matrix[initialCell.y]?.[initialCell.x + 1],
      matrix[initialCell.y + 1]?.[initialCell.x - 1],
      matrix[initialCell.y + 1]?.[initialCell.x],
      matrix[initialCell.y + 1]?.[initialCell.x + 1],
    ]
    const isSafeZone = cellsAroundInitial.some(
      (cell) => params.x === cell?.x && params.y === cell?.y,
    )
    if (minesCount === 0) {
      return CellType.EMPTY
    }
    if (isSafeZone) {
      return CellType.EMPTY
    }
    if (isLastRow && difficulty.columns - params.x <= minesCount) {
      return CellType.MINE
    }
    return Math.random() > 0.8 ? CellType.MINE : CellType.EMPTY
  }

  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y]!.length; x++) {
      const cellType = getCellType({ x, y })
      matrix[y]![x]!.type = cellType
      if (cellType === CellType.MINE) {
        minesCount--
      }
    }
  }

  while (minesCount !== 0) {
    for (let y = 0; y < matrix.length; y++) {
      for (let x = 0; x < matrix[y]!.length; x++) {
        if (matrix[y]![x]!.type === CellType.MINE) {
          continue
        }
        const cellType = getCellType({ x, y })
        matrix[y]![x]!.type = cellType
        if (cellType === CellType.MINE) {
          minesCount--
        }
      }
    }
  }

  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y]!.length; x++) {
      if (matrix[y]![x]!.type === CellType.MINE) {
        continue
      }
      const surroundingCells = [
        matrix[y - 1]?.[x - 1],
        matrix[y - 1]?.[x],
        matrix[y - 1]?.[x + 1],
        matrix[y]?.[x - 1],
        matrix[y]?.[x + 1],
        matrix[y + 1]?.[x - 1],
        matrix[y + 1]?.[x],
        matrix[y + 1]?.[x + 1],
      ]
      matrix[y]![x]!.surroundedBy = surroundingCells.reduce((acc, cell) => {
        const value = cell?.type === CellType.MINE ? 1 : 0
        return acc + value
      }, 0)
    }
  }

  return matrix
}

export const getInitialMatrix = (difficulty: Difficulty): Cell[][] => {
  const matrix: Cell[][] = []

  for (let y = 0; y < difficulty.rows; y++) {
    const row: Cell[] = []
    for (let x = 0; x < difficulty.columns; x++) {
      row.push(new Cell({ matrix, x, y }))
    }
    matrix.push(row)
  }

  return matrix
}

export const fillWithFlags = (from: Cell[][], to: Cell[][]) => {
  for (let y = 0; y < from.length; y++) {
    for (let x = 0; x < from[y]!.length; x++) {
      if (from[y]?.[x]?.isFlagged) {
        to[y]?.[x]?.flag()
      }
    }
  }
}
