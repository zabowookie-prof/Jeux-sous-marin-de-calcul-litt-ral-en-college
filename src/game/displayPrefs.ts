export interface DisplayPrefs {
  calcFontSize: number;
  calcColor: string;
  resultFontSize: number;
  resultColor: string;
  xVarColor: string;
}

export interface ColorSwatch {
  label: string;
  hex: string;
}

export const DISPLAY_PREFS_STORAGE_KEY = 'recif_litteral_display_prefs_v1';

export const CALC_SIZE_RANGE = { min: 16, max: 36, step: 2 } as const;
export const RESULT_SIZE_RANGE = { min: 14, max: 28, step: 2 } as const;

export const DEFAULT_DISPLAY_PREFS: DisplayPrefs = {
  calcFontSize: 24,
  calcColor: '#FFFBEB',
  resultFontSize: 18,
  resultColor: '#FFFBEB',
  xVarColor: '#FDE047',
};

export const CALC_COLOR_SWATCHES: readonly ColorSwatch[] = [
  { label: 'Crème', hex: '#FFFBEB' },
  { label: 'Blanc pur', hex: '#FFFFFF' },
  { label: 'Cyan clair', hex: '#BAE6FD' },
  { label: 'Vert menthe', hex: '#6EE7B7' },
  { label: 'Or doux', hex: '#FDE68A' },
  { label: 'Corail clair', hex: '#FDA4AF' },
];

export const RESULT_COLOR_SWATCHES: readonly ColorSwatch[] = [
  { label: 'Crème', hex: '#FFFBEB' },
  { label: 'Blanc pur', hex: '#FFFFFF' },
  { label: 'Vert menthe', hex: '#6EE7B7' },
  { label: 'Cyan clair', hex: '#7DD3FC' },
  { label: 'Pêche', hex: '#FDBA74' },
  { label: 'Lavande', hex: '#E9D5FF' },
];

export const X_VAR_COLOR_SWATCHES: readonly ColorSwatch[] = [
  { label: 'Jaune or', hex: '#FDE047' },
  { label: 'Corail vif', hex: '#FB7185' },
  { label: 'Émeraude', hex: '#34D399' },
  { label: 'Turquoise', hex: '#22D3EE' },
  { label: 'Rose néon', hex: '#F472B6' },
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function clampEvenInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.max(min, Math.min(max, Math.round(n)));
  return clamped;
}

function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

export function sanitizeDisplayPrefs(raw: Partial<DisplayPrefs> | null | undefined): DisplayPrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_DISPLAY_PREFS };
  }
  return {
    calcFontSize: clampEvenInt(
      raw.calcFontSize,
      CALC_SIZE_RANGE.min,
      CALC_SIZE_RANGE.max,
      DEFAULT_DISPLAY_PREFS.calcFontSize
    ),
    calcColor: sanitizeHex(raw.calcColor, DEFAULT_DISPLAY_PREFS.calcColor),
    resultFontSize: clampEvenInt(
      raw.resultFontSize,
      RESULT_SIZE_RANGE.min,
      RESULT_SIZE_RANGE.max,
      DEFAULT_DISPLAY_PREFS.resultFontSize
    ),
    resultColor: sanitizeHex(raw.resultColor, DEFAULT_DISPLAY_PREFS.resultColor),
    xVarColor: sanitizeHex(raw.xVarColor, DEFAULT_DISPLAY_PREFS.xVarColor),
  };
}

/**
 * Computes the bold cursive font size for the algebraic variable `x`
 * so it stays noticeably larger and unmistakably distinct from digits and `×`.
 */
export function computeCursiveXFontSize(basePx: number): number {
  return Math.max(22, Math.round(basePx * 1.85));
}

export interface PlaquePlacement {
  x: number;
  y: number;
  centerX: number;
  placedAbove: boolean;
}

/**
 * Places the calculation plaque cleanly underneath the submarine while clamping it
 * inside the visible playfield and above the bottom quick-sonar bar.
 */
export function clampSubmarinePlaquePosition(params: {
  subX: number;
  subY: number;
  plaqueW: number;
  plaqueH: number;
  canvasW: number;
  canvasH: number;
  bottomSafeMargin?: number;
  topSafeMargin?: number;
  sideMargin?: number;
}): PlaquePlacement {
  const {
    subX,
    subY,
    plaqueW,
    plaqueH,
    canvasW,
    canvasH,
    bottomSafeMargin = 92,
    topSafeMargin = 78,
    sideMargin = 14,
  } = params;

  const minCenterX = Math.min(canvasW / 2, plaqueW / 2 + sideMargin);
  const maxCenterX = Math.max(canvasW / 2, canvasW - plaqueW / 2 - sideMargin);
  const centerX = Math.max(minCenterX, Math.min(maxCenterX, subX));
  const x = Math.round(centerX - plaqueW / 2);

  const preferredTop = subY + 32;
  const maxTop = canvasH - bottomSafeMargin - plaqueH;

  if (preferredTop <= maxTop) {
    return {
      x,
      y: Math.round(Math.max(topSafeMargin, preferredTop)),
      centerX,
      placedAbove: false,
    };
  }

  // Clamp near bottom safe zone if there's still room below submarine nose, otherwise flip cleanly above
  const clampedBelow = Math.max(topSafeMargin, maxTop);
  if (clampedBelow >= subY + 14) {
    return {
      x,
      y: Math.round(clampedBelow),
      centerX,
      placedAbove: false,
    };
  }

  const aboveTop = Math.max(topSafeMargin, subY - 48 - plaqueH);
  return {
    x,
    y: Math.round(aboveTop),
    centerX,
    placedAbove: true,
  };
}

export function loadDisplayPrefs(): DisplayPrefs {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_DISPLAY_PREFS };
    }
    const raw = window.localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DISPLAY_PREFS };
    return sanitizeDisplayPrefs(JSON.parse(raw) as Partial<DisplayPrefs>);
  } catch {
    return { ...DEFAULT_DISPLAY_PREFS };
  }
}

export function saveDisplayPrefs(prefs: DisplayPrefs): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      DISPLAY_PREFS_STORAGE_KEY,
      JSON.stringify(sanitizeDisplayPrefs(prefs))
    );
  } catch {
    // ignore storage restrictions
  }
}

export function applyDisplayPrefsToDocument(prefs: DisplayPrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--size-calc', `${prefs.calcFontSize}px`);
  root.style.setProperty('--color-calc', prefs.calcColor);
  root.style.setProperty('--size-result', `${prefs.resultFontSize}px`);
  root.style.setProperty('--color-result', prefs.resultColor);
  root.style.setProperty('--color-var-x', prefs.xVarColor);
}
