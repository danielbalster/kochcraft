import { compilerOptionMatchesDiet, compilerPresetMatchesDiet } from '../lib/dietary';
import {
  applyCompilerPreset,
  isCompilerPresetActive,
  type CompilerSelection,
} from '../lib/foodCompiler';
import { formatMinutes } from '../lib/recipes';
import { useDietaryFilters } from '../lib/useDietaryFilters';
import type { CompilerSlot, Recipe } from '../lib/types';
import { CheckIcon } from './Icons';

interface CompilerPanelProps {
  recipe: Recipe;
  compiled: Recipe;
  selection: CompilerSelection;
  ready: boolean;
  missingSlots: CompilerSlot[];
  onSelectionChange: (next: CompilerSelection) => void;
}

function slotRuleLabel(slot: CompilerSlot): string {
  if (slot.selection === 'single') {
    return slot.required ? 'Pflicht · eine Auswahl' : 'Eine Auswahl';
  }
  const parts = ['Mehrfachauswahl'];
  if (slot.minSelections !== undefined && slot.minSelections > 0) parts.push(`mind. ${slot.minSelections}`);
  if (slot.maxSelections !== undefined) parts.push(`max. ${slot.maxSelections}`);
  return parts.join(' · ');
}

export function CompilerPanel({
  recipe,
  compiled,
  selection,
  ready,
  missingSlots,
  onSelectionChange,
}: CompilerPanelProps) {
  const config = recipe.compiler;
  const { activeFlags, hasActiveFilters } = useDietaryFilters();
  if (!config) return null;
  const guidance = config.guidance ?? [];
  const presets = config.presets ?? [];

  const setOption = (slot: CompilerSlot, optionId: string, checked: boolean) => {
    if (slot.selection === 'single') {
      onSelectionChange({ ...selection, [slot.id]: [optionId] });
      return;
    }
    const current = selection[slot.id] ?? [];
    const next = checked
      ? current.includes(optionId)
        ? current
        : [...current, optionId]
      : current.filter((id) => id !== optionId);
    onSelectionChange({ ...selection, [slot.id]: next });
  };

  return (
    <section className="section compiler-panel" aria-labelledby="compiler-heading">
      <div className="section-head">
        <div>
          <span className="eyebrow">Food Compiler</span>
          <h2 id="compiler-heading">Rezept zusammenstellen</h2>
        </div>
        <span className="section-count">
          {compiled.ingredients.length} Zutaten · {compiled.steps.length} Schritte ·{' '}
          {formatMinutes(compiled.totalMinutes)}
        </span>
      </div>

      {guidance.length > 0 ? (
        <section className="card compiler-guidance" aria-labelledby="compiler-guidance-heading">
          <h3 id="compiler-guidance-heading">So gelingt das Grundrezept</h3>
          <ul>
            {guidance.map((entry) => (
              <li key={entry.id}>
                <strong>{entry.title}</strong>
                <span>{entry.text}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {presets.length > 0 ? (
        <section className="compiler-presets" aria-labelledby="compiler-presets-heading">
          <h3 id="compiler-presets-heading">Typische Kombinationen</h3>
          <div className="compiler-preset-row">
            {presets.map((preset) => {
              const active = isCompilerPresetActive(recipe, preset, selection);
              const compatible = compilerPresetMatchesDiet(recipe, preset, activeFlags);
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`chip-button compiler-preset${active ? ' chip-button-active' : ''}${
                    compatible ? '' : ' compiler-preset-disabled'
                  }`}
                  aria-pressed={active}
                  disabled={!compatible}
                  title={compatible ? undefined : 'Enthält Optionen, die nicht zu den aktiven Ernährungsfiltern passen.'}
                  onClick={() => onSelectionChange(applyCompilerPreset(recipe, preset, selection))}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
          {presets
            .filter((preset) => preset.description && isCompilerPresetActive(recipe, preset, selection))
            .map((preset) => (
              <p className="fine-print" key={preset.id}>
                {preset.description}
              </p>
            ))}
        </section>
      ) : null}

      <div className="compiler-slots">
        {config.slots.map((slot) => {
          const selectedIds = selection[slot.id] ?? [];
          const selectedSet = new Set(selectedIds);
          const isMulti = slot.selection === 'multi';
          const atMax =
            isMulti && slot.maxSelections !== undefined && selectedIds.length >= slot.maxSelections;
          const headingId = `compiler-slot-${slot.id}`;
          return (
            <section className="card compiler-slot" key={slot.id} role="group" aria-labelledby={headingId}>
              <div className="compiler-slot-head">
                <h3 id={headingId}>{slot.name}</h3>
                <span className="pill pill-soft">{slotRuleLabel(slot)}</span>
              </div>
              {slot.description ? <p className="compiler-slot-description">{slot.description}</p> : null}
              <ul className="compiler-option-list">
                {slot.options.map((option) => {
                  const checked = selectedSet.has(option.id);
                  const dietCompatible = compilerOptionMatchesDiet(option, activeFlags);
                  const disabled = (isMulti && !checked && atMax) || !dietCompatible;
                  return (
                    <li key={option.id}>
                      <label
                        className={`compiler-option${checked ? ' compiler-option-checked' : ''}${
                          disabled ? ' compiler-option-disabled' : ''
                        }`}
                      >
                        <input
                          type={isMulti ? 'checkbox' : 'radio'}
                          className="checkbox-input"
                          name={`compiler-slot-${slot.id}`}
                          checked={checked}
                          disabled={disabled}
                          onChange={(event) => setOption(slot, option.id, event.target.checked)}
                        />
                        <span className="checkbox-box" aria-hidden="true">
                          <CheckIcon width={15} height={15} />
                        </span>
                        <span className="compiler-option-copy">
                          <span className="compiler-option-name">{option.name}</span>
                          {option.description ? (
                            <span className="compiler-option-description">{option.description}</span>
                          ) : null}
                          {option.tip ? <span className="compiler-option-tip">{option.tip}</span> : null}
                          {!dietCompatible ? (
                            <span className="compiler-option-tip">Nicht mit den aktiven Ernährungsfiltern vereinbar.</span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {isMulti && slot.maxSelections !== undefined && atMax ? (
                <p className="fine-print">Maximale Auswahl erreicht – entferne eine Option, um zu wechseln.</p>
              ) : null}
            </section>
          );
        })}
      </div>

      {hasActiveFilters ? (
        <p className="fine-print">
          Aktive Ernährungsfilter blenden unpassende Optionen und Kombinationen aus.
        </p>
      ) : null}

      {!ready ? (
        <div className="info-box compiler-warning" role="status">
          <strong>Noch unvollständig:</strong> Bitte wähle eine Option in{' '}
          {missingSlots.map((slot) => slot.name).join(', ')}, um den Ablauf zu starten.
        </div>
      ) : null}

      <section className="card compiler-summary" aria-label="Zusammengestelltes Rezept">
        <div className="compiler-summary-head">
          <h3>Dein Rezept</h3>
          <span className="pill pill-mandatory">bereit</span>
        </div>
        <div className="compiler-summary-grid">
          <div>
            <span className="stat-label">Zutaten</span>
            <strong>{compiled.ingredients.length}</strong>
          </div>
          <div>
            <span className="stat-label">Pflichtgeräte</span>
            <strong>{compiled.equipment.filter((item) => item.mandatory).length}</strong>
          </div>
          <div>
            <span className="stat-label">Schritte</span>
            <strong>{compiled.steps.length}</strong>
          </div>
          <div>
            <span className="stat-label">Dauer</span>
            <strong>{formatMinutes(compiled.totalMinutes)}</strong>
          </div>
        </div>
        <p className="fine-print">
          Änderungen an der Auswahl starten den Ablauf neu – deine gewählten Portionen bleiben erhalten.
        </p>
      </section>
    </section>
  );
}
