export const RETRY_CONFIG = Object.freeze({
  maxRetries: 2,
  retryDelay: 400,
  retryBackoff: 2,
});

function wait(delay) {
  return new Promise((resolve) => window.setTimeout(resolve, delay));
}

export async function retryRequest(operation, config = {}) {
  const {
    maxRetries = RETRY_CONFIG.maxRetries,
    retryDelay = RETRY_CONFIG.retryDelay,
    retryBackoff = RETRY_CONFIG.retryBackoff,
    shouldRetry = () => true,
    sleep = wait,
    onRetry = () => {},
  } = config;

  let attempt = 0;
  while (true) {
    try {
      return await operation(attempt);
    } catch (error) {
      if (attempt >= maxRetries || !shouldRetry(error, attempt)) {
        throw error;
      }

      const delay = retryDelay * (retryBackoff ** attempt);
      onRetry(error, attempt + 1, delay);
      await sleep(delay);
      attempt += 1;
    }
  }
}

export function isRetryableHttpStatus(status) {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

function isRetryableNetworkError(error) {
  return error?.retryable === true
    || error?.name === 'AbortError'
    || error instanceof TypeError;
}

export async function retryFetch(operation, config = {}) {
  try {
    return await retryRequest(async (attempt) => {
      const response = await operation(attempt);
      if (!isRetryableHttpStatus(response.status)) {
        return response;
      }

      const error = new Error(`Retryable HTTP status: ${response.status}`);
      error.retryable = true;
      error.retryResponse = response;
      throw error;
    }, {
      ...config,
      shouldRetry: config.shouldRetry || isRetryableNetworkError,
    });
  } catch (error) {
    if (error?.retryResponse) {
      return error.retryResponse;
    }
    throw error;
  }
}

export function getHorizontalScrollState({
  scrollLeft,
  scrollWidth,
  clientWidth,
}) {
  const maxScrollLeft = Math.max(0, scrollWidth - clientWidth);
  const tolerance = 4;

  return {
    canScrollBackward: scrollLeft > tolerance,
    canScrollForward: scrollLeft < maxScrollLeft - tolerance,
  };
}

function normalizeSkeletonCount(count) {
  const value = Number(count);
  return Number.isFinite(value) ? Math.max(1, Math.min(8, Math.floor(value))) : 1;
}

function renderListSkeleton(count) {
  return Array.from({ length: normalizeSkeletonCount(count) }, () => `
    <div class="skeleton-card">
      <div class="skeleton skeleton-line skeleton-line--short"></div>
      <div class="skeleton skeleton-line"></div>
      <div class="skeleton skeleton-line skeleton-line--medium"></div>
    </div>
  `).join('');
}

function renderDetailSkeleton() {
  return `
    <div class="skeleton-detail">
      <div class="skeleton skeleton-line skeleton-line--short"></div>
      <div class="skeleton skeleton-block"></div>
      <div class="skeleton skeleton-line"></div>
      <div class="skeleton skeleton-line skeleton-line--medium"></div>
    </div>
  `;
}

function renderStatsSkeleton(count) {
  return Array.from({ length: normalizeSkeletonCount(count) }, () => `
    <div class="skeleton-stat">
      <div class="skeleton skeleton-line skeleton-line--short"></div>
      <div class="skeleton skeleton-number"></div>
    </div>
  `).join('');
}

export function renderSkeleton(type, count = 1) {
  const renderers = {
    list: () => renderListSkeleton(count),
    detail: renderDetailSkeleton,
    stats: () => renderStatsSkeleton(count),
  };
  const renderer = renderers[type] || renderers.detail;

  return `<div class="skeleton-group" data-skeleton="${type}" aria-hidden="true">${renderer()}</div>`;
}

export function loadStorageArray(key) {
  try {
    const value = window.localStorage.getItem(key);
    const parsed = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStorageArray(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\u00a0': '&nbsp;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"'\u00a0]/g, (character) => htmlEntities[character]);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function renderFeedbackBox(message, type = 'info') {
  const tone = {
    success: 'feedback-box--success',
    error: 'feedback-box--error',
    info: 'feedback-box--info',
    loading: 'feedback-box--loading',
  };
  const role = type === 'error' ? 'alert' : 'status';
  const content = type === 'loading'
    ? `<span class="loading-dots">${escapeHtml(message)}</span>`
    : escapeHtml(message);
  return `<div class="feedback-box ${tone[type] || tone.info}" role="${role}">${content}</div>`;
}

export function setButtonBusy(button, busy, loadingText, idleText = button.dataset.originalText || button.textContent.trim()) {
  if (!(button instanceof HTMLElement)) {
    return;
  }

  if (busy) {
    const width = Math.ceil(button.getBoundingClientRect().width);
    if (width > 0) {
      button.style.width = `${width}px`;
    }
    button.dataset.originalText = idleText;
    button.disabled = true;
    button.classList.add('button-busy');
    button.setAttribute('aria-busy', 'true');
    button.textContent = loadingText;
    return;
  }

  button.disabled = false;
  button.classList.remove('button-busy');
  button.removeAttribute('aria-busy');
  button.style.width = '';
  button.textContent = idleText;
}

export function highlightText(value, query) {
  const text = String(value ?? '');
  const normalized = String(query || '').trim();
  if (!normalized) return escapeHtml(text);

  const tokens = Array.from(new Set(normalized.split(/\s+/).map(escapeRegExp)));
  return text.split(new RegExp(`(${tokens.join('|')})`, 'ig'))
    .map((part, index) => index % 2 ? `<mark class="highlight-mark">${escapeHtml(part)}</mark>` : escapeHtml(part))
    .join('');
}

const dateTime = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Invalid Date' : dateTime.format(date);
}

export async function retryFetchWithTimeout(url, options = {}, timeout = 12000) {
  const request = async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
  const method = String(options.method || 'GET').toUpperCase();
  return method === 'GET' ? retryFetch(request) : request();
}

export function renderPagination(container, pagination, label, onChange) {
  if (!pagination || pagination.totalPages <= 1) {
    container.innerHTML = '';
    return;
  }

  const { page, totalPages } = pagination;
  const buttons = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);

  buttons.push(`<button class="ghost-button rounded-full px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40" data-page="${page - 1}" aria-label="上一页" ${page === 1 ? 'disabled' : ''}>上一页</button>`);
  for (let current = start; current <= end; current += 1) {
    const active = current === page;
    buttons.push(`<button class="rounded-full px-4 py-2 text-sm font-semibold ${active ? 'bg-[#172033] text-white' : 'ghost-button text-[#172033]'}" data-page="${current}" aria-label="第 ${current} 页" ${active ? 'aria-current="page" disabled' : ''}>${current}</button>`);
  }
  buttons.push(`<button class="ghost-button rounded-full px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40" data-page="${page + 1}" aria-label="下一页" ${page === totalPages ? 'disabled' : ''}>下一页</button>`);
  container.innerHTML = `<nav class="flex flex-wrap items-center justify-center gap-2" aria-label="${escapeHtml(label)}">${buttons.join('')}</nav>`;

  container.querySelectorAll('button[data-page]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextPage = Number(button.dataset.page);
      if (Number.isFinite(nextPage) && nextPage >= 1 && nextPage <= totalPages && nextPage !== page) {
        onChange(nextPage);
      }
    });
  });
}
