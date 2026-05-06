# ProGet Web Project

<p align="center">
  <img src="https://i.ibb.co/Y7V8XTWy/Logo.png" alt="ProGet logo" width="220" />
</p>

Full-stack e-commerce project with a React + Vite frontend and a Node.js + Express + MongoDB backend.

## Project Structure

- `Frontend` - Customer and admin UI, cart, checkout, wishlist, orders, and chat assistant widget.
- `Backend` - REST API, authentication, product/category/order modules, and Gemini-powered assistant endpoint.

## Prerequisites

- Node.js 18+
- npm 9+
- MongoDB running locally (or a reachable MongoDB URI)

## Quick Start

### 1) Backend

```bash
cd Backend
cp .env.example .env
npm install
npm run dev
```

Backend default URL: `http://localhost:4000`

### 2) Frontend

```bash
cd Frontend
cp .env.example .env
npm install
npm run dev
```

Frontend default URL: `http://localhost:5173`

## Environment Notes

- Backend environment variables are documented in `Backend/.env.example`.
- Frontend environment variables are documented in `Frontend/.env.example`.
- For the AI assistant, configure `GEMINI_API_KEY` and optional prompt variables in backend `.env`.

## Scripts

### Backend (`Backend/package.json`)

- `npm run dev` - Start backend in development mode.
- `npm start` - Start backend in production mode.

### Frontend (`Frontend/package.json`)

- `npm run dev` - Start Vite development server.
- `npm run build` - Build production assets.
- `npm run preview` - Preview production build locally.

