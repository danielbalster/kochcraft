import type { ColoringTemplate } from '../lib/coloringTemplates';

export function ColoringArt({ template, className }: { template: ColoringTemplate; className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      className={className ?? 'coloring-svg'}
      role="img"
      aria-label={`Malvorlage ${template.name}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0" y="0" width="400" height="400" fill="#ffffff" />
      <g
        fill="none"
        stroke="#000000"
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: template.art }}
      />
    </svg>
  );
}
