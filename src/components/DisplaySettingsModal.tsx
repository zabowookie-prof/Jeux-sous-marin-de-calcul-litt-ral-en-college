import { RotateCcw, Type, X } from 'lucide-react';
import {
  CALC_COLOR_SWATCHES,
  CALC_SIZE_RANGE,
  DEFAULT_DISPLAY_PREFS,
  RESULT_COLOR_SWATCHES,
  RESULT_SIZE_RANGE,
  X_VAR_COLOR_SWATCHES,
  type DisplayPrefs,
} from '../game/displayPrefs';
import { MathExpr } from './MathExpr';

interface DisplaySettingsModalProps {
  prefs: DisplayPrefs;
  onChange: (patch: Partial<DisplayPrefs>) => void;
  onReset: () => void;
  onClose: () => void;
}

const CALC_SIZE_PRESETS = [
  { label: 'Compact', value: 20 },
  { label: 'Normal', value: 24 },
  { label: 'Grand', value: 30 },
  { label: 'Très grand', value: 36 },
];

const RESULT_SIZE_PRESETS = [
  { label: 'Compact', value: 16 },
  { label: 'Normal', value: 18 },
  { label: 'Grand', value: 22 },
  { label: 'Très grand', value: 26 },
];

export function DisplaySettingsModal({
  prefs,
  onChange,
  onReset,
  onClose,
}: DisplaySettingsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#021524]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="display-settings-title"
      data-testid="display-settings-modal"
    >
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-[#041E32] border border-[#38BDF8]/50 shadow-[0_24px_60px_rgba(0,0,0,0.68)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#38BDF8]/20 bg-[#052740]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0B3B59] border border-[#38BDF8]/50 flex items-center justify-center text-[#38BDF8]">
              <Type className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="display-settings-title"
                className="font-display font-bold text-lg sm:text-xl text-[#FFFBEB] leading-tight"
              >
                Affichage des calculs et résultats
              </h2>
              <p className="text-xs text-[#BAE6FD]">
                Ajuste la taille et la couleur des expressions sous le sous-marin et sur les poissons.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fermer les réglages d'affichage"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#08324E] hover:bg-[#0D4A73] text-[#BAE6FD] hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Live Preview Banner */}
          <div
            data-testid="display-preview"
            className="rounded-xl bg-[#052B44] border border-[#38BDF8]/35 p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
          >
            <div className="flex flex-col items-center sm:items-start">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FDE68A]">
                Aperçu · Calcul sous le sous-marin
              </span>
              <div className="mt-1.5 px-4 py-2 rounded-xl bg-[#041C2E] border-2 border-[#F59E0B]/80 font-math font-bold math-calc-text leading-tight">
                <MathExpr text="3 × x + 5 × x" />
              </div>
            </div>

            <div className="flex flex-col items-center sm:items-end">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7DD3FC]">
                Aperçu · Résultat (poisson &amp; barre)
              </span>
              <div className="mt-1.5 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#041C2E] border border-[#38BDF8]/65">
                <span className="w-6 h-6 rounded-md bg-[#F59E0B] text-[#041C2E] font-display font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="font-math font-bold math-result-text leading-tight">
                  <MathExpr text="8x" />
                </span>
              </div>
            </div>
          </div>

          {/* Section 1: Calculations (sous-marin) */}
          <section className="rounded-xl bg-[#06263C] border border-[#38BDF8]/25 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm sm:text-base text-[#FFFBEB]">
                Calculs à résoudre (sous le sous-marin)
              </h3>
              <span
                data-testid="calc-size-value"
                className="font-math text-xs font-bold text-[#FDE68A] bg-[#041C2E] px-2.5 py-1 rounded-md border border-[#F59E0B]/40"
              >
                {prefs.calcFontSize} px
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {CALC_SIZE_PRESETS.map((preset) => {
                  const active = prefs.calcFontSize === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      data-testid={`calc-size-preset-${preset.value}`}
                      onClick={() => onChange({ calcFontSize: preset.value })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#F59E0B] text-[#041C2E]'
                          : 'bg-[#041C2E] text-[#BAE6FD] hover:bg-[#0B3C59] hover:text-white border border-[#38BDF8]/30'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center gap-3 text-xs text-[#BAE6FD]">
                <span className="shrink-0">Taille précise</span>
                <input
                  type="range"
                  aria-label="Taille de la police des calculs"
                  data-testid="calc-size-slider"
                  min={CALC_SIZE_RANGE.min}
                  max={CALC_SIZE_RANGE.max}
                  step={CALC_SIZE_RANGE.step}
                  value={prefs.calcFontSize}
                  onChange={(e) => onChange({ calcFontSize: Number(e.target.value) })}
                  className="flex-1 accent-[#F59E0B] cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#BAE6FD] mr-1">Couleur :</span>
              {CALC_COLOR_SWATCHES.map((swatch) => {
                const active = prefs.calcColor.toUpperCase() === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    data-testid={`calc-color-${swatch.hex.slice(1)}`}
                    aria-label={`Couleur des calculs : ${swatch.label}`}
                    aria-pressed={active}
                    title={swatch.label}
                    onClick={() => onChange({ calcColor: swatch.hex })}
                    className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0D4A73] border-[#F59E0B] text-white'
                        : 'bg-[#041C2E] border-[#38BDF8]/30 text-[#BAE6FD] hover:border-[#38BDF8]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-[#041C2E] shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span>{swatch.label}</span>
                  </button>
                );
              })}
              <label
                className="h-8 px-2.5 rounded-lg bg-[#041C2E] border border-[#38BDF8]/35 text-xs text-[#BAE6FD] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#38BDF8]"
                title="Choisir une couleur personnalisée pour les calculs"
              >
                <input
                  type="color"
                  aria-label="Couleur personnalisée des calculs"
                  value={prefs.calcColor}
                  onChange={(e) => onChange({ calcColor: e.target.value.toUpperCase() })}
                  className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <span>Autre</span>
              </label>
            </div>
          </section>

          {/* Section 2: Results (poissons & barre sonar) */}
          <section className="rounded-xl bg-[#06263C] border border-[#38BDF8]/25 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm sm:text-base text-[#FFFBEB]">
                Résultats proposés (poissons et barre sonar)
              </h3>
              <span
                data-testid="result-size-value"
                className="font-math text-xs font-bold text-[#7DD3FC] bg-[#041C2E] px-2.5 py-1 rounded-md border border-[#38BDF8]/40"
              >
                {prefs.resultFontSize} px
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {RESULT_SIZE_PRESETS.map((preset) => {
                  const active = prefs.resultFontSize === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      data-testid={`result-size-preset-${preset.value}`}
                      onClick={() => onChange({ resultFontSize: preset.value })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#38BDF8] text-[#041C2E]'
                          : 'bg-[#041C2E] text-[#BAE6FD] hover:bg-[#0B3C59] hover:text-white border border-[#38BDF8]/30'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center gap-3 text-xs text-[#BAE6FD]">
                <span className="shrink-0">Taille précise</span>
                <input
                  type="range"
                  aria-label="Taille de la police des résultats"
                  data-testid="result-size-slider"
                  min={RESULT_SIZE_RANGE.min}
                  max={RESULT_SIZE_RANGE.max}
                  step={RESULT_SIZE_RANGE.step}
                  value={prefs.resultFontSize}
                  onChange={(e) => onChange({ resultFontSize: Number(e.target.value) })}
                  className="flex-1 accent-[#38BDF8] cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#BAE6FD] mr-1">Couleur :</span>
              {RESULT_COLOR_SWATCHES.map((swatch) => {
                const active = prefs.resultColor.toUpperCase() === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    data-testid={`result-color-${swatch.hex.slice(1)}`}
                    aria-label={`Couleur des résultats : ${swatch.label}`}
                    aria-pressed={active}
                    title={swatch.label}
                    onClick={() => onChange({ resultColor: swatch.hex })}
                    className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0D4A73] border-[#38BDF8] text-white'
                        : 'bg-[#041C2E] border-[#38BDF8]/30 text-[#BAE6FD] hover:border-[#38BDF8]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-[#041C2E] shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span>{swatch.label}</span>
                  </button>
                );
              })}
              <label
                className="h-8 px-2.5 rounded-lg bg-[#041C2E] border border-[#38BDF8]/35 text-xs text-[#BAE6FD] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#38BDF8]"
                title="Choisir une couleur personnalisée pour les résultats"
              >
                <input
                  type="color"
                  aria-label="Couleur personnalisée des résultats"
                  value={prefs.resultColor}
                  onChange={(e) => onChange({ resultColor: e.target.value.toUpperCase() })}
                  className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <span>Autre</span>
              </label>
            </div>
          </section>

          {/* Section 3: Distinct cursive x color */}
          <section className="rounded-xl bg-[#06263C] border border-[#38BDF8]/25 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm text-[#FFFBEB]">
                Couleur de la lettre <span className="font-cursive-x">x</span> cursive
              </h3>
              <span className="text-[11px] text-[#7DD3FC]">Toujours agrandie pour la distinguer de ×</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {X_VAR_COLOR_SWATCHES.map((swatch) => {
                const active = prefs.xVarColor.toUpperCase() === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    data-testid={`xvar-color-${swatch.hex.slice(1)}`}
                    aria-label={`Couleur du x cursif : ${swatch.label}`}
                    aria-pressed={active}
                    onClick={() => onChange({ xVarColor: swatch.hex })}
                    className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0D4A73] border-[#FDE047] text-white'
                        : 'bg-[#041C2E] border-[#38BDF8]/30 text-[#BAE6FD] hover:border-[#38BDF8]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-[#041C2E] shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span>{swatch.label}</span>
                  </button>
                );
              })}
              <label
                className="h-8 px-2.5 rounded-lg bg-[#041C2E] border border-[#38BDF8]/35 text-xs text-[#BAE6FD] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#38BDF8]"
                title="Couleur personnalisée pour le x cursif"
              >
                <input
                  type="color"
                  aria-label="Couleur personnalisée du x cursif"
                  value={prefs.xVarColor}
                  onChange={(e) => onChange({ xVarColor: e.target.value.toUpperCase() })}
                  className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <span>Autre</span>
              </label>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-t border-[#38BDF8]/20 bg-[#052740]">
          <button
            type="button"
            data-testid="reset-display-prefs-btn"
            disabled={
              prefs.calcFontSize === DEFAULT_DISPLAY_PREFS.calcFontSize &&
              prefs.calcColor === DEFAULT_DISPLAY_PREFS.calcColor &&
              prefs.resultFontSize === DEFAULT_DISPLAY_PREFS.resultFontSize &&
              prefs.resultColor === DEFAULT_DISPLAY_PREFS.resultColor &&
              prefs.xVarColor === DEFAULT_DISPLAY_PREFS.xVarColor
            }
            onClick={onReset}
            className="px-3.5 py-2.5 rounded-xl bg-[#062840] hover:bg-[#0A3A5B] disabled:opacity-45 disabled:cursor-not-allowed text-[#BAE6FD] font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Réinitialiser
          </button>

          <button
            type="button"
            data-testid="close-display-prefs-btn"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#041C2E] font-display font-bold text-sm sm:text-base cursor-pointer transition-colors"
          >
            Appliquer et reprendre
          </button>
        </div>
      </div>
    </div>
  );
}
