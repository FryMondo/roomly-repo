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

## Запуск через Docker

Усі команди виконуються з кореня монорепозиторію (`roomly-repo/`).

### Окремо тільки Frontend

Перед прямим викликом `docker compose` (якщо ви ще не запускали `npm run up` / `npm run dev`) створіть `infra/secrets/.env` один раз:

```bash
cp infra/secrets/.env.example infra/secrets/.env
```

- **Production (Nginx на `http://localhost:5173`):**

  ```bash
  docker compose --project-directory infra -f infra/docker/docker-compose.yml --env-file infra/secrets/.env up --build -d frontend
  ```

- **Dev (Vite HMR на `http://localhost:5173`):**

  ```bash
  docker compose --project-directory infra -f infra/docker/docker-compose.yml -f infra/docker/docker-compose.dev.yml --env-file infra/secrets/.env up --build frontend
  ```

- **Зупинка:**

  ```bash
  docker compose --project-directory infra -f infra/docker/docker-compose.yml --env-file infra/secrets/.env down
  ```

### Разом із усім стеком

- `npm run up` — запуск у prod-режимі (`frontend=1` керується в `infra/docker/services.conf`)
- `npm run dev` — запуск у dev-режимі з Nest watch та Vite HMR
- `npm run down` — зупинка всіх сервісів

> Для роботи з реальним API (`VITE_DATA_SOURCE=api` у `infra/secrets/.env`) та `httpOnly`-cookies задайте `CORS_ORIGINS=http://localhost:5173` у `infra/secrets/.env` і перезберіть образ (`npm run build:apps` або `--build`), оскільки Vite вшиває `VITE_*` на етапі збірки.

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
