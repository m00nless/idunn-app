<div align="center">

# 🌿 idunn

**Your home, your balance.**

Organize · Make the most of what you have · Share

![React](https://img.shields.io/badge/React-19-0E2A20?logo=react&logoColor=8BD3A8)
![TypeScript](https://img.shields.io/badge/TypeScript-7-0E2A20?logo=typescript&logoColor=8BD3A8)
![Vite](https://img.shields.io/badge/Vite-Frontend-0E2A20?logo=vite&logoColor=8BD3A8)
![Status](https://img.shields.io/badge/Status-In%20development-F6C453?labelColor=0E2A20&color=F6C453)

</div>

## About Idunn

Idunn is a web application for managing shared households, pantries, inventories, and shopping lists. Its goal is to simplify household organization, reduce unnecessary purchases, and help people living together keep track of what they have at home and what needs replenishing.

This repository, `idunn-app`, contains the **frontend** of Idunn. The NestJS REST API and PostgreSQL 18 database are part of the project's architecture, but they do not run as part of this frontend.

> **Current status:** UI development. Navigation, themes, and the first reusable components are in place. Business feature screens are not yet connected to the API; demonstration data is fictional.

## Planned Features

| Module | Scope |
| --- | --- |
| Dashboard | Household overview, pending purchases, and products that need replenishing. |
| Pantry | Current and minimum stock levels, units, storage locations, and stock movement history. |
| Shopping List | Shared list, catalog or free-text items, quantities, and purchase tracking. |
| Catalog | Browsing and managing products and categories. |
| Households | Creation, temporary invitations, members, and `owner`, `admin`, and `member` roles. |
| Account | Registration, sign-in, sign-out, and password recovery. |
| Automation | Low-stock detection and shopping suggestions. |

These features describe the planned scope, not functionality that is already available. Purchasing rules, permissions, and inventory updates will be validated against the API before their final implementation.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| React 19 | User interface and components. |
| TypeScript 7 | Static typing. |
| Vite | Development and builds. |
| React Router | Declarative navigation and nested routes. |
| Lucide React | Icons. |
| Native CSS | Responsive design, design tokens, and themes. |
| React Context | Global appearance management. |
| Oxlint | Static code analysis. |
| React Compiler | Compilation tool included in the initial dependencies. |

Refer to `package.json` and the repository's dependency lockfile for exact versions and scripts.

## Getting Started

### Prerequisites

- Git.
- A Node.js version compatible with the tools declared in `package.json`.
- npm.

### Installation

From the cloned repository's parent directory:

```bash
cd idunn-app
npm install
npm run dev
```

Open the URL displayed by Vite in the terminal (typically `http://localhost:5173`). If you are already inside `idunn-app`, skip the `cd` command.

If the repository contains an up-to-date `package-lock.json`, you can use `npm ci` for a reproducible installation.

### Development Commands

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies. |
| `npm run dev` | Start the development server. |
| `npm run build` | Create the production build. |
| `npm run lint` | Run static code analysis. |

Use `npm run` to check the scripts available in your local version of the repository.

Currently, there is no need to start the API or configure database credentials to test the interface. Secrets and personal data must not be included in the frontend.

## Frontend Architecture

Feature-based organization with shared components and a clear separation between presentation, navigation, and global state.

```text
src/
├── app/
│   ├── layouts/
│   │   ├── HomeLayout/
│   │   ├── Sidebar/
│   │   └── BottomNavigation/
│   ├── navigation/
│   │   └── homeNavigation.ts
│   ├── providers/
│   │   └── ThemeProvider/
│   └── router/
│       └── AppRouter.tsx
├── features/
│   ├── dashboard/
│   │   └── pages/
│   ├── inventory/
│   │   └── pages/
│   └── shopping/
│       └── pages/
├── shared/
│   └── components/
│       ├── Button/
│       ├── Card/
│       └── ThemeToggle/
├── styles/
│   ├── tokens.css
│   ├── themes/
│   │   ├── dark.css
│   │   └── light.css
│   ├── reset.css
│   ├── base.css
│   └── index.css
├── App.tsx
└── main.tsx
```

This reference tree is based on the components developed during the working sessions and is not intended to list every file in the repository.

- `app`: configuration, routes, providers, and application layouts.
- `features`: pages, components, and logic for each feature.
- `shared`: reusable building blocks independent of business logic.
- `styles`: design system, functional colors, and global styles.

### Current Routes

| Route | Screen |
| --- | --- |
| `/` | Temporary redirect to `/homes/demo`. |
| `/homes/:homeId` | Household dashboard. |
| `/homes/:homeId/inventory` | Pantry. |
| `/homes/:homeId/shopping` | Shopping list. |
| `*` | Page not found. |

`demo` is a fictional identifier used for development. The routes do not yet provide authentication or authorization. `HomeLayout` uses `Outlet`, and both navigation menus share `homeNavigation.ts`.

## Visual Identity · Forest Premium

Idunn combines a natural, minimalist aesthetic with deep greens, warm surfaces, and consistent iconography. The design maintains the same identity across all devices.

### Official Color Palette

| Color | HEX | Purpose |
| --- | --- | --- |
| Forest | `#0E2A20` | Navigation and visual identity. |
| Idunn | `#2F9E6A` | Brand and accents. |
| Leaf | `#8BD3A8` | Selection and actions in dark mode. |
| Apple | `#F26B4F` | Errors and critical alerts. |
| Gold | `#F6C453` | Warnings and low stock. |
| Cream | `#F8F7F1` | Text on dark backgrounds and light surfaces. |

### Themes

| Element | Forest Dark (default) | Natural Light |
| --- | --- | --- |
| Navigation | `#0E2A20` | `#0E2A20` |
| Background | `#142D23` | `#EFECE1` |
| Cards | `#203E31` | `#E3E7D8` |
| Featured surfaces | `#DCE2CB` | `#DCE2CB` |
| Primary text | `#F8F7F1` | `#0E2A20` |
| Primary action | `#8BD3A8` | `#23774E` |

`ThemeProvider` manages the active theme, applies `data-theme` to the document, and persists the preference in `localStorage` using the `idunn-theme` key. `ThemeToggle` allows users to switch between appearances from the header. Navigation retains the Forest color in both themes.

### Responsive Design

| Width | Navigation |
| --- | --- |
| Below 640 px | Mobile bottom navigation. |
| 640–1023 px | Tablet-optimized bottom navigation. |
| 1024 px and above | Desktop sidebar. |

Design guidelines: mobile-first approach, system typography, a 4 px spacing scale, 8 px corner radii for controls, 14 px for cards, and 20 px for dialogs. Controls are at least 44 px where appropriate, with visible focus indicators, reduced-motion support, and a WCAG AA contrast target. A full accessibility audit is pending.

## Development Status

### Visual Foundation and Navigation

- [x] Global styles and `Button` component.
- [x] React Router and initial routes.
- [x] `HomeLayout`, `Sidebar`, and `BottomNavigation`.
- [x] Forest Premium identity and component adaptation.
- [x] CSS themes, `ThemeProvider`, and `ThemeToggle`.
- [x] `Card` component and demonstration screen.

### Dashboard and Upcoming Modules

- [ ] F4.1.2 — `PageHeader` (next task).
- [ ] F4.1.3 — `Badge`.
- [ ] F4.1.4 — `StatCard`.
- [ ] F4.1.5 — `ShoppingOverview`.
- [ ] F4.1.6 — `LowStockList`.
- [ ] F4.1.7 — Final dashboard composition.
- [ ] F4.1.8 — Dashboard verification.
- [ ] F4.2 — Shopping list.
- [ ] F4.3 — Pantry.
- [ ] F4.4 — Catalog.
- [ ] Household management and authentication.
- [ ] API integration, testing, and deployment.

Status recorded on December 10, 2026, based on development progress tracking; it does not constitute an independent audit of the repository.

## Future API Integration

The backend will be the source of truth for persistent data and permissions. The HTTP client will be centralized, data will be separated by `homeId`, and information from a previously selected household must not remain visible after switching context. Operations must handle loading states, errors, and duplicate submissions; the interface will not confirm mutations until their outcome is known.

Specific endpoints and environment variables are not yet defined in this README because the integration contract must be verified against the actual backend. Quantities must follow the exact representation agreed with the API, without silent rounding.

## Development and Quality Guidelines

- Keep components small, reusable, and accessible.
- Use CSS tokens instead of duplicating colors and dimensions.
- Test each screen in both themes and across device sizes.
- Keep demonstration data separate from real data.
- Prepare loading, empty, error, insufficient-permission, and success states.
- Check the production build and static code analysis before integrating changes.
- Avoid introducing major dependencies without evaluating their advantages and disadvantages.
- Never rely on UI controls as a substitute for server-side authorization.

Automated testing and the deployment strategy will be defined as the project progresses.

## Project Documentation

Idunn's technical documentation covers the project definition, database, design system, architecture, API, frontend, UX, security, business rules, testing, infrastructure, and roadmap. It serves as a development reference, distinguishing proposed specifications from the actual state of the code. Forest Premium is the approved evolution of the visual identity during frontend development.

---

<div align="center">

**idunn** · Your home, in balance.

</div>
