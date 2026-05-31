import {
  Cell,
  CellType,
  store,
  events,
  getInitialMatrix,
  getMatrix,
  fillWithFlags,
} from './Cell'
import { difficulties, Difficulty } from './difficulties'

const defineStyles = () => {
  let styles = document.querySelector<HTMLStyleElement>('#styles')
  if (!styles) {
    styles = document.createElement('style')
    styles.id = 'styles'
    styles.innerText = `
      * {
        box-sizing: border-box;
      }

      body {
        display: flex;
        justify-content: center;
        background: antiquewhite;
        font-family: sans;
        font-size: 20px;
      }

      #root {
        display: flex;
        width: fit-content;
        flex-direction: column;
        align-items: center;
        row-gap: 10px;
      }

      #meta {
        position: relative;
        display: flex;
        justify-content: space-between;
        width: 100%;
      }

      #timer {
        position: absolute;
        left: 50%;
        transform: translate(-50%);
      }

      #field {
        display: flex;
        flex-direction: column;
        width: fit-content;
      }

      .row {
        display: flex;
      }

      .mode-easy .cell {
        width: 50px;
        height: 50px;
        font-size: 35px;
      }

      .mode-medium .cell {
        width: 30px;
        height: 30px;
        font-size: 25px;
      }

      .mode-hard .cell {
        width: 26px;
        height: 26px;
        font-size: 20px;
      }

      .cell {
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        padding-top: 2px;
        user-select: none;
        cursor: pointer;
      }

      .cell.closed {
        position: relative;
      }

      .mode-easy .row:nth-child(2n - 1) .cell.closed:nth-child(2n - 1) {
        background: lawngreen;
      }

      .mode-easy .row:nth-child(2n - 1) .cell.closed:nth-child(2n) {
        background: greenyellow;
      }

      .mode-easy .row:nth-child(2n) .cell.closed:nth-child(2n - 1) {
        background: greenyellow;
      }

      .mode-easy .row:nth-child(2n) .cell.closed:nth-child(2n) {
        background: lawngreen;
      }

      .mode-medium .row:nth-child(2n - 1) .cell.closed:nth-child(2n - 1) {
        background: blueviolet;
      }

      .mode-medium .row:nth-child(2n - 1) .cell.closed:nth-child(2n) {
        background: #9430f0;
      }

      .mode-medium .row:nth-child(2n) .cell.closed:nth-child(2n - 1) {
        background: #9430f0;
      }

      .mode-medium .row:nth-child(2n) .cell.closed:nth-child(2n) {
        background: blueviolet;
      }

      .mode-hard .row:nth-child(2n - 1) .cell.closed:nth-child(2n - 1) {
        background: lightpink;
      }

      .mode-hard .row:nth-child(2n - 1) .cell.closed:nth-child(2n) {
        background: pink;
      }

      .mode-hard .row:nth-child(2n) .cell.closed:nth-child(2n - 1) {
        background: pink;
      }

      .mode-hard .row:nth-child(2n) .cell.closed:nth-child(2n) {
        background: lightpink;
      }

      .row:nth-child(2n - 1) .cell.empty:nth-child(2n - 1) {
        background: #f6e7a7;
      }

      .row:nth-child(2n - 1) .cell.empty:nth-child(2n) {
        background: #fbecae;
      }

      .row:nth-child(2n) .cell.empty:nth-child(2n - 1) {
        background: #fbecae;
      }

      .row:nth-child(2n) .cell.empty:nth-child(2n) {
        background: #f6e7a7;
      }

      .cell.closed:hover::after {
        position: absolute;
        content: '';
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(255, 255, 255, 0.5);
      }

      .cell.flagged {
        color: crimson;
      }

      .cell.mine {
        background: crimson;
      }

      .cell.empty-1 {
        color: deepskyblue;
      }

      .cell.empty-2 {
        color: mediumaquamarine;
      }

      .cell.empty-3 {
        color: darkorange;
      }

      .cell.empty-4 {
        color: blueviolet;
      }

      .cell.empty-5 {
        color: deeppink;
      }

      .cell.empty-6 {
        color: brown;
      }

      .cell.empty-7 {
        color: teal;
      }

      .cell.empty-8 {
        color: coral;
      }

      .reload-button {
        padding: 0;
        margin-top: 10px;
        background: none;
        border: none;
        font-size: 50px;
        cursor: pointer;
      }
    `
    document.body.prepend(styles)
  }
  return styles
}

const defineRoot = () => {
  let root = document.querySelector('#root')
  if (!root) {
    root = document.createElement('div')
    root.id = 'root'
    root.addEventListener('contextmenu', (event) => {
      event.preventDefault()
    })
    document.body.prepend(root)
  }
  root.innerHTML = ''
  const field = document.createElement('div')
  field.id = 'field'
  field.classList.add(`mode-${getDifficultyName()}`)
  root.appendChild(field)
  return root
}

const defineFlagsCounter = () => {
  const flagsCounter = document.createElement('div')
  flagsCounter.innerText = `🚩 ${store.flags}`
  return flagsCounter
}

