# GEMINI Context & Memory

This document serves as a persistent context and memory file for the Gemini CLI Agent working on the **SLINK** project. It summarizes the core objectives, architectural decisions, design guidelines, and API structure to ensure consistency across development sessions.

## 1. Project Identity
*   **Name:** SLINK
*   **Type:** SaaS Short Link Management Platform
*   **Goal:** Build a high-performance, aesthetically "Modern Minimal" (Vercel/Dub.co style) short link manager.
*   **Role:** Senior Frontend Architect & UI/UX Expert.

## 2. Tech Stack & Infrastructure
*   **Core:** React 19 (User specified 18+, installed 19), Vite, TypeScript.
*   **Styling:** Tailwind CSS, Shadcn/ui (Radix Primitives).
*   **Icons:** Lucide React (Mandatory: `stroke-width={1.5}` for all icons).
*   **State Management:**
    *   Server State: TanStack Query (v5).
    *   Client State: Zustand.
*   **Routing:** React Router v6 (Installed v7, effectively compatible).
*   **Forms:** React Hook Form + Zod.
*   **Charts:** Recharts (Heavily customized, no default grid/styles).
*   **HTTP:** Axios.
*   **Animation:** Framer Motion.
*   **Notifications:** Sonner.

## 3. Design Language (Modern Minimal)
*   **Theme:** Black/White/Gray (Zinc/Slate) primary.
    *   *Light Mode:* White bg, near-black text.
    *   *Dark Mode:* Deep gray bg (not pure black), gray-white text.
*   **Borders:** Thin, subtle borders (`border-zinc-200`/`800`) instead of heavy background colors.
*   **Visuals:**
    *   Glassmorphism (`backdrop-blur`) for headers/floating elements.
    *   Micro-interactions (`scale-95` on click, smooth hover states).
*   **Charts:** Smooth curves (`type="monotone"`), gradient fills for areas, custom black tooltips.
*   **Components:**
    *   **Buttons:** Solid black primary, ghost/outline secondary.
    *   **Loading:** Skeleton screens only (No full-screen spinners).
    *   **Input:** Large click areas, subtle focus states (no heavy glow).

## 4. Architecture & Directory Structure
*   **`src/components/ui`**: Shadcn primitives.
*   **`src/lib`**: Utilities (`utils.ts`, axios instance).
*   **`src/types`**: TypeScript definitions (Prioritize `api.ts`).
*   **`src/features`** or **`src/pages`**: Business logic organization.

## 5. API Overview (Backend: Go)
*   **Base URL:** (To be configured in `.env`, likely `/api/v1`)
*   **Auth:** Bearer Token (JWT).
    *   `POST /login` -> Returns `accessToken` + `refreshToken`.
    *   `POST /users/token/refresh` -> Refresh token flow.
*   **Core Modules:**
    *   **Captcha:** Email/SMS verification for auth.
    *   **User:** Register, Login, Profile, Password Reset.
    *   **Shortlinks:** CRUD, Analytics, QR Code, Validation.
    *   **Stats:** Detailed analytics (Trend, Geo, Device, Source).
    *   **Tags:** Organization.
    *   **Share:** OG Card customization.

## 6. Implementation Strategy
1.  **Definitions:** Define TS types in `src/types/api.ts` based on Swagger.
2.  **Layout:** Build `Sidebar`, `Header`, and public `Navbar`.
3.  **Pages:**
    *   **Landing:** Hero input, result card, aesthetic visual hook.
    *   **Auth:** Split layout (Art + Form).
    *   **Dashboard:** Metric cards (sparklines), Trend chart.
    *   **Links:** Row-card style table, filtering, inline actions.
    *   **Details:** Deep analytics, QR code, OG preview.

## 7. Operating Environment
*   **OS:** Windows 10 (win32).
*   **Shell:** PowerShell.
*   **Root:** `E:\WebProject\slink-web`.

## 8. Constraints
*   **Language:** Documentation and communication in **Simplified Chinese** (except this file).
*   **Code:** Strict adherence to project conventions.
*   **Safety:** Explain file system modifications.
