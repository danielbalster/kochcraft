# Spec: Time Management

## Purpose

Time management shows how a recipe fits into the user's schedule by combining a compact flow graph with key timings.

## Goals

- Show a compact visual overview of concurrent and sequential phases.
- Show total active time, required advance lead time, buffer and when to start before serving.
- Make parallel work such as boiling potatoes while searing steak immediately understandable.

## Scope

In scope: time summary cards, compact phase flow graph, phase legend, lead-time hint and navigation between check-in and equipment.

Out of scope: calendar integration, scheduling reminders, and automatic timeline editing during cooking.

## Functional Requirements

### Time summary

- The screen shows the recipe's total active cooking time.
- The screen shows the recipe's lead time, describing advance work such as soaking overnight.
- The screen shows the recipe's buffer time.
- The screen shows the time to start before serving, calculated as lead time plus total active time.
- Durations use German time labels, including hours and minutes where needed.

### Lead-time hint

- When a recipe has advance lead time, the screen lists preparation tasks that require long advance work together with their duration.
- Without lead time, the summary indicates that no advance start is needed.

### Compact flow graph

- Phases from the recipe timeline are plotted on a horizontal time axis.
- Each phase bar starts at its offset and spans its duration.
- Overlapping phases are placed on separate lanes so concurrent work is visible at the same time.
- Concurrent phases carry a visual pattern and a parallel label in the legend.
- The legend lists each phase with its name, duration and parallel marker where applicable.
- A time axis with labeled ticks shows the overall scale.

### Navigation

- The screen links back to the recipe detail and ingredient check-in.
- The primary action continues to equipment selection.

## Success Criteria

- Steak mit Kartoffeln shows the potato phase running in parallel with preparation, pan heating, searing and resting.
- Total, lead, buffer and start-before-serving values match the recipe definition.
- Recipes with overnight soaking show the lead-time hint and a start-before-serving value that includes the lead time.
- The flow graph remains readable on narrow mobile screens and in both themes.