const getTime = () => {
  if (store.startTime) {
    const milliseconds = Date.now() - store.startTime
    const seconds = Math.floor(milliseconds / 1000) % 60
    const minutes = Math.floor(milliseconds / 1000 / 60)
    return `⏰ ${minutes}:${seconds > 9 ? seconds : `0${seconds}`}`
  } else {
    return '⏰ 0:00'
  }
}

const defineTimer = () => {
  const timer = document.createElement('div')
  timer.id = 'timer'
  timer.innerText = getTime()
  store.timer = setInterval(() => {
    if (store.startTime) {
      timer.innerText = getTime()
    }
  }, 1000)
  return timer
}

const timer = defineTimer()

export const getDifficultyName = (): keyof typeof difficulties => {
  const difficulty =
    localStorage.getItem('difficulty') ?? Object.keys(difficulties)[0]!
  return difficulty as keyof typeof difficulties
}

const defineDifficultySelector = () => {
  const select = document.createElement('select')
  const difficultyNames = Object.keys(difficulties)
  const difficultyOptions = difficultyNames.map((difficulty) => {
    const option = document.createElement('option')
    option.innerText = difficulty
    option.value = difficulty
    return option
  })
  select.append(...difficultyOptions)
  select.value = getDifficultyName()
  select.addEventListener('input', (event) => {
    localStorage.setItem(
      'difficulty',
      (event.target as HTMLSelectElement)?.value,
    )
    location.reload()
  })
  return select
}

const defineMeta = () => {
  const meta = document.createElement('div')
  meta.id = 'meta'
  meta.appendChild(defineFlagsCounter())
  meta.appendChild(timer)
  meta.appendChild(defineDifficultySelector())
  return meta
}

events.win.listen(() => {
  alert('You won!')
})

events.loose.listen(() => {
  alert('You loose!')
})

events.end.listen(() => {
  store.endTime = Date.now()
  clearInterval(store.timer!)
  const reloadButton = document.createElement('button')
  reloadButton.addEventListener('click', () => {
    location.reload()
  })
  reloadButton.classList.add('reload-button')
  reloadButton.innerText = '▶️'
  setTimeout(() => {
    document.querySelector('#root')?.appendChild(reloadButton)
  })
})

export const renderInitialDom = (
  matrix: Cell[][],
): Promise<{ x: number; y: number }> => {
  const { promise: initialCellPromise, resolve } = Promise.withResolvers<{
    x: number
    y: number
  }>()
  defineStyles()
  const root = defineRoot()
  const field = root.querySelector('#field')
  for (let y = 0; y < matrix.length; y++) {
    const row = document.createElement('div')
    row.classList.add('row')
    for (let x = 0; x < matrix[y]!.length; x++) {
      const cell = matrix[y]![x]!
      const cellNode = document.createElement('div')
      cellNode.classList.add('cell', 'closed')
      cellNode.addEventListener('contextmenu', () => {
        cell.flag()
        resolve(renderInitialDom(matrix))
      })
      cellNode.addEventListener('click', () => {
        resolve({ x, y })
      })
      if (cell.isFlagged) {
        cellNode.innerText = '🚩'
        cellNode.classList.add('flagged')
      }
      row.appendChild(cellNode)
    }
    field?.appendChild(row)
  }
  root?.prepend(defineMeta())
  return initialCellPromise
}

export const renderDom = (matrix: Cell[][]) => {
  defineStyles()
  const root = defineRoot()
  const field = root.querySelector('#field')
  for (let y = 0; y < matrix.length; y++) {
    const row = document.createElement('div')
    row.classList.add('row')
    for (let x = 0; x < matrix[y]!.length; x++) {
      const cell = matrix[y]![x]!
      const cellNode = document.createElement('div')
      cellNode.classList.add('cell')
      cellNode.addEventListener('contextmenu', () => {
        if (store.endTime) {
          return
        }
        cell.flag()
        renderDom(matrix)
      })
      cellNode.addEventListener('click', () => {
        if (store.endTime) {
          return
        }
        cell.open()
        renderDom(matrix)
      })
      if (!cell.isOpened) {
        cellNode.classList.add('closed')
        if (cell.isFlagged) {
          cellNode.innerText = '🚩'
          cellNode.classList.add('flagged')
        }
      } else if (cell.type === CellType.EMPTY) {
        cellNode.classList.add('empty', `empty-${cell.surroundedBy}`)
        cellNode.innerText =
          cell.surroundedBy > 0 ? String(cell.surroundedBy) : ''
      } else {
        cellNode.innerText = '💣'
        cellNode.classList.add('mine')
      }
      row.appendChild(cellNode)
    }
    field?.appendChild(row)
  }
  root?.prepend(defineMeta())
}

export const startDom = async () => {
  const difficulty = difficulties[getDifficultyName()]
  store.flags = difficulty.minesCount
  const initialMatrix = getInitialMatrix(difficulty)
  const coordinates = await renderInitialDom(initialMatrix)
  store.startTime = Date.now()
  const matrix = getMatrix(difficulty, coordinates)
  matrix[coordinates.y]![coordinates.x]!.open()
  store.flags = difficulty.minesCount
  fillWithFlags(initialMatrix, matrix)
  renderDom(matrix)
}
