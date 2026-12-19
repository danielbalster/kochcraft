# Third-Party Notices

Deep Cuisine uses the following direct third-party dependencies. Versions and copyright notices match the packages installed through `package.json` and `package-lock.json`. The full license texts live in `LICENSES/`.

## Runtime dependencies

| Package | Version | License | Copyright / Author | Purpose |
| --- | --- | --- | --- | --- |
| [idb](https://github.com/jakearchibald/idb) | 8.0.4 | ISC | Copyright (c) 2016, Jake Archibald | IndexedDB wrapper |
| [react](https://react.dev/) | 19.3.1 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates | User interface library |
| [react-dom](https://react.dev/) | 19.3.1 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates | DOM renderer for React |
| [react-router-dom](https://github.com/remix-run/react-router) | 7.18.8 | MIT | Copyright (c) React Training LLC 2015-2019; Copyright (c) Remix Software Inc. 2020-2021; Copyright (c) Shopify Inc. 2022-2023 | Hash routing |

## Build and development tools

| Package | Version | License | Copyright / Author | Purpose |
| --- | --- | --- | --- | --- |
| [@types/react](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react) | 19.3.4 | MIT | Copyright (c) Microsoft Corporation | TypeScript types for React |
| [@types/react-dom](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react-dom) | 19.3.0 | MIT | Copyright (c) Microsoft Corporation | TypeScript types for React DOM |
| [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react) | 6.3.1 | MIT | Copyright (c) 2019-present, Yuxi (Evan) You and Vite contributors | Vite plugin for React |
| [typescript](https://www.typescriptlang.org/) | 5.9.3 | Apache-2.0 | Microsoft Corp. | TypeScript compiler and type checker |
| [vite](https://vite.dev/) | 8.4.4 | MIT | Copyright (c) 2019-present, VoidZero Inc. and Vite contributors | Build tool and development server |
| [vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) | 2.0.0 | MIT | Copyright (c) 2020-present, Anthony Fu | PWA manifest and service worker generation |

## Bundled service worker runtime

`vite-plugin-pwa` bundles parts of Workbox into the built service worker and app bundle (`workbox-core`, `workbox-precaching`, `workbox-routing`, `workbox-strategies` and `workbox-window`, version 7.4.1, MIT, Copyright 2018 Google LLC). They are transitive dependencies of `vite-plugin-pwa`; the MIT license text is in `LICENSES/MIT.txt`.

## Project licenses

- Source code: MIT, Copyright (c) 2026 Daniel Balster, see `LICENSE`.
- Recipe content, texts and media: Creative Commons Attribution 4.0 International (CC BY 4.0), © Daniel Balster, see `LICENSES/CC-BY-4.0.txt`, unless otherwise noted.
- The app as well as the recipe content and media were created, entered and revised with AI assistance.

## Maintenance

Update this file whenever the direct dependencies in `package.json` change, and add license texts for any new license identifiers to `LICENSES/`.
