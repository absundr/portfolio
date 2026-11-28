import "./style.css";
import { initTetris } from "./tetris.js";

// ---- Theme toggle (light default, dark optional) ------------------
{
  const root = document.documentElement;
  const toggle = document.getElementById("themeToggle");

  if (toggle) {
    const isDark = () => root.getAttribute("data-theme") === "dark";

    const syncToggle = () => {
      const dark = isDark();
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.setAttribute(
        "aria-label",
        dark ? "Switch to light theme" : "Switch to dark theme",
      );
    };

    toggle.addEventListener("click", () => {
      const next = isDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {
        /* storage unavailable — ignore */
      }
      syncToggle();
    });

    syncToggle();
  }
}

// Horizontal multi-page navigation.
// CSS handles scroll-snap; JS only drives the arrows + keyboard.

const track = document.getElementById("track");
const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");

if (track && prevBtn && nextBtn) {
  const panels = Array.from(track.querySelectorAll(".panel"));
  const pageWidth = () => track.clientWidth;
  const lastIndex = () => panels.length - 1;

  const currentIndex = () => Math.round(track.scrollLeft / pageWidth());

  const goTo = (index) => {
    const clamped = Math.max(0, Math.min(lastIndex(), index));
    track.scrollTo({ left: clamped * pageWidth(), behavior: "smooth" });
  };

  // Arrows always navigate pages; the game uses WASD.

  const syncControls = () => {
    const i = currentIndex();
    // Hide arrows when there's nothing to scroll to on that side
    prevBtn.hidden = i <= 0;
    nextBtn.hidden = i >= lastIndex();
  };

  prevBtn.addEventListener("click", () => goTo(currentIndex() - 1));
  nextBtn.addEventListener("click", () => goTo(currentIndex() + 1));

  // Keyboard navigation (left / right arrows) — works on every page.
  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(currentIndex() - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(currentIndex() + 1);
    }
  });

  // Keep arrow state in sync while scrolling / snapping
  let frame = null;
  track.addEventListener(
    "scroll",
    () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        syncControls();
      });
    },
    { passive: true },
  );

  // Re-snap to current page on resize
  window.addEventListener("resize", () => {
    track.scrollTo({ left: currentIndex() * pageWidth(), behavior: "auto" });
    syncControls();
  });

  syncControls();
}


// ---- Tetris (page 2) ---------------------------------------------
initTetris();
