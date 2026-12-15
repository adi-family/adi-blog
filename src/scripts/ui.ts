// Client-side progressive enhancement:
// 1. Live filtering of article cards on the index page (`?q=`, no backend or search index needed).
// 2. Keyboard shortcut `/` to focus the search input.

const input = document.querySelector<HTMLInputElement>('[data-search-input]');
const cards = [...document.querySelectorAll<HTMLElement>('[data-article-card]')];
const emptyNotice = document.querySelector<HTMLElement>('[data-search-empty]');
const statusEl = document.querySelector<HTMLElement>('[data-search-status]');

function applyFilter(raw: string, updateUrl = false): void {
  if (cards.length === 0) return;
  const q = raw.trim().toLowerCase();
  const terms = q ? q.split(/\s+/) : [];
  let shown = 0;

  for (const card of cards) {
    const haystack = card.dataset.search ?? '';
    const match = terms.every((t) => haystack.includes(t));
    card.hidden = !match;
    if (match) shown += 1;
  }

  if (emptyNotice) emptyNotice.hidden = shown > 0 || terms.length === 0;
  if (statusEl) {
    statusEl.textContent = terms.length > 0 ? `${shown} matching ${shown === 1 ? 'article' : 'articles'}` : '';
    statusEl.hidden = terms.length === 0;
  }

  if (updateUrl && location.pathname === '/') {
    const url = new URL(location.href);
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }
}

if (input && cards.length > 0 && location.pathname === '/') {
  const initial = new URLSearchParams(location.search).get('q') ?? '';
  if (initial) {
    input.value = initial;
    applyFilter(initial, false);
  }
  input.addEventListener('input', () => applyFilter(input.value, true));
  input.closest('form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    applyFilter(input.value, true);
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target as HTMLElement | null;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
    return;
  }
  if (input) {
    e.preventDefault();
    input.focus();
    input.select();
  }
});

export {};
