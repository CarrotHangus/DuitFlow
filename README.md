# DuitFlow

**DuitFlow** is a personal finance and monthly budget tracker built with React, TypeScript, Tailwind CSS, Recharts, and Firebase. It helps you track income per month, stay on top of recurring bills and installment plans, monitor everyday spending against suggested category limits, and plan savings goals alongside external funds such as ASB, Tabung Haji, and EPF/KWSP.

---

## Features

- **Google Sign-In & Cloud Sync**: Authenticate with Google to sync your budget, bills, installments, expenses, goals, and external funds in real time with Cloud Firestore. Signing in always lands on the current real-time month's Dashboard.
- **Per-Month Income (Zero Default)**: No setup wizard required—every month starts at zero income until you set it. Edits apply only to the selected month, leaving all other months untouched.
- **Interactive Dashboard & Charts**:
  - Radial income breakdown chart with leader-line callouts on desktop/landscape screens.
  - Monthly overview charts and 12-month savings projection powered by Recharts.
  - Quick strategy switcher (Balanced, Saver, Flexible, or Custom split).
- **Commitments & Installment Plans**:
  - Track recurring monthly commitments or single-month bills scoped to a specific `YYYY-MM`.
  - Per-month paid checkboxes so ticking a bill in one month does not affect other months.
  - Dedicated **Installment Plans** section for BNPL (e.g., SPayLater), credit card installments (EPP), devices, furniture, vehicles, and personal loans—automatically factored into each month's budget summary.
- **Spending Tracker**:
  - Log daily expenses across categories (Food & Dining, Groceries, Fuel & Transit, Lifestyle & Fun, Shopping, Health & Care, Misc & Buffer).
  - **Suggested Limits by Category** showing recommended monthly spend versus actual spend.
- **Savings Plan & External Funds**:
  - Create, prioritize, contribute to, and auto-split monthly allocations across multiple saving goals.
  - Track external funds (ASB, Tabung Haji, EPF/KWSP, Fixed Deposit, Unit Trust/ETF, Bank Savings, and custom funds) with balances and estimated annual return rates.
- **Multi-Currency & Personalization**:
  - Supports `MYR`, `USD`, `SGD`, `GBP`, and `EUR`.
  - Light/Dark mode and 6 Material-inspired color palettes (*Pixel Blue*, *Sage Mint*, *Iris Violet*, *Coral Rose*, *Ocean Teal*, *Honey Gold*) accessible from the profile dropdown menu and Account Settings.
- **Backup, Sample Data & Full Reset**:
  - Export your full budget state as a JSON backup.
  - Load sample data to explore the interface.
  - One-click **Reset Data** (with inline confirmation) permanently erases both local storage and Firestore cloud records.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Charts & Icons**: Recharts, Lucide React
- **Auth & Persistence**: Firebase Authentication (Google Sign-In) & Cloud Firestore
- **Testing**: Node's built-in test runner (`node:test`) via `tsx`

---

## Getting Started

### Prerequisites

- Node.js 18+ (or Bun)
- A Firebase project with **Google Authentication** and **Cloud Firestore** enabled

### Installation

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables by copying `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

   Update `.env` with your local/hosting values as needed:
   - `APP_URL`: Public URL where the app is hosted
   - `GEMINI_API_KEY`: Optional runtime key used in hosted environments

3. Configure Firebase:
   - Ensure `firebase-applet-config.json` points to your Firebase Web app configuration and Firestore database.
   - Deploy `firestore.rules` to your Firebase project so user data is strictly scoped to each authenticated owner.

4. Start the development server (runs on port `3000`):

   ```bash
   npm run dev
   ```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server on `http://localhost:3000` |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Removes build artifacts (`dist/` and `server.js`) |

### Unit Tests

Run the pure logic unit tests with `tsx`:

```bash
npx tsx --test src/utils/budget.test.ts src/utils/pieCallouts.test.ts
```

---

## Project Structure

```text
├── public/                     # Static public assets
├── src/
│   ├── components/             # Views, charts, modals, and layout components
│   │   ├── AccountSettingsView.tsx
│   │   ├── AppShell.tsx
│   │   ├── BrandMark.tsx
│   │   ├── ChartsPanel.tsx
│   │   ├── CommitmentsView.tsx
│   │   ├── DashboardView.tsx
│   │   ├── EditMonthIncomeModal.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── ExternalFundsSection.tsx
│   │   ├── IncomeBreakdownRadial.tsx
│   │   ├── InstallmentsSection.tsx
│   │   ├── PlanView.tsx
│   │   ├── SavingsGoalsSection.tsx
│   │   ├── SignInPage.tsx
│   │   ├── SpendingView.tsx
│   │   ├── ThemeToggle.tsx
│   │   └── UserMenu.tsx
│   ├── data/                   # Empty and sample state builders
│   ├── lib/                    # Firebase client, localStorage helper, theme provider
│   ├── types/                  # Shared TypeScript interfaces and category metadata
│   ├── utils/                  # Budget calculations, pie callout geometry, unit tests
│   ├── App.tsx                 # Auth gate, state orchestration, and cloud sync handlers
│   ├── index.css               # Global styles and theme CSS tokens
│   └── main.tsx                # Application entry point
├── firestore.rules             # Owner-scoped Firestore security rules
├── firebase-blueprint.json     # Firestore data schema blueprint
├── security_spec.md            # Security design notes
├── .env.example                # Environment variable template
└── package.json
```

---

## Security & Privacy

- All financial records are stored under `users/{uid}` in Cloud Firestore and protected by owner-only rules in `firestore.rules`.
- The app requires sign-in before accessing the tracker; signing out clears cached local state.
- Full data reset deletes both cached browser data and all user subcollections in Firestore.

---

##License

This project is licensed under the MIT License - see the LICENSE file for details.
