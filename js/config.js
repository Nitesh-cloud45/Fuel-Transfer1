/**
 * Central configuration for the Fuel Transfer game.
 * Logical resolution stays fixed at 1280x720 and scales cleanly for HiDPI displays.
 */
export const CONFIG = Object.freeze({
  // Logical canvas resolution (scaled cleanly with DPR & viewport)
  WIDTH: 1280,
  HEIGHT: 720,

  // Timing
  MAX_DELTA_TIME: 0.05, // Clamp dt to 50ms to prevent simulation jumps

  // Visual theme
  COLORS: Object.freeze({
    background: '#111a24',
    gridLine: 'rgba(148, 163, 184, 0.07)',
    border: '#253447',
    accent: '#f59e0b',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    textPrimary: '#f1f5f9',
    textMuted: '#94a3b8',
    statusOk: '#22c55e',
  }),

  // Grid background spacing in logical pixels
  GRID_SIZE: 40,
});
