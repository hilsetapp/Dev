(() => {
  const projectData = {
    'neon-drift': {
      ru: { title: 'Neon Drift', description: 'Неоновый город · антигравитационная гонка', category: '03 · Racing' },
      en: { title: 'Neon Drift', description: 'Neon city · anti-gravity racing', category: '03 · Racing' }
    },
    'abyss-protocol': {
      ru: { title: 'Abyss Protocol', description: 'Орбитальная станция · rescue-миссия', category: '02 · Systems' },
      en: { title: 'Abyss Protocol', description: 'Orbital station · rescue mission', category: '02 · Systems' }
    },
    'pixel-forge': {
      ru: { title: 'Pixel Forge', description: 'Воксельный остров · строительство и выживание', category: '03 · Tools' },
      en: { title: 'Pixel Forge', description: 'Voxel island · building and survival', category: '03 · Tools' }
    },
    'silent-hollow': {
      ru: { title: 'Silent Hollow', description: 'Забытые развалины · тёмное приключение', category: '04 · Lighting' },
      en: { title: 'Silent Hollow', description: 'Forgotten ruins · dark adventure', category: '04 · Lighting' }
    },
    'skybound': {
      ru: { title: 'Skybound', description: 'Парящий архипелаг · полёт и исследование', category: '05 · Mobile' },
      en: { title: 'Skybound', description: 'Floating archipelago · flight and exploration', category: '05 · Mobile' }
    },
    'echo-engine': {
      ru: { title: 'Echo Engine', description: 'Пилотный экзоскелет · ближний бой', category: '06 · Rendering' },
      en: { title: 'Echo Engine', description: 'Pilot exoskeleton · close combat', category: '06 · Rendering' }
    }
  };

  const ui = {
    ru: {
      siteTitle: 'HILSET — Портфолио геймдев-разработчика', navWorks: 'Работы', heroEyebrow: 'GAME DEVELOPER',
      heroNote: 'Портфолио геймдев-разработчика', heroScroll: 'Смотреть работы', worksTitle: 'Работы',
      selectedWork: 'SELECTED WORK', projectsCount: '06 / PROJECTS', backWorks: '← Все работы',
      telegram: 'Telegram', discuss: 'Обсудить в Telegram ↗', footerTop: 'Наверх ↑', playBackground: '▶ Фон',
      projectVideoLabel: 'Анимация проекта', gifLabel: 'GIF · короткий цикл', projectGalleryLabel: 'Скриншоты проекта',
      screenshots: 'Скриншот', screenshotCount: '04 / SCREENSHOTS', nextProject: 'Следующий проект',
      screenshotLabel: 'Открыть скриншот', closeScreenshot: 'Закрыть полноэкранный скриншот',
      languageLabel: 'Язык сайта', openProject: 'Открыть проект ↗', home: 'На главную'
    },
    en: {
      siteTitle: 'HILSET — Game Developer Portfolio', navWorks: 'Works', heroEyebrow: 'GAME DEVELOPER',
      heroNote: 'Game developer portfolio', heroScroll: 'View works', worksTitle: 'Works',
      selectedWork: 'SELECTED WORK', projectsCount: '06 / PROJECTS', backWorks: '← All works',
      telegram: 'Telegram', discuss: 'Discuss on Telegram ↗', footerTop: 'Back to top ↑', playBackground: '▶ Background',
      projectVideoLabel: 'Project animation', gifLabel: 'GIF · short loop', projectGalleryLabel: 'Project screenshots',
      screenshots: 'Screenshot', screenshotCount: '04 / SCREENSHOTS', nextProject: 'Next project',
      screenshotLabel: 'Open screenshot', closeScreenshot: 'Close full-screen screenshot',
      languageLabel: 'Site language', openProject: 'Open project ↗', home: 'Home'
    }
  };

  const dictionaries = { ru: { ...ui.ru }, en: { ...ui.en } };
  for (const [slug, data] of Object.entries(projectData)) {
    for (const lang of ['ru', 'en']) {
      dictionaries[lang][`project-${slug}-title`] = data[lang].title;
      dictionaries[lang][`project-${slug}-description`] = data[lang].description;
      dictionaries[lang][`category-${slug}`] = data[lang].category;
    }
  }

  let currentLang = 'ru';
  let listenersReady = false;
  const readStored = () => { try { return localStorage.getItem('hilset-lang'); } catch { return null; } };
  const store = lang => { try { localStorage.setItem('hilset-lang', lang); } catch { /* file:// may disable storage */ } };
  const value = (key, lang) => dictionaries[lang][key] || dictionaries.ru[key] || key;

  function apply(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = value(element.dataset.i18n, lang); });
    document.querySelectorAll('[data-i18n-aria]').forEach(element => { element.setAttribute('aria-label', value(element.dataset.i18nAria, lang)); });
    document.querySelectorAll('[data-i18n-alt]').forEach(element => {
      let text = value(element.dataset.i18nAlt, lang);
      if (element.dataset.project && element.dataset.shot) text = `${value(`project-${element.dataset.project}-title`, lang)} — ${value('screenshots', lang)} ${element.dataset.shot}`;
      if (element.dataset.project && element.dataset.gif) text = `${value(`project-${element.dataset.project}-title`, lang)} — GIF`;
      element.alt = text;
    });
    document.querySelectorAll('[data-lang]').forEach(button => {
      const active = button.dataset.lang === lang;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const slug = document.body.dataset.project;
    document.title = slug ? `${value(`project-${slug}-title`, lang)} — HILSET` : value('siteTitle', lang);
  }

  function init() {
    const stored = readStored();
    currentLang = stored === 'en' || stored === 'ru' ? stored : 'ru';
    if (!listenersReady) {
      listenersReady = true;
      document.querySelectorAll('[data-lang]').forEach(button => {
        button.addEventListener('click', () => {
          const lang = button.dataset.lang === 'en' ? 'en' : 'ru';
          store(lang);
          apply(lang);
        });
      });
    }
    apply(currentLang);
  }

  window.HilsetI18n = { init, apply };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
