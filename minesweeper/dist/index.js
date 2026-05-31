"use strict";
(() => {
  // src/Cell.ts
  var store = {
    flags: 0,
    startTime: null,
    endTime: null,
    timer: null
  };
  var GameEvent = class {
    constructor(name) {
      this.name = name;
      this.listeners = /* @__PURE__ */ new Set();
    }
    trigger(data) {
      for (const listener of this.listeners) {
        listener(data);
      }
      return this;
    }
    listen(cb) {
      this.listeners.add(cb);
      return () => {
        this.listeners.delete(cb);
      };
    }
  };
  var events = {
    win: new GameEvent("win"),
    loose: new GameEvent("loose"),
    end: new GameEvent("end")
  };
  var Cell = class {
    constructor(params) {
      this.type = "empty" /* EMPTY */;
      this.surroundedBy = 0;
      this.isOpened = false;
      this.isFlagged = false;
      this.matrix = params.matrix;
      this.x = params.x;
      this.y = params.y;
    }
    flag() {
      if (store.endTime) {
        return;
      }
      if (this.isOpened) {
        return;
      }
      if (!this.isFlagged && store.flags > 0) {
        this.isFlagged = true;
        store.flags--;
      } else {
        this.isFlagged = false;
        store.flags++;
      }
    }
    open() {
      if (store.endTime) {
        return;
      }
      if (this.isOpened) {
        return;
      }
      if (this.type === "mine" /* MINE */) {
        for (let y = 0; y < this.matrix.length; y++) {
          for (let x = 0; x < this.matrix[y].length; x++) {
            this.matrix[y][x].isOpened = true;
          }
        }
        events.end.trigger();
        events.loose.trigger();
        return;
      }
      this.isOpened = true;
      this.checkEmptyCellsLeft();
      if (this.surroundedBy > 0) {
        return;
      }
      const surroundingCells = [
        this.matrix[this.y - 1]?.[this.x - 1],
        this.matrix[this.y - 1]?.[this.x],
        this.matrix[this.y - 1]?.[this.x + 1],
        this.matrix[this.y]?.[this.x - 1],
        this.matrix[this.y]?.[this.x + 1],
        this.matrix[this.y + 1]?.[this.x - 1],
        this.matrix[this.y + 1]?.[this.x],
        this.matrix[this.y + 1]?.[this.x + 1]
      ].filter((cell) => cell !== void 0);
      for (const cell of surroundingCells) {
        if (cell.type === "mine" /* MINE */) {
          continue;
        }
        if (cell.isOpened) {
          continue;
        }
        if (cell.surroundedBy > 0) {
          cell.isOpened = true;
          this.checkEmptyCellsLeft();
          continue;
        }
        cell.open();
      }
    }
    checkEmptyCellsLeft() {
      const areEmptyCellsLeft = this.matrix.flat().some((cell) => !cell.isOpened && cell.type === "empty" /* EMPTY */);
      if (!areEmptyCellsLeft) {
        events.end.trigger();
        events.win.trigger();
      }
    }
  };
  var getMatrix = (difficulty, initialCell) => {
    const matrix = [];
    for (let y = 0; y < difficulty.rows; y++) {
      const row = [];
      for (let x = 0; x < difficulty.columns; x++) {
        row.push(new Cell({ matrix, x, y }));
      }
      matrix.push(row);
    }
    let minesCount = difficulty.minesCount;
    const getCellType = (params) => {
      const isLastRow = params.y === difficulty.rows - 1;
      const cellsAroundInitial = [
        matrix[initialCell.y - 1]?.[initialCell.x - 1],
        matrix[initialCell.y - 1]?.[initialCell.x],
        matrix[initialCell.y - 1]?.[initialCell.x + 1],
        matrix[initialCell.y]?.[initialCell.x - 1],
        matrix[initialCell.y]?.[initialCell.x],
        matrix[initialCell.y]?.[initialCell.x + 1],
        matrix[initialCell.y + 1]?.[initialCell.x - 1],
        matrix[initialCell.y + 1]?.[initialCell.x],
        matrix[initialCell.y + 1]?.[initialCell.x + 1]
      ];
      const isSafeZone = cellsAroundInitial.some(
        (cell) => params.x === cell?.x && params.y === cell?.y
      );
      if (minesCount === 0) {
        return "empty" /* EMPTY */;
      }
      if (isSafeZone) {
        return "empty" /* EMPTY */;
      }
      if (isLastRow && difficulty.columns - params.x <= minesCount) {
        return "mine" /* MINE */;
      }
      return Math.random() > 0.8 ? "mine" /* MINE */ : "empty" /* EMPTY */;
    };
    for (let y = 0; y < matrix.length; y++) {
      for (let x = 0; x < matrix[y].length; x++) {
        const cellType = getCellType({ x, y });
        matrix[y][x].type = cellType;
        if (cellType === "mine" /* MINE */) {
          minesCount--;
        }
      }
    }
    while (minesCount !== 0) {
      for (let y = 0; y < matrix.length; y++) {
        for (let x = 0; x < matrix[y].length; x++) {
          if (matrix[y][x].type === "mine" /* MINE */) {
            continue;
          }
          const cellType = getCellType({ x, y });
          matrix[y][x].type = cellType;
          if (cellType === "mine" /* MINE */) {
            minesCount--;
          }
        }
      }
    }
    for (let y = 0; y < matrix.length; y++) {
      for (let x = 0; x < matrix[y].length; x++) {
        if (matrix[y][x].type === "mine" /* MINE */) {
          continue;
        }
        const surroundingCells = [
          matrix[y - 1]?.[x - 1],
          matrix[y - 1]?.[x],
          matrix[y - 1]?.[x + 1],
          matrix[y]?.[x - 1],
          matrix[y]?.[x + 1],
          matrix[y + 1]?.[x - 1],
          matrix[y + 1]?.[x],
          matrix[y + 1]?.[x + 1]
        ];
        matrix[y][x].surroundedBy = surroundingCells.reduce((acc, cell) => {
          const value = cell?.type === "mine" /* MINE */ ? 1 : 0;
          return acc + value;
        }, 0);
      }
    }
    return matrix;
  };
  var getInitialMatrix = (difficulty) => {
    const matrix = [];
    for (let y = 0; y < difficulty.rows; y++) {
      const row = [];
      for (let x = 0; x < difficulty.columns; x++) {
        row.push(new Cell({ matrix, x, y }));
      }
      matrix.push(row);
    }
    return matrix;
  };
  var fillWithFlags = (from, to) => {
    for (let y = 0; y < from.length; y++) {
      for (let x = 0; x < from[y].length; x++) {
        if (from[y]?.[x]?.isFlagged) {
          to[y]?.[x]?.flag();
        }
      }
    }
  };

  // src/difficulties.ts
  var difficulties = {
    easy: {
      minesCount: 10,
      columns: 6,
      rows: 12
    },
    medium: {
      minesCount: 35,
      columns: 10,
      rows: 19
    },
    hard: {
      minesCount: 75,
      columns: 14,
      rows: 26
    }
  };

  // src/dom.ts
  var defineStyles = () => {
    let styles = document.querySelector("#styles");
    if (!styles) {
      styles = document.createElement("style");
      styles.id = "styles";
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
    `;
      document.body.prepend(styles);
    }
    return styles;
  };
  var defineRoot = () => {
    let root = document.querySelector("#root");
    if (!root) {
      root = document.createElement("div");
      root.id = "root";
      root.addEventListener("contextmenu", (event) => {
        event.preventDefault();
      });
      document.body.prepend(root);
    }
    root.innerHTML = "";
    const field = document.createElement("div");
    field.id = "field";
    field.classList.add(`mode-${getDifficultyName()}`);
    root.appendChild(field);
    return root;
  };
  var defineFlagsCounter = () => {
    const flagsCounter = document.createElement("div");
    flagsCounter.innerText = `\u{1F6A9} ${store.flags}`;
    return flagsCounter;
  };
  var getTime = () => {
    if (store.startTime) {
      const milliseconds = Date.now() - store.startTime;
      const seconds = Math.floor(milliseconds / 1e3) % 60;
      const minutes = Math.floor(milliseconds / 1e3 / 60);
      return `\u23F0 ${minutes}:${seconds > 9 ? seconds : `0${seconds}`}`;
    } else {
      return "\u23F0 0:00";
    }
  };
  var defineTimer = () => {
    const timer2 = document.createElement("div");
    timer2.id = "timer";
    timer2.innerText = getTime();
    store.timer = setInterval(() => {
      if (store.startTime) {
        timer2.innerText = getTime();
      }
    }, 1e3);
    return timer2;
  };
  var timer = defineTimer();
  var getDifficultyName = () => {
    const difficulty = localStorage.getItem("difficulty") ?? Object.keys(difficulties)[0];
    return difficulty;
  };
  var defineDifficultySelector = () => {
    const select = document.createElement("select");
    const difficultyNames = Object.keys(difficulties);
    const difficultyOptions = difficultyNames.map((difficulty) => {
      const option = document.createElement("option");
      option.innerText = difficulty;
      option.value = difficulty;
      return option;
    });
    select.append(...difficultyOptions);
    select.value = getDifficultyName();
    select.addEventListener("input", (event) => {
      localStorage.setItem(
        "difficulty",
        event.target?.value
      );
      location.reload();
    });
    return select;
  };
  var defineMeta = () => {
    const meta = document.createElement("div");
    meta.id = "meta";
    meta.appendChild(defineFlagsCounter());
    meta.appendChild(timer);
    meta.appendChild(defineDifficultySelector());
    return meta;
  };
  events.win.listen(() => {
    alert("You won!");
  });
  events.loose.listen(() => {
    alert("You loose!");
  });
  events.end.listen(() => {
    store.endTime = Date.now();
    clearInterval(store.timer);
    const reloadButton = document.createElement("button");
    reloadButton.addEventListener("click", () => {
      location.reload();
    });
    reloadButton.classList.add("reload-button");
    reloadButton.innerText = "\u25B6\uFE0F";
    setTimeout(() => {
      document.querySelector("#root")?.appendChild(reloadButton);
    });
  });
  var renderInitialDom = (matrix) => {
    const { promise: initialCellPromise, resolve } = Promise.withResolvers();
    defineStyles();
    const root = defineRoot();
    const field = root.querySelector("#field");
    for (let y = 0; y < matrix.length; y++) {
      const row = document.createElement("div");
      row.classList.add("row");
      for (let x = 0; x < matrix[y].length; x++) {
        const cell = matrix[y][x];
        const cellNode = document.createElement("div");
        cellNode.classList.add("cell", "closed");
        cellNode.addEventListener("contextmenu", () => {
          cell.flag();
          resolve(renderInitialDom(matrix));
        });
        cellNode.addEventListener("click", () => {
          resolve({ x, y });
        });
        if (cell.isFlagged) {
          cellNode.innerText = "\u{1F6A9}";
          cellNode.classList.add("flagged");
        }
        row.appendChild(cellNode);
      }
      field?.appendChild(row);
    }
    root?.prepend(defineMeta());
    return initialCellPromise;
  };
  var renderDom = (matrix) => {
    defineStyles();
    const root = defineRoot();
    const field = root.querySelector("#field");
    for (let y = 0; y < matrix.length; y++) {
      const row = document.createElement("div");
      row.classList.add("row");
      for (let x = 0; x < matrix[y].length; x++) {
        const cell = matrix[y][x];
        const cellNode = document.createElement("div");
        cellNode.classList.add("cell");
        cellNode.addEventListener("contextmenu", () => {
          if (store.endTime) {
            return;
          }
          cell.flag();
          renderDom(matrix);
        });
        cellNode.addEventListener("click", () => {
          if (store.endTime) {
            return;
          }
          cell.open();
          renderDom(matrix);
        });
        if (!cell.isOpened) {
          cellNode.classList.add("closed");
          if (cell.isFlagged) {
            cellNode.innerText = "\u{1F6A9}";
            cellNode.classList.add("flagged");
          }
        } else if (cell.type === "empty" /* EMPTY */) {
          cellNode.classList.add("empty", `empty-${cell.surroundedBy}`);
          cellNode.innerText = cell.surroundedBy > 0 ? String(cell.surroundedBy) : "";
        } else {
          cellNode.innerText = "\u{1F4A3}";
          cellNode.classList.add("mine");
        }
        row.appendChild(cellNode);
      }
      field?.appendChild(row);
    }
    root?.prepend(defineMeta());
  };
  var startDom = async () => {
    const difficulty = difficulties[getDifficultyName()];
    store.flags = difficulty.minesCount;
    const initialMatrix = getInitialMatrix(difficulty);
    const coordinates = await renderInitialDom(initialMatrix);
    store.startTime = Date.now();
    const matrix = getMatrix(difficulty, coordinates);
    matrix[coordinates.y][coordinates.x].open();
    store.flags = difficulty.minesCount;
    fillWithFlags(initialMatrix, matrix);
    renderDom(matrix);
  };

  // src/index.ts
  startDom();
})();
