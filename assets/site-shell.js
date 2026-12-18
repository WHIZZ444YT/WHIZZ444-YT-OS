(() => {
  const initialized = Symbol.for('finance-os.site-shell.initialized');
  if (document[initialized]) return;
  document[initialized] = true;

  const THEME_KEY = 'fios.theme.preference.v1';
  let theme = 'dark';
  try {
    const savedTheme = localStorage.getItem(THEME_KEY) ?? localStorage.getItem('ictfos.theme');
    if (savedTheme === 'light' || savedTheme === 'dark') theme = savedTheme;
  } catch (_) {}

  if (document.body.classList.contains('os-study')) {
    const studyShell = document.querySelector('[data-os-shell]');
    for (const control of studyShell.querySelectorAll('[data-os-control]')) {
      control.id = control.dataset.osControl;
    }
    studyShell.querySelector('.os-sidebar-toggle').setAttribute('aria-controls', 'appSidebar');
  }

  const themeButton = document.getElementById('osThemeToggle');
  const useGlobalTheme = !document.body.classList.contains('os-ict-terminal') || !!themeButton;
  function renderTheme() {
    if (useGlobalTheme) {
      document.body.classList.toggle('os-light', theme === 'light');
      document.body.classList.toggle('os-dark', theme !== 'light');
    }
    if (themeButton) {
      const glyph = themeButton.querySelector('use');
      if (glyph) {
        const sprite = glyph.getAttribute('href').split('#')[0];
        glyph.setAttribute('href', sprite + (theme === 'dark' ? '#sun' : '#moon'));
      } else {
        // An older cached home document can still carry the text control.
        themeButton.textContent = theme === 'dark' ? '☼' : '◐';
      }
      themeButton.setAttribute('aria-pressed', String(theme === 'light'));
      themeButton.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      themeButton.title = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    }
  }
  themeButton?.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
    renderTheme();
  });

  renderTheme();

  let dismissSearchDrawer = () => null;
  const searchLink = document.querySelector('.os-global-search');
  if (searchLink && typeof window.HTMLDialogElement?.prototype.showModal === 'function') {
    searchLink.setAttribute('aria-haspopup', 'dialog');
    searchLink.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
    let pending;
    function openSearch(opener) {
      if (pending || document.querySelector('dialog[open]:not(.os-command-palette)')) return;
      const focusTarget = dismissSearchDrawer() || opener;
      const ticket = {};
      pending = ticket;
      import('./command-palette.mjs').then(({openPalette}) => {
        if (pending === ticket) openPalette(focusTarget);
      }).catch(() => {
        if (pending === ticket) location.assign(searchLink.href);
      }).finally(() => {
        if (pending === ticket) pending = null;
      });
    }
    searchLink.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      openSearch(searchLink);
    });
    window.addEventListener('pagehide', () => { pending = null; });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') pending = null;
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      if (document.querySelector('dialog[open]:not(.os-command-palette)')) return;
      event.preventDefault();
      openSearch(document.activeElement === document.body ? searchLink : document.activeElement);
    });
  }

  // Rebuild on open so the index follows the current catalogue filters.
  function sectionIndex(selector, label) {
    const sections = [...document.querySelectorAll(selector)];
    if (sections.length < 2) return;
    const index = document.createElement('details');
    index.className = 'os-page-index';
    const summary = document.createElement('summary');
    summary.textContent = label;
    const links = document.createElement('nav');
    links.className = 'os-section-links';
    links.setAttribute('aria-label', label);
    index.append(summary, links);
    const entries = sections.map((section, i) => {
      const title = section.querySelector('h2, h3') || section;
      if (!section.id) section.id = 'study-section-' + (i + 1);
      const link = document.createElement('a');
      link.href = '#' + section.id;
      link.textContent = title.textContent.trim();
      return { section, link };
    });
    function update() {
      const visible = entries.filter(({section}) => !section.closest('[hidden]'));
      links.replaceChildren(...visible.map(({link}) => link));
      if (!visible.length) links.textContent = 'No matches. Try clearing the filters.';
    }
    index.addEventListener('toggle', update);
    const target = sections[0].closest('.os-contract-spec-grid') || sections[0];
    target.before(index);
    const observer = new MutationObserver(() => { if (index.open) update(); });
    sections.forEach(section => observer.observe(section, { attributeFilter: ['hidden'] }));
  }
  const pathname = window.location?.pathname;
  if (pathname === '/contract-specs/') {
    sectionIndex('main .os-contract-spec-card', 'Jump to a contract family');
  } else if (['/academy/', '/academy/playbooks/'].includes(pathname)) {
    sectionIndex('main .ict-group', 'Jump to a study section');
  }

  const shell = document.querySelector('[data-os-shell]');
  if (!shell) return;
  const sidebar = document.getElementById('appSidebar');
  const toggle = document.getElementById('sidebarToggle');
  const scrim = document.getElementById('sidebarScrim');
  if (!sidebar || !toggle) return;

  const background = shell.querySelector('.os-main-column');
  const skip = document.querySelector('.skip');
  const closeButton = sidebar.querySelector('.os-drawer-close');

  const COLLAPSED_KEY = 'fios.app-sidebar.collapsed.v1';
  const mobileQuery = window.matchMedia('(max-width: 850px)');
  let collapsed = false, drawerOpen = false;
  try { collapsed = localStorage.getItem(COLLAPSED_KEY) === '1'; } catch (_) {}

  const GROUPS_KEY = 'fios.app-sidebar.groups.v1';
  let closedGroups = new Set();
  function restoreGroups() {
    try {
      const saved = JSON.parse(localStorage.getItem(GROUPS_KEY));
      closedGroups = new Set(Array.isArray(saved) ? saved : []);
    } catch (_) {}
  }
  restoreGroups();

  const groups = [...sidebar.querySelectorAll('.os-nav-group')].flatMap(group => {
    const label = group.querySelector('.os-nav-group-label');
    const links = group.querySelector('.os-nav-group-links');
    if (!label || !links) return [];
    const name = label.textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = label.className + ' os-nav-disclosure';
    button.textContent = name;
    label.replaceWith(button);
    button.addEventListener('click', () => {
      if (closedGroups.has(name)) closedGroups.delete(name);
      else closedGroups.add(name);
      try { localStorage.setItem(GROUPS_KEY, JSON.stringify([...closedGroups])); } catch (_) {}
      renderGroups();
    });
    return [{ group, links, name, button }];
  });

  function renderGroups(revealCurrent = false) {
    for (const { group, links, name, button } of groups) {
      if (revealCurrent && group.querySelector('[aria-current]')) closedGroups.delete(name);
      const expanded = (!mobileQuery.matches && collapsed) || !closedGroups.has(name);
      button.setAttribute('aria-expanded', String(expanded));
      links.hidden = !expanded;
    }
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      restoreGroups();
      try { collapsed = localStorage.getItem(COLLAPSED_KEY) === '1'; } catch (_) {}
      const focusWasInDrawer = sidebar.contains(document.activeElement);
      drawerOpen = false;
      renderNav();
      renderGroups(true);
      if (mobileQuery.matches && focusWasInDrawer) toggle.focus();
    }
  });

  function renderNav() {
    const mobile = mobileQuery.matches;
    renderGroups();
    shell.classList.toggle('sidebar-collapsed', !mobile && collapsed);
    shell.classList.toggle('drawer-open', mobile && drawerOpen);
    const expanded = mobile ? drawerOpen : !collapsed;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', mobile
      ? (drawerOpen ? 'Close navigation' : 'Open navigation')
      : (collapsed ? 'Expand navigation' : 'Collapse navigation'));
    if (scrim) {
      scrim.hidden = !(mobile && drawerOpen);
      scrim.setAttribute('aria-hidden', String(!(mobile && drawerOpen)));
    }
    const modal = mobile && drawerOpen;
    if (background) background.inert = modal;
    if (skip) skip.inert = modal;
    if (modal) {
      sidebar.setAttribute('role', 'dialog');
      sidebar.setAttribute('aria-modal', 'true');
    } else {
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
    }
    if (mobile) {
      sidebar.inert = !drawerOpen;
      sidebar.setAttribute('aria-hidden', String(!drawerOpen));
    } else {
      sidebar.inert = false;
      sidebar.removeAttribute('aria-hidden');
    }
  }

  toggle.addEventListener('click', () => {
    if (mobileQuery.matches) drawerOpen = !drawerOpen;
    else {
      collapsed = !collapsed;
      try { localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (_) {}
    }
    renderNav();
    if (mobileQuery.matches && drawerOpen) {
      sidebar.querySelector('a[href],button:not([disabled])')?.focus();
    } else if (mobileQuery.matches) toggle.focus();
  });
  function closeDrawer() {
    drawerOpen = false;
    renderNav();
    toggle.focus();
  }
  dismissSearchDrawer = () => {
    if (!drawerOpen) return null;
    closeDrawer();
    return toggle;
  };
  scrim?.addEventListener('click', closeDrawer);
  closeButton?.addEventListener('click', closeDrawer);
  sidebar.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (drawerOpen && link && !event.defaultPrevented && !event.metaKey &&
        !event.ctrlKey && !event.shiftKey && !event.altKey && link.target !== '_blank') {
      closeDrawer();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drawerOpen) { event.preventDefault(); closeDrawer(); return; }
    if (event.key === 'Tab' && drawerOpen && mobileQuery.matches) {
      const items = [...sidebar.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')];
      const visible = items.filter(item => item.getClientRects().length);
      if (!visible.length) return;
      const first = visible[0], last = visible[visible.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  mobileQuery.addEventListener?.('change', () => {
    const focusWasInDrawer = sidebar.contains(document.activeElement);
    const focusWasOnClose = document.activeElement === closeButton;
    drawerOpen = false;
    renderNav();
    if ((mobileQuery.matches && focusWasInDrawer) || focusWasOnClose) toggle.focus();
  });
  renderNav();
  renderGroups(true);
  shell.classList.add('nav-enhanced');
})();
