import { Cell, CellType, getMatrix } from './Cell'
import { difficulties } from './difficulties'

export const renderText = (matrix: Cell[][]) => {
  const text = matrix
    .map((row) => {
      return row
        .map((cell) => (cell.type === CellType.MINE ? 'X' : cell.surroundedBy))
        .join(' ')
    })
    .join('\n')
  console.log(text)
}

export const startText = () => {
  const initialMatrix = getMatrix(difficulties.easy, { x: 3, y: 2 })
  renderText(initialMatrix)
}
