import { makeId } from '../lib/recipeEditor';
import type {
  AllergenItem,
  CompilerConfig,
  CompilerOption,
  CompilerPreset,
  CompilerSlot,
  EquipmentItem,
  Recipe,
  StoredIngredient,
  StoredProcessingItem,
} from '../lib/types';
import {
  EquipmentPicker,
  IdCheckboxPicker,
  IngredientListEditor,
  PhaseListEditor,
  PreparationListEditor,
  StepListEditor,
} from './RecipeEditorForms';

export function CompilerEditor({
  recipe,
  catalog,
  ingredientCatalog = [],
  allergens = [],
  units = [],
  processing = [],
  recipes = [],
  onChange,
}: {
  recipe: Recipe;
  catalog: EquipmentItem[];
  ingredientCatalog?: StoredIngredient[];
  allergens?: AllergenItem[];
  units?: string[];
  processing?: StoredProcessingItem[];
  recipes?: Recipe[];
  onChange: (next: Recipe) => void;
}) {
  if (!recipe.compiler) {
    return (
      <div className="editor-subsection">
        <p className="fine-print">
          Aktiviere den Food Compiler, um Slots, Optionen, Presets und Hinweise für ein konfigurierbares Rezept zu
          pflegen.
        </p>
        <button
          type="button"
          className="button button-small button-primary"
          onClick={() =>
            onChange({ ...recipe, compiler: { slots: [], presets: [], guidance: [] } })
          }
        >
          Food Compiler aktivieren
        </button>
      </div>
    );
  }

  const config = recipe.compiler;
  const updateConfig = (next: CompilerConfig) => onChange({ ...recipe, compiler: next });
  const slotOptions = config.slots.map((slot) => ({ id: slot.id, label: slot.name || slot.id }));

  const updateGuidance = (index: number, patch: Partial<NonNullable<CompilerConfig['guidance']>[number]>) => {
    const guidance = (config.guidance ?? []).map((entry, itemIndex) =>
      itemIndex === index ? { ...entry, ...patch } : entry,
    );
    updateConfig({ ...config, guidance });
  };
  const addGuidance = () => {
    const guidance = [
      ...(config.guidance ?? []),
      { id: makeId('hinweis'), title: '', text: '' },
    ];
    updateConfig({ ...config, guidance });
  };
  const removeGuidance = (index: number) => {
    const guidance = (config.guidance ?? []).filter((_, itemIndex) => itemIndex !== index);
    updateConfig({ ...config, guidance: guidance.length ? guidance : undefined });
  };

  const updatePreset = (index: number, patch: Partial<CompilerPreset>) => {
    const presets = (config.presets ?? []).map((preset, itemIndex) =>
      itemIndex === index ? { ...preset, ...patch } : preset,
    );
    updateConfig({ ...config, presets });
  };
  const addPreset = () => {
    const selection: Record<string, string[]> = {};
    for (const slot of config.slots) selection[slot.id] = [];
    const presets = [
      ...(config.presets ?? []),
      { id: makeId('preset'), name: '', description: '', selection },
    ];
    updateConfig({ ...config, presets });
  };
  const removePreset = (index: number) => {
    const presets = (config.presets ?? []).filter((_, itemIndex) => itemIndex !== index);
    updateConfig({ ...config, presets: presets.length ? presets : undefined });
  };

  const updateSlot = (slotIndex: number, patch: Partial<CompilerSlot>) => {
    const slots = config.slots.map((slot, itemIndex) =>
      itemIndex === slotIndex ? { ...slot, ...patch } : slot,
    );
    updateConfig({ ...config, slots });
  };
  const addSlot = () => {
    const slots: CompilerSlot[] = [
      ...config.slots,
      { id: makeId('slot'), name: '', selection: 'multi', required: false, defaultOptionIds: [], options: [] },
    ];
    updateConfig({ ...config, slots });
  };
  const removeSlot = (slotIndex: number) => {
    const slots = config.slots.filter((_, itemIndex) => itemIndex !== slotIndex);
    updateConfig({ ...config, slots });
  };
  const updateOption = (slotIndex: number, optionIndex: number, patch: Partial<CompilerOption>) => {
    const slots = config.slots.map((slot, index) => {
      if (index !== slotIndex) return slot;
      return {
        ...slot,
        options: slot.options.map((option, oIndex) => (oIndex === optionIndex ? { ...option, ...patch } : option)),
      };
    });
    updateConfig({ ...config, slots });
  };
  const addOption = (slotIndex: number) => {
    const slots = config.slots.map((slot, index) => {
      if (index !== slotIndex) return slot;
      return { ...slot, options: [...slot.options, { id: makeId('option'), name: '' }] };
    });
    updateConfig({ ...config, slots });
  };
  const removeOption = (slotIndex: number, optionIndex: number) => {
    const slots = config.slots.map((slot, index) => {
      if (index !== slotIndex) return slot;
      return { ...slot, options: slot.options.filter((_, oIndex) => oIndex !== optionIndex) };
    });
    updateConfig({ ...config, slots });
  };

  const baseIngredientOptions = recipe.ingredients.map((ingredient) => ({
    id: ingredient.id,
    label: ingredient.name || ingredient.id,
  }));
  const baseStepOptions = recipe.steps.map((step) => ({ id: step.id, title: step.title || step.id }));

  return (
    <div className="editor-compiler">
      <div className="editor-subhead">
        <p className="fine-print">
          Der Food Compiler besteht aus Slots mit Optionen, typischen Presets und Hinweisen für das Grundrezept.
        </p>
        <button
          type="button"
          className="button button-small button-ghost"
          onClick={() => {
            const { compiler: _compiler, ...rest } = recipe;
            onChange(rest);
          }}
        >
          Food Compiler deaktivieren
        </button>
      </div>

      <div className="editor-subsection">
        <div className="editor-subhead">
          <h4>Slots &amp; Optionen ({config.slots.length})</h4>
          <button type="button" className="button button-small button-ghost" onClick={addSlot}>
            Slot hinzufügen
          </button>
        </div>
        {config.slots.length === 0 ? <p className="fine-print">Noch keine Slots.</p> : null}
        <div className="editor-list">
          {config.slots.map((slot, slotIndex) => {
            const optionOptions = slot.options.map((option) => ({
              id: option.id,
              label: option.name || option.id,
            }));
            return (
              <div className="editor-row-card editor-slot-card" key={slotIndex}>
                <div className="editor-row-head">
                  <strong>Slot {slotIndex + 1}</strong>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => removeSlot(slotIndex)}
                  >
                    Slot entfernen
                  </button>
                </div>
                <div className="form-grid form-grid-compact">
                  <label className="field">
                    <span>Name</span>
                    <input className="input" value={slot.name} onChange={(e) => updateSlot(slotIndex, { name: e.target.value })} />
                  </label>
                  <label className="field">
                    <span>Auswahl</span>
                    <select
                      className="select"
                      value={slot.selection}
                      onChange={(e) =>
                        updateSlot(slotIndex, { selection: e.target.value as CompilerSlot['selection'] })
                      }
                    >
                      <option value="single">Einzelauswahl</option>
                      <option value="multi">Mehrfachauswahl</option>
                    </select>
                  </label>
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={Boolean(slot.required)}
                      onChange={(e) => updateSlot(slotIndex, { required: e.target.checked })}
                    />
                    <span>Pflicht</span>
                  </label>
                  <label className="field">
                    <span>Min. Auswahl</span>
                    <input
                      className="input"
                      type="number"
                      value={slot.minSelections ?? ''}
                      onChange={(e) =>
                        updateSlot(slotIndex, { minSelections: e.target.value === '' ? undefined : Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Max. Auswahl</span>
                    <input
                      className="input"
                      type="number"
                      value={slot.maxSelections ?? ''}
                      onChange={(e) =>
                        updateSlot(slotIndex, { maxSelections: e.target.value === '' ? undefined : Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="field field-wide">
                    <span>Beschreibung</span>
                    <input
                      className="input"
                      value={slot.description ?? ''}
                      onChange={(e) => updateSlot(slotIndex, { description: e.target.value || undefined })}
                    />
                  </label>
                  <div className="field field-wide">
                    <span>Standardoptionen</span>
                    {slot.selection === 'single' ? (
                      <select
                        className="select"
                        value={slot.defaultOptionIds?.[0] ?? ''}
                        onChange={(e) => updateSlot(slotIndex, { defaultOptionIds: e.target.value ? [e.target.value] : [] })}
                      >
                        <option value="">keine Standardoption</option>
                        {slot.options.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.name || option.id}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <IdCheckboxPicker
                        options={optionOptions}
                        value={slot.defaultOptionIds ?? []}
                        onChange={(defaultOptionIds) => updateSlot(slotIndex, { defaultOptionIds })}
                        emptyLabel="Zuerst Optionen anlegen."
                      />
                    )}
                  </div>
                </div>

                <div className="editor-subhead">
                  <h4>Optionen ({slot.options.length})</h4>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => addOption(slotIndex)}
                  >
                    Option hinzufügen
                  </button>
                </div>
                <div className="editor-list">
                  {slot.options.map((option, optionIndex) => {
                    const optionIngredients = option.ingredients ?? [];
                    const optionPhases = option.phases ?? [];
                    const optionSteps = option.steps ?? [];
                    const ingredientOptions = [
                      ...baseIngredientOptions,
                      ...optionIngredients.map((ingredient) => ({
                        id: ingredient.id,
                        label: ingredient.name || ingredient.id,
                      })),
                    ];
                    const combinedPhases = [...recipe.phases, ...optionPhases];
                    const anchorOptions = [
                      ...baseStepOptions,
                      ...optionSteps.map((step) => ({ id: step.id, title: step.title || step.id })),
                    ];
                    const preparationOptions = Array.from(
                      new Map(
                        [...recipe.preparation, ...(option.preparation ?? [])].map((task, taskIndex) => [
                          task.id,
                          {
                            id: task.id,
                            label: task.title.trim() || task.id || `Vorbereitung ${taskIndex + 1}`,
                          },
                        ]),
                      ).values(),
                    );
                    const combinedStepOptions = Array.from(
                      new Map(
                        [...recipe.steps, ...optionSteps].map((step, stepIndex) => [
                          step.id,
                          {
                            id: step.id,
                            label: `Schritt ${stepIndex + 1}: ${step.title || step.id}`,
                          },
                        ]),
                      ).values(),
                    );
                    const omitIngredientOptions = Array.from(
                      new Map(ingredientOptions.map((entry) => [entry.id, entry])).values(),
                    );
                    const stepIngredientOptions = [
                      ...recipe.ingredients.map((ingredient) => ({
                        id: ingredient.id,
                        name: ingredient.name || ingredient.id,
                      })),
                      ...optionIngredients.map((ingredient) => ({
                        id: ingredient.id,
                        name: ingredient.name || ingredient.id,
                      })),
                    ];
                    const omitStepOptions = Array.from(
                      new Map(
                        anchorOptions.map((entry) => [entry.id, { id: entry.id, label: entry.title }]),
                      ).values(),
                    );
                    return (
                      <div className="editor-row-card editor-option-card" key={optionIndex}>
                        <div className="editor-row-head">
                          <strong>Option {optionIndex + 1}</strong>
                          <button
                            type="button"
                            className="button button-small button-ghost"
                            onClick={() => removeOption(slotIndex, optionIndex)}
                          >
                            Option entfernen
                          </button>
                        </div>
                        <div className="form-grid form-grid-compact">
                          <label className="field">
                            <span>Name</span>
                            <input
                              className="input"
                              value={option.name}
                              onChange={(e) => updateOption(slotIndex, optionIndex, { name: e.target.value })}
                            />
                          </label>
                          <label className="field field-wide">
                            <span>Beschreibung</span>
                            <input
                              className="input"
                              value={option.description ?? ''}
                              onChange={(e) =>
                                updateOption(slotIndex, optionIndex, { description: e.target.value || undefined })
                              }
                            />
                          </label>
                          <label className="field field-wide">
                            <span>Tipp</span>
                            <input
                              className="input"
                              value={option.tip ?? ''}
                              onChange={(e) => updateOption(slotIndex, optionIndex, { tip: e.target.value || undefined })}
                            />
                          </label>
                        </div>

                        <details className="editor-details">
                          <summary>Zutaten ({optionIngredients.length})</summary>
                          <IngredientListEditor
                            ingredients={optionIngredients}
                            onChange={(ingredients) =>
                              updateOption(slotIndex, optionIndex, { ingredients: ingredients.length ? ingredients : undefined })
                            }
                            ingredientCatalog={ingredientCatalog}
                            allergens={allergens}
                            units={units}
                            recipes={recipes}
                            currentRecipeId={recipe.id}
                            steps={anchorOptions}
                          />
                        </details>

                        <details className="editor-details">
                          <summary>Geräte ({option.equipment?.length ?? 0})</summary>
                          <EquipmentPicker
                            value={option.equipment ?? []}
                            catalog={catalog}
                            steps={anchorOptions}
                            onChange={(equipment) =>
                              updateOption(slotIndex, optionIndex, { equipment: equipment.length ? equipment : undefined })
                            }
                          />
                        </details>

                        <details className="editor-details">
                          <summary>Vorbereitung ({option.preparation?.length ?? 0})</summary>
                          <PreparationListEditor
                            tasks={option.preparation ?? []}
                            onChange={(preparation) =>
                              updateOption(slotIndex, optionIndex, {
                                preparation: preparation.length ? preparation : undefined,
                              })
                            }
                            ingredientOptions={omitIngredientOptions}
                            catalog={catalog}
                            processings={processing}
                            steps={anchorOptions}
                            preparationOptions={preparationOptions}
                          />
                        </details>

                        <details className="editor-details">
                          <summary>Phasen ({optionPhases.length})</summary>
                          <PhaseListEditor
                            phases={optionPhases}
                            onChange={(phases) =>
                              updateOption(slotIndex, optionIndex, { phases: phases.length ? phases : undefined })
                            }
                          />
                        </details>

                        <details className="editor-details">
                          <summary>Schritte ({optionSteps.length})</summary>
                          <StepListEditor
                            steps={optionSteps}
                            onChange={(steps) =>
                              updateOption(slotIndex, optionIndex, { steps: steps.length ? steps : undefined })
                            }
                            phases={combinedPhases}
                            ingredients={stepIngredientOptions}
                            catalog={catalog}
                            processing={processing}
                            anchors={anchorOptions}
                            preparationOptions={preparationOptions}
                            stepOptions={combinedStepOptions}
                          />
                        </details>

                        <details className="editor-details">
                          <summary>Entfernen &amp; Omit</summary>
                          <div className="form-grid form-grid-compact">
                            <div className="field field-wide">
                              <span>Zutaten entfernen</span>
                              <IdCheckboxPicker
                                options={omitIngredientOptions}
                                value={option.omitIngredientIds ?? []}
                                onChange={(omitIngredientIds) =>
                                  updateOption(slotIndex, optionIndex, {
                                    omitIngredientIds: omitIngredientIds.length ? omitIngredientIds : undefined,
                                  })
                                }
                              />
                            </div>
                            <div className="field field-wide">
                              <span>Schritte entfernen</span>
                              <IdCheckboxPicker
                                options={omitStepOptions}
                                value={option.omitStepIds ?? []}
                                onChange={(omitStepIds) =>
                                  updateOption(slotIndex, optionIndex, {
                                    omitStepIds: omitStepIds.length ? omitStepIds : undefined,
                                  })
                                }
                              />
                            </div>
                          </div>
                        </details>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="editor-subsection">
        <div className="editor-subhead">
          <h4>Presets ({(config.presets ?? []).length})</h4>
          <button type="button" className="button button-small button-ghost" onClick={addPreset}>
            Preset hinzufügen
          </button>
        </div>
        {(config.presets ?? []).length === 0 ? <p className="fine-print">Noch keine Presets.</p> : null}
        <div className="editor-list">
          {(config.presets ?? []).map((preset, index) => (
            <div className="editor-row-card" key={index}>
              <div className="editor-row-head">
                <strong>Preset {index + 1}</strong>
                <button type="button" className="button button-small button-ghost" onClick={() => removePreset(index)}>
                  Preset entfernen
                </button>
              </div>
              <div className="form-grid form-grid-compact">
                <label className="field">
                  <span>Name</span>
                  <input className="input" value={preset.name} onChange={(e) => updatePreset(index, { name: e.target.value })} />
                </label>
                <label className="field field-wide">
                  <span>Beschreibung</span>
                  <input
                    className="input"
                    value={preset.description ?? ''}
                    onChange={(e) => updatePreset(index, { description: e.target.value || undefined })}
                  />
                </label>
              </div>
              <div className="preset-selection">
                {config.slots.map((slot) => {
                  const selected = preset.selection[slot.id] ?? [];
                  return (
                    <div className="field" key={slot.id}>
                      <span>{slot.name || slot.id}</span>
                      {slot.selection === 'single' ? (
                        <select
                          className="select"
                          value={selected[0] ?? ''}
                          onChange={(e) =>
                            updatePreset(index, {
                              selection: { ...preset.selection, [slot.id]: e.target.value ? [e.target.value] : [] },
                            })
                          }
                        >
                          <option value="">keine Auswahl</option>
                          {slot.options.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.name || option.id}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <IdCheckboxPicker
                          options={slot.options.map((option) => ({ id: option.id, label: option.name || option.id }))}
                          value={selected}
                          onChange={(optionIds) =>
                            updatePreset(index, { selection: { ...preset.selection, [slot.id]: optionIds } })
                          }
                          emptyLabel="Zuerst Optionen anlegen."
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="editor-subsection">
        <div className="editor-subhead">
          <h4>Hinweise ({(config.guidance ?? []).length})</h4>
          <button type="button" className="button button-small button-ghost" onClick={addGuidance}>
            Hinweis hinzufügen
          </button>
        </div>
        {(config.guidance ?? []).length === 0 ? <p className="fine-print">Noch keine Hinweise.</p> : null}
        <div className="editor-list">
          {(config.guidance ?? []).map((entry, index) => (
            <div className="editor-row-card" key={index}>
              <div className="form-grid form-grid-compact">
                <label className="field">
                  <span>Titel</span>
                  <input className="input" value={entry.title} onChange={(e) => updateGuidance(index, { title: e.target.value })} />
                </label>
                <label className="field">
                  <span>Slot (optional)</span>
                  <select
                    className="select"
                    value={entry.slotId ?? ''}
                    onChange={(e) => updateGuidance(index, { slotId: e.target.value || undefined })}
                  >
                    <option value="">kein Slot</option>
                    {slotOptions.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field field-wide">
                  <span>Text</span>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={entry.text}
                    onChange={(e) => updateGuidance(index, { text: e.target.value })}
                  />
                </label>
                <button type="button" className="button button-small button-ghost editor-remove" onClick={() => removeGuidance(index)}>
                  Hinweis entfernen
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
