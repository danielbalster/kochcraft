# Decisions: Coloring Templates

## D-001: Inline SVG line art
Status: Accepted

Consequences: Templates are crisp at print resolution, work offline without image assets, and can remain purely black outlines on white.

## D-002: Single selected template per print job
Status: Accepted

Decision: The page selects exactly one dish template and `An Drucker senden` prints that template alone.

Consequences: Simple child-friendly flow and predictable A4 output; printing multiple sheets means selecting and printing each template.

## D-003: Print isolation through the existing print-area pattern
Status: Accepted

Decision: Reuse the global `@media print` `.print-area` approach so only the preview sheet is visible when printing, with an added print-specific sheet layout.

Consequences: Consistent with the install poster printing; header, chooser and buttons stay hidden automatically.
