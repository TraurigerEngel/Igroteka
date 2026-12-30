# Игротека (Igroteka) 🎮

**v1.3.1 Stable — Clean Data Edition** · Windows 11 x64 · Tauri 2 / Rust / SQLite

Настольное приложение для ведения личной библиотеки игр: список игр, оценки, избранное и корзина. Интерфейс выполнен в тёмной теме *Cinema Mono* с анимированными частицами.

**[Скачать Portable-версию](https://github.com/TraurigerEngel/Igroteka/releases)** · [Конфиденциальность](GITHUB_PRIVACY_RU.md) · [История изменений](CHANGELOG.md)

## Возможности

- [Соло, кооп, мультиплеер и редактирование игр](GAME-MODES.md). Для переноса коллекции скопируйте всю папку `data`, включая `data/covers`.

- Удобная библиотека игр с поиском и сортировкой.
- Карточки и редактор приведены к общему виду с Кинотекой. Метки режимов игры больше не подсвечиваются при наведении. В редакторе появилась необязательная оценка от 1 до 10. Балл виден на обложке и в таблице. Для добавления в избранное достаточно статуса «Понравилось».
- Локальная SQLite-база с сохранением и восстановлением данных.
- Тёмный интерфейс, собственная строка заголовка, запуск без заставки.
- Эффект *Living Particles* с ограничением нагрузки.
- Отдельное портативное приложение для Windows 11 x64.

## Установка

1. Откройте раздел [Releases](https://github.com/TraurigerEngel/Igroteka/releases).
2. Скачайте **`Igroteka_v1.3.1_Clean_Portable.zip`**.
3. Распакуйте архив в постоянную папку и запустите **`Igroteka.exe`**.
4. Не удаляйте каталог **`data`**, если вы уже добавили игры: там находится ваша рабочая библиотека.

**Обновление с 1.1.x, 1.2.x или 1.3.0.** Закройте приложение, сделайте резервную копию папки и замените только Igroteka.exe из архива [Igroteka_v1.3.1_Update.zip](https://github.com/TraurigerEngel/Igroteka/releases/download/v1.3.1/Igroteka_v1.3.1_Update.zip). Не заменяйте свою базу пустой.

## Данные

- `seed-data/igroteka.sqlite3` — чистая стартовая база с **0 играми и 0 записями корзины**.
- Рабочая `data/igroteka.sqlite3` **не включена в Git** и защищена `.gitignore`.
- Исходные личные записи и файлы резервных копий не публикуются.
- После клонирования создайте локальную базу командой `INIT-DEMO-DATA.cmd`: существующая база **никогда не перезаписывается**.

Политика обработки данных: [GITHUB_PRIVACY_RU.md](GITHUB_PRIVACY_RU.md).

## Разработка и сборка

Понадобятся **Node.js 22.13+**, npm, **Rust (MSVC)** и компоненты сборки Tauri 2 для Windows.

Откройте PowerShell в корне клонированного проекта:

```powershell
.\INIT-DEMO-DATA.cmd
npm ci
npm run verify
npm run build:dev
```

Для создания релизной сборки на Windows после проверок:

```powershell
.\MAKE-FINAL-RELEASE.cmd
```

Полный порядок приёмки описан в [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md). Проверки фиксируют неизменность логики и исходников Rust, проверяют чистую SQLite-базу и поведение эффекта частиц. В приложение встроены четыре начертания Inter. Установка шрифта в Windows не требуется. [Лицензия SIL OFL 1.1](app/shared/fonts/OFL.txt).

## Лицензия исходного кода

Авторский исходный код **Igroteka** распространяется на условиях **MIT License** (© 2026 TraurigerEngel). Полный текст: [LICENSE](LICENSE).

SVG-иконки Lucide/Feather имеют собственные условия: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Другие сторонние библиотеки сохраняют свои лицензии.

**Примечание о релизах:** MIT добавлена в ветку `main` после публикации `v1.1.0`. Старый тег и проверенный Portable ZIP не изменялись; при просмотре исходников по старому тегу см. актуальный файл [LICENSE](https://github.com/TraurigerEngel/Igroteka/blob/main/LICENSE).

## Документация

- [CHANGELOG.md](CHANGELOG.md) — история разработки.
- [Изменения версии 1.3.1](RELEASE_NOTES_v1.3.1_STABLE.md)
- [RELEASE_NOTES_v1.1_STABLE.md](RELEASE_NOTES_v1.1_STABLE.md) — изменения версии 1.1.
- [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md) — техническая и визуальная приёмка.
- [GITHUB_PRIVACY_RU.md](GITHUB_PRIVACY_RU.md) — описание очищенной базы.

---

**Платформа:** Windows 11 x64 · **Версия:** 1.3.1 Stable (Clean Data Edition)
