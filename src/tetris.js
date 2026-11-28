// src/tetris.js
// Small, dependency-free, monochrome Tetris. Theme-aware canvas.

const COLS = 10;
const ROWS = 20;
const CELL = 20;
const SPEED = 450; // ms per gravity step

const SHAPES = [
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
  [[1, 1], [1, 1]], // O
  [[0, 1, 0], [1, 1, 1], [0, 0, 0]], // T
  [[0, 1, 1], [1, 1, 0], [0, 0, 0]], // S
  [[1, 1, 0], [0, 1, 1], [0, 0, 0]], // Z
  [[1, 0, 0], [1, 1, 1], [0, 0, 0]], // J
  [[0, 0, 1], [1, 1, 1], [0, 0, 0]], // L
];

function rotateCW(m) {
  return m[0].map((_, i) => m.map((row) => row[i]).reverse());
}

export function initTetris() {
  const canvas = document.getElementById("tetrisCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("tetrisScore");
  const linesEl = document.getElementById("tetrisLines");
  const restartBtn = document.getElementById("tetrisRestart");
  const panel = document.getElementById("page-tetris");

  let board;
  let current;
  let score;
  let lines;
  let over;
  let timer;

  const emptyBoard = () =>
    Array.from({ length: ROWS }, () => Array(COLS).fill(0));

  function colors() {
    const s = getComputedStyle(document.documentElement);
    return {
      bg: s.getPropertyValue("--bg").trim() || "#ffffff",
      fg: s.getPropertyValue("--fg").trim() || "#111111",
      line: s.getPropertyValue("--line").trim() || "#e4e4e4",
    };
  }

  function isValid(m, x, y) {
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const nx = x + c;
        const ny = y + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
        if (ny >= 0 && board[ny][nx]) return false;
      }
    }
    return true;
  }

  function spawn() {
    const shape = SHAPES[(Math.random() * SHAPES.length) | 0].map((r) =>
      r.slice(),
    );
    current = { m: shape, x: ((COLS - shape.length) / 2) | 0, y: 0 };
    if (!isValid(current.m, current.x, current.y)) endGame();
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((v) => v)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(0));
        cleared++;
        r++; // re-check shifted row
      }
    }
    if (cleared) {
      lines += cleared;
      score += [0, 100, 300, 500, 800][cleared] || cleared * 200;
      updateStats();
    }
  }

  function lockPiece() {
    const m = current.m;
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (m[r][c]) {
          const ny = current.y + r;
          const nx = current.x + c;
          if (ny >= 0) board[ny][nx] = 1;
        }
      }
    }
    clearLines();
    spawn();
  }

  function updateStats() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (linesEl) linesEl.textContent = String(lines);
  }

  function move(dx) {
    if (over) return;
    if (isValid(current.m, current.x + dx, current.y)) {
      current.x += dx;
      render();
    }
  }

  function rotatePiece() {
    if (over) return;
    const r = rotateCW(current.m);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (isValid(r, current.x + kick, current.y)) {
        current.m = r;
        current.x += kick;
        render();
        return;
      }
    }
  }

  function drop() {
    if (over) return;
    if (isValid(current.m, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
    render();
  }

  function hardDrop() {
    if (over) return;
    while (isValid(current.m, current.x, current.y + 1)) current.y++;
    lockPiece();
    render();
  }

  function endGame() {
    over = true;
    clearInterval(timer);
    render();
  }

  function restart() {
    clearInterval(timer);
    board = emptyBoard();
    score = 0;
    lines = 0;
    over = false;
    updateStats();
    spawn();
    render();
    timer = setInterval(drop, SPEED);
  }

  function render() {
    const { bg, fg, line } = colors();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // grid
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= COLS; x++) {
      ctx.moveTo(x * CELL + 0.5, 0);
      ctx.lineTo(x * CELL + 0.5, ROWS * CELL);
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.moveTo(0, y * CELL + 0.5);
      ctx.lineTo(COLS * CELL, y * CELL + 0.5);
    }
    ctx.stroke();

    // locked cells
    ctx.fillStyle = fg;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c]) ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
      }
    }

    // current piece
    if (current) {
      const m = current.m;
      ctx.fillStyle = fg;
      for (let r = 0; r < m.length; r++) {
        for (let c = 0; c < m[r].length; c++) {
          if (m[r][c]) {
            const nx = current.x + c;
            const ny = current.y + r;
            if (ny >= 0) ctx.fillRect(nx * CELL + 1, ny * CELL + 1, CELL - 2, CELL - 2);
          }
        }
      }
    }

    // game over
    if (over) {
      ctx.fillStyle = bg;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(0, ROWS * CELL / 2 - 32, COLS * CELL, 64);
      ctx.globalAlpha = 1;
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.fillText("Game Over", COLS * CELL / 2, ROWS * CELL / 2 - 4);
      ctx.font = "12px system-ui, sans-serif";
      ctx.fillText("Press R / Restart", COLS * CELL / 2, ROWS * CELL / 2 + 14);
    }
  }

  // ---- input -------------------------------------------------------
  function isGameActive() {
    if (!panel) return false;
    const r = panel.getBoundingClientRect();
    return r.width > 0 && r.left >= -1 && r.left < window.innerWidth;
  }

  document.addEventListener("keydown", (e) => {
    if (!isGameActive()) return;
    switch (e.key) {
      // WASD controls (arrows are left for page navigation)
      case "a":
      case "A":
        e.preventDefault();
        move(-1);
        break;
      case "d":
      case "D":
        e.preventDefault();
        move(1);
        break;
      case "s":
      case "S":
        e.preventDefault();
        drop();
        break;
      case "w":
      case "W":
        e.preventDefault();
        rotatePiece();
        break;
      case " ":
      case "Spacebar":
        e.preventDefault();
        hardDrop();
        break;
      case "r":
      case "R":
        e.preventDefault();
        restart();
        break;
    }
  });

  document.querySelectorAll("[data-tetris]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.getAttribute("data-tetris");
      if (act === "left") move(-1);
      else if (act === "right") move(1);
      else if (act === "down") drop();
      else if (act === "rotate") rotatePiece();
      else if (act === "drop") hardDrop();
      else if (act === "restart") restart();
      render();
    });
  });

  if (restartBtn) restartBtn.addEventListener("click", restart);

  // re-draw when theme flips
  new MutationObserver(() => render()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  restart();
}
