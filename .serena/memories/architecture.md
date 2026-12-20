# Архитектура Wishlists-frontend

## Назначение и границы

- Wishlists — Telegram Mini App для ведения списков желаний, обмена ими и координации подарков между друзьями. Основные сущности и термины описаны в `mem:domain_model`. Жизненный цикл запросов, навигационное состояние и интеграции разобраны в `mem:data_flow`. Локальный запуск, генерация и проверки описаны в `mem:development_guide`.
- Этот репозиторий содержит клиентское React SPA. Данные и прикладные операции идут через HTTP API отдельного бэкенда. Контракт клиента генерируется из `../backend/docs/swagger.json` в `src/backend-client/` через `npm run openapi-ts` (конфигурация `openapi-ts.config.ts`). Здесь находятся SDK, транспорт и типы запросов и ответов. Соседний `../backend` обслуживает API через Go/Gin, обращается к PostgreSQL через pgx/sqlc и применяет миграции Goose. Прикладные запросы и записи выполняются синхронно.

## Запуск приложения и навигация

- `index.html` загружает `src/index.tsx`. Точка входа читает параметры запуска Telegram, вызывает `init` из `src/init.ts`, получает настройки пользователя и применяет язык перед рендером `App`.
- `src/init.ts` подключает Telegram Mini App через `@tma.js/sdk-react` и настраивает API-клиент. Адрес API берётся из `VITE_BACKEND_API_ADDR`, для авторизации клиент передаёт Telegram init data по схеме `tma`. `src/mockEnv.ts` имитирует окружение Telegram при локальной разработке.
- `src/components/App.tsx` содержит Telegram UI `AppRoot` и браузерный роутер React Router. Общий каркас с вкладками находится в `src/pages/PageWithTabbar/`. Продуктовый запуск происходит только внутри Telegram Mini App. Обычный запуск открывает `/wishlists`, параметр запуска `wishlist_<uuid>` ведёт на `/shared/wishlist`.

## Организация исходников

- `src/pages/` — экраны своих списков и желаний, друзей и входящих заявок, списка по ссылке, настроек и отладки. `src/components/` — общие элементы и компоненты отдельных сценариев.
- `src/hooks/useBackend*` — загрузка данных через сгенерированный SDK с локальным состоянием React. Экраны и компоненты также вызывают SDK для действий пользователя. Уведомления выводятся через `react-hot-toast`.
- `src/i18next.ts` и `src/translations/` — i18next/react-i18next с русским и английским переводами. Интерфейс использует Telegram UI, Tailwind CSS и CSS-переменные темы и безопасной зоны Telegram.

## Сборка и конфигурация

- Стек — React 18, TypeScript 5.9 в строгом режиме, React Router 7, Vite 7 с React SWC и Tailwind CSS 4. Алиас `@/` соответствует `src/` и берётся из `tsconfig.json` плагином Vite.
- npm и `package-lock.json`. `npm run dev` запускает Vite, `npm run build` выполняет `tsc --noEmit` и собирает статический клиент в `dist/`. `npm run lint` запускает ESLint, тот же скрипт вызывается в GitHub Actions с Node.js 22.
- `nginx/nginx.conf.example` показывает конфигурацию раздачи SPA с возвратом `index.html` для клиентских маршрутов и проксированием `/api/`.
