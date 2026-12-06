# Monthly Budget Planner

A sleek, dark-themed monthly budgeting web application built with Next.js, Tailwind CSS, Drizzle ORM, and PostgreSQL.

## Features

- **Monthly Budgeting**: Track your salary, expenses, and investments.
- **Customizable Layout**: Add, remove, and rename categories and items directly from the UI.
- **Sinking Funds**: Support for Monthly, Quarterly, and Yearly expense frequencies with automatic monthly equivalent calculation.
- **Investment Tracking**: Detailed section for SIPs, Stocks, Mutual Funds, Savings, and FDs.
- **iPhone Integration**: Ready-to-use API endpoint for logging expenses via Apple Shortcuts.
- **Persistence**: All data saved to a PostgreSQL database.
- **Fluid Animations**: Smooth transitions and hover effects for a premium feel.

## Tech Stack

- **Frontend**: Next.js 15 (App Router), Tailwind CSS
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Deployment**: Vercel (recommended)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/budget-planner.git
cd budget-planner
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/db_name
```

### 4. Push Database Schema

```bash
npx drizzle-kit push
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## iPhone Shortcut Setup

To log expenses on the go:
1. Create a new Shortcut on iPhone.
2. Ask for Number (Amount).
3. Choose from Menu (Category).
4. Get Contents of URL (POST to `https://your-domain.com/api/transactions`).
5. Map the amount and category to the JSON body.
