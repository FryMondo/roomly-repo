# Roomly Frontend

Клієнтський вебзастосунок платформи бронювання готелів **Roomly** (React + TypeScript + Vite).

## Швидкий старт

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

За замовчуванням у `.env.example` активовано режим `VITE_DATA_SOURCE=mock`. Перемикати джерело даних (`mock` ↔ `api`), мережеву затримку, тестові сценарії (`normal`, `empty`, `error`, `conflict`, `unavailable`), тему та демо-роль можна також у runtime через `DevToolbar` (правий нижній кут екрана).

## Скрипти

- `npm run dev` — локальний dev-сервер Vite (`http://localhost:5173`)
- `npm run typecheck` — перевірка типів (`tsc -b --noEmit`)
- `npm run build` — перевірка типів і продакшн-збірка (`tsc -b && vite build`)
- `npm run preview` — перегляд зібраного `dist/`

## Архітектура

- `src/types/` — цільові доменні моделі (`Hotel`, `Room`, `Booking`, `User`, ролі `ADMIN ⊃ HOTEL_STAFF ⊃ CLIENT`)
- `src/api/` — HTTP-обгортка над `fetch` (`credentials: 'include'`) та `ApiError`
- `src/services/` — ізольований шар репозиторіїв (`contracts.ts`, `mock/*`, `api/*` із маппінгом DTO)
- `src/i18n/locales/uk/` — централізований український словник інтерфейсу
- `src/global-styles/tokens.css` — CSS Custom Properties (`:root` і `[data-theme="dark"]`)
- `src/pages/` — публічні сторінки Фази 1, Auth, кабінети та системні стани (`403`, `503`, `*`)
