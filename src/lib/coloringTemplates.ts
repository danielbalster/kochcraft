export type ColoringTemplateId =
  | 'pizza'
  | 'burger'
  | 'spaghetti'
  | 'suppe'
  | 'salat'
  | 'auflauf'
  | 'pfannkuchen'
  | 'eis'
  | 'kuchen'
  | 'donut'
  | 'brot'
  | 'sushi';

export interface ColoringTemplate {
  id: ColoringTemplateId;
  name: string;
  description: string;
  art: string;
}

export const coloringTemplates: ColoringTemplate[] = [
  {
    id: 'pizza',
    name: 'Pizza',
    description: 'Ganze Pizza mit Käse, Salami und Basilikum.',
    art: `
      <circle cx="200" cy="200" r="152" fill="#fff"/>
      <circle cx="200" cy="200" r="116" fill="#fff"/>
      <circle cx="148" cy="152" r="22" fill="#fff"/>
      <circle cx="148" cy="152" r="8"/>
      <circle cx="256" cy="148" r="22" fill="#fff"/>
      <circle cx="256" cy="148" r="8"/>
      <circle cx="204" cy="240" r="22" fill="#fff"/>
      <circle cx="204" cy="240" r="8"/>
      <circle cx="122" cy="238" r="20" fill="#fff"/>
      <circle cx="122" cy="238" r="7"/>
      <circle cx="278" cy="238" r="20" fill="#fff"/>
      <circle cx="278" cy="238" r="7"/>
      <path d="M166 194c10-18 36-18 46 0-10 18-36 18-46 0z" fill="#fff"/>
      <path d="M166 194h46"/>
      <path d="M212 176c8-18 32-20 42-4-6 18-30 22-42 4z" fill="#fff"/>
      <path d="M218 174l30-6"/>
    `,
  },
  {
    id: 'burger',
    name: 'Burger',
    description: 'Saftiger Burger mit Sesambrötchen, Käse und Salat.',
    art: `
      <path d="M66 164C66 82 334 82 334 164Z" fill="#fff"/>
      <path d="M138 118l9 7M190 104l9 4M244 114l9 8M172 140l10 2M222 142l10 5"/>
      <path d="M58 190c16 24 36-4 54 14 18 18 38-16 56 0 18 16 38-16 56 0 18 16 38-16 56 0 18 18 34-8 48-14l-4 24c-40 24-220 24-260 0z" fill="#fff"/>
      <path d="M68 212H332V226H306L296 248L286 226H244L236 240L228 226H150L140 246L130 226H92L84 238L76 226H68Z" fill="#fff"/>
      <rect x="72" y="250" width="256" height="42" rx="21" fill="#fff"/>
      <path d="M74 296H326V308C326 326 312 336 294 336H106C88 336 74 326 74 308Z" fill="#fff"/>
    `,
  },
  {
    id: 'spaghetti',
    name: 'Spaghetti',
    description: 'Schüssel Spaghetti mit Tomatensauce und Hackbällchen.',
    art: `
      <path d="M54 214c0 84 64 136 146 136s146-52 146-136z" fill="#fff"/>
      <ellipse cx="200" cy="214" rx="146" ry="40" fill="#fff"/>
      <path d="M118 192c26-26 52 10 78-10s50 16 76-8"/>
      <path d="M104 210c20-18 42 10 64-6s42 14 64-4 42 12 64-4"/>
      <path d="M110 230c20 14 42-10 64 4s42-10 64 4 42-10 62 2"/>
      <circle cx="148" cy="174" r="28" fill="#fff"/>
      <circle cx="256" cy="176" r="28" fill="#fff"/>
      <path d="M190 160c12-16 34-18 44-4-10 16-30 18-44 4z" fill="#fff"/>
      <path d="M196 158l28-8"/>
    `,
  },
  {
    id: 'suppe',
    name: 'Suppe',
    description: 'Dampfende Schüssel Suppe mit Gemüse und Löffel.',
    art: `
      <ellipse cx="344" cy="130" rx="26" ry="18" fill="#fff" transform="rotate(-42 344 130)"/>
      <path d="M318 160L280 200" stroke-width="13"/>
      <path d="M146 142c-14-18 14-28 0-46M200 132c-14-18 14-28 0-46M254 142c-14-18 14-28 0-46"/>
      <ellipse cx="200" cy="330" rx="150" ry="26" fill="#fff"/>
      <path d="M70 200h260c0 86-56 124-130 124S70 286 70 200z" fill="#fff"/>
      <ellipse cx="200" cy="200" rx="130" ry="40" fill="#fff"/>
      <ellipse cx="200" cy="200" rx="106" ry="28" fill="#fff"/>
      <circle cx="160" cy="198" r="14" fill="#fff"/>
      <circle cx="160" cy="198" r="5"/>
      <circle cx="230" cy="208" r="12" fill="#fff"/>
      <circle cx="230" cy="208" r="4"/>
      <rect x="180" y="182" width="20" height="18" rx="4" fill="#fff" transform="rotate(-12 190 191)"/>
      <rect x="240" y="186" width="18" height="16" rx="4" fill="#fff" transform="rotate(14 249 194)"/>
      <path d="M124 208c8-12 24-12 30 0-8 10-22 10-30 0z" fill="#fff"/>
    `,
  },
  {
    id: 'salat',
    name: 'Salat',
    description: 'Bunte Salatschüssel mit Blättern, Tomate und Gurke.',
    art: `
      <path d="M64 244h272c0 78-54 116-136 116S64 322 64 244z" fill="#fff"/>
      <ellipse cx="200" cy="244" rx="136" ry="38" fill="#fff"/>
      <path d="M112 240c-24-52 4-102 56-112 16 46-4 94-56 112z" fill="#fff"/>
      <path d="M120 224c10-28 22-50 38-76"/>
      <path d="M288 240c24-52-4-102-56-112-16 46 4 94 56 112z" fill="#fff"/>
      <path d="M280 224c-10-28-22-50-38-76"/>
      <path d="M200 234c-38-38-24-92 12-118 32 34 32 88-12 118z" fill="#fff"/>
      <path d="M202 218c0-28 2-52 10-78"/>
      <path d="M128 274a44 44 0 0 1 76 0z" fill="#fff"/>
      <path d="M148 260a28 28 0 0 1 36 0"/>
      <circle cx="264" cy="288" r="28" fill="#fff"/>
      <circle cx="264" cy="288" r="17"/>
      <circle cx="258" cy="282" r="3"/>
      <circle cx="270" cy="282" r="3"/>
      <circle cx="258" cy="294" r="3"/>
      <circle cx="270" cy="294" r="3"/>
    `,
  },
  {
    id: 'auflauf',
    name: 'Auflauf',
    description: 'Ofenform mit goldbrauner Kruste und Gemüse.',
    art: `
      <path d="M58 210H36a18 18 0 0 0 0 36H58" fill="#fff"/>
      <path d="M342 210h22a18 18 0 0 1 0 36h-22" fill="#fff"/>
      <path d="M140 132c-12-16 12-26 0-42M200 122c-12-16 12-26 0-42M260 132c-12-16 12-26 0-42"/>
      <rect x="58" y="168" width="284" height="160" rx="28" fill="#fff"/>
      <rect x="78" y="188" width="244" height="120" rx="18" fill="#fff"/>
      <path d="M100 230c14-18 28 18 42 0s28 18 42 0 28 18 42 0 28 18 42 0 28 18 42 0"/>
      <circle cx="132" cy="274" r="24" fill="#fff"/>
      <circle cx="132" cy="274" r="9"/>
      <circle cx="202" cy="280" r="27" fill="#fff"/>
      <circle cx="202" cy="280" r="10"/>
      <circle cx="270" cy="274" r="24" fill="#fff"/>
      <circle cx="270" cy="274" r="9"/>
    `,
  },
  {
    id: 'pfannkuchen',
    name: 'Pfannkuchen',
    description: 'Stapel Pfannkuchen mit Butter und Sirup.',
    art: `
      <ellipse cx="200" cy="326" rx="164" ry="38" fill="#fff"/>
      <path d="M74 278v16c0 22 252 22 252 0v-16z" fill="#fff"/>
      <ellipse cx="200" cy="278" rx="126" ry="24" fill="#fff"/>
      <path d="M80 250v16c0 21 240 21 240 0v-16z" fill="#fff"/>
      <ellipse cx="200" cy="250" rx="120" ry="23" fill="#fff"/>
      <path d="M86 222v16c0 20 228 20 228 0v-16z" fill="#fff"/>
      <ellipse cx="200" cy="222" rx="114" ry="22" fill="#fff"/>
      <rect x="178" y="184" width="44" height="34" rx="6" fill="#fff" transform="rotate(-10 200 201)"/>
      <path d="M128 228c-2 10 2 14 0 20M272 228c2 10-2 14 0 20"/>
    `,
  },
  {
    id: 'eis',
    name: 'Eis',
    description: 'Eiswaffel mit drei Kugeln und einer Kirsche.',
    art: `
      <path d="M146 224h108l-54 142z" fill="#fff"/>
      <path d="M160 252L214 306M184 236L226 290M208 236L236 268M240 252L186 306M216 236L174 290M192 236L164 270"/>
      <circle cx="158" cy="188" r="54" fill="#fff"/>
      <circle cx="242" cy="188" r="54" fill="#fff"/>
      <circle cx="200" cy="140" r="55" fill="#fff"/>
      <path d="M200 88c4-16 14-24 28-26"/>
      <circle cx="200" cy="72" r="16" fill="#fff"/>
    `,
  },
  {
    id: 'kuchen',
    name: 'Kuchen',
    description: 'Runder Kuchen mit Glasur und Kirschen auf einer Torte.',
    art: `
      <ellipse cx="200" cy="358" rx="96" ry="16" fill="#fff"/>
      <path d="M180 306h40v42h-40z" fill="#fff"/>
      <ellipse cx="200" cy="306" rx="150" ry="30" fill="#fff"/>
      <path d="M108 190v96c0 18 184 18 184 0v-96z" fill="#fff"/>
      <ellipse cx="200" cy="190" rx="92" ry="28" fill="#fff"/>
      <path d="M110 200c14 22 30 0 44 16 14 14 30-6 44 10 14 14 30-8 44 8 14 14 30-6 44-8 8-2 14-8 18-14"/>
      <path d="M128 226v20M176 232v26M224 234v22M272 228v20"/>
      <circle cx="158" cy="186" r="13" fill="#fff"/>
      <circle cx="200" cy="172" r="13" fill="#fff"/>
      <circle cx="242" cy="186" r="13" fill="#fff"/>
      <circle cx="200" cy="202" r="13" fill="#fff"/>
      <path d="M158 168c2-8 6-12 12-14M200 154c2-8 6-12 12-14M242 168c2-8 6-12 12-14"/>
    `,
  },
  {
    id: 'donut',
    name: 'Donut',
    description: 'Donut mit Zuckerglasur und bunten Streuseln.',
    art: `
      <circle cx="200" cy="200" r="138" fill="#fff"/>
      <path d="M75 190C78 120 132 72 200 72s122 48 125 118c0 15-20 25-27 10-6-12-20 0-24 15-4 15-24 20-30 3-4-13-18-8-24 4-8 16-30 16-36 0-6-14-20-14-26-2-8 16-30 12-32-5-4-17-18-27-28-15-10 12-22 5-23-10z" fill="#fff"/>
      <circle cx="200" cy="200" r="46" fill="#fff"/>
      <path d="M132 152l10-8M164 118l12-4M202 106l12 2M240 122l10 4M276 152l6 10M296 188l2 10M118 196l-2 10M152 230l10 6M250 238l10-6"/>
    `,
  },
  {
    id: 'brot',
    name: 'Brot',
    description: 'Rustikaler Laib Brot mit eingeschnittener Kruste.',
    art: `
      <path d="M62 264c0-88 70-140 138-140s138 52 138 140c0 54-44 78-138 78S62 318 62 264z" fill="#fff"/>
      <path d="M106 250c22-42 60-68 112-78-16 36-52 64-112 78z" fill="#fff"/>
      <path d="M140 296c24-40 64-64 120-72-20 36-58 60-120 72z" fill="#fff"/>
      <path d="M214 292c22-32 50-50 88-56-18 30-44 48-88 56z" fill="#fff"/>
      <path d="M190 158c14-14 34-24 58-28-10 18-28 26-58 28z" fill="#fff"/>
    `,
  },
  {
    id: 'sushi',
    name: 'Sushi',
    description: 'Maki-Rollen und ein Nigiri mit Lachs.',
    art: `
      <circle cx="294" cy="176" r="62" fill="#fff"/>
      <circle cx="294" cy="176" r="40" fill="#fff"/>
      <circle cx="294" cy="176" r="18" fill="#fff"/>
      <path d="M286 176c4-8 12-8 16 0-4 8-12 8-16 0z" fill="#fff"/>
      <circle cx="140" cy="214" r="88" fill="#fff"/>
      <circle cx="140" cy="214" r="58" fill="#fff"/>
      <circle cx="140" cy="214" r="26" fill="#fff"/>
      <path d="M130 214c6-10 14-10 20 0-6 10-14 10-20 0z" fill="#fff"/>
      <ellipse cx="264" cy="320" rx="82" ry="38" fill="#fff"/>
      <path d="M182 312c0-34 36-58 82-58s82 24 82 58c-24 14-140 14-164 0z" fill="#fff"/>
      <path d="M214 274l36 44M254 270l36 48M294 276l26 36"/>
    `,
  },
];

export function findColoringTemplate(id: ColoringTemplateId): ColoringTemplate {
  return coloringTemplates.find((template) => template.id === id) ?? coloringTemplates[0];
}
