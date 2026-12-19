# Spec: Preparation Mode

## Purpose

Preparation mode collects non-time-critical tasks that the user can complete in a relaxed way before the live cooking mode starts.

## Goals

- Give the user a clear checklist for washing, cutting, soaking, marinating and other advance work.
- Let the user complete these tasks at their own pace and keep progress.
- Show helpful context such as duration hints, involved ingredients and equipment.

## Scope

In scope: preparation task list per recipe, check-off progress, task details, persistence and navigation.

Out of scope: live timers, step sequencing and audio alerts (covered by Cooking Mode).

## Functional Requirements

### Preparation tasks

- A recipe defines preparation tasks with title, optional description, optional duration hint, optional ingredient references and optional equipment references.
- Tasks cover work such as peeling potatoes, soaking chickpeas overnight, cutting vegetables or preparing a spice mix.
- Tasks are ordered as listed in the recipe.

### Checklist

- Each task appears as a card with a checkbox, German title, description, duration hint when provided, an informational `Prüfungen` checklist when tests are defined, ingredient tags and equipment tags.
- Checking a task marks the card as done and updates the progress summary.
- The summary shows completed tasks out of the total and the selected portion count.
- A progress bar reflects completed tasks.

### Persistence

- Task completion persists per recipe in IndexedDB.
- Returning to the screen restores completed tasks.

### Navigation and handover to cooking

- The screen links back to equipment selection.
- The primary action continues to cooking mode.
- Continuing to cooking mode primes audio and requests notification permission on the user gesture.

## Success Criteria

- Kichererbsen-Curry shows the overnight soaking task with its long duration hint.
- Steak mit Kartoffeln shows peeling, steak preparation and spice setup tasks with linked ingredients and equipment.
- Checking tasks updates the progress summary and persists after reload.
- Ingredient and equipment tags resolve to German names.
- The primary action opens cooking mode ready for alerts.
