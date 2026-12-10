# Mono Collection

A handmade-goods storefront built with React, TypeScript, Vite, and Tailwind CSS.

## Getting started

```bash
npm install
npm run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint |

## Project structure

```text
src/
├── app/                 # App-level state and page composition
├── components/
│   ├── home/            # Hero, collection strip, maker note, newsletter
│   ├── layout/          # Announcement bar, site header, footer
│   └── products/        # Product section and product cards
├── data/                # Product and collection content
├── styles/              # Tailwind entry point and global styles
├── types/               # Shared TypeScript types
└── main.tsx             # React application entry point
```

Product content lives in `src/data/products.ts`; the collection slider's images
and descriptions live in `src/data/collections.ts`. Shared product and category
types are defined in `src/types/product.ts`.
