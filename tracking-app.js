import { TRACKING_CODE_PATTERN } from './src/shared/constants.js';
import { categoryLabels, distressTypeLabels, priorityLabels, sceneTagLabels, statusLabels } from './src/shared/labels.js';
import {
  escapeHtml,
  formatDate,
  renderFeedbackBox,
  renderSkeleton,
  retryFetchWithTimeout,
  setButtonBusy,
} from './frontend-ux.js';

const API_BASE = '/v1/api';

function setTrackingNotification(message = '', type = 'info') {
  document.getElementById('trackingNotification').innerHTML = message ? renderFeedbackBox(message, type) : '';
}

function setTrackingCodeError(message = '') {
  const input = document.getElementById('trackingCode');
  const messageNode = document.getElementById('trackingCodeValidationMessage');
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    messageNode.textContent = message;
    messageNode.hidden = false;
    return;
  }

  input.removeAttribute('aria-invalid');
  messageNode.textContent = '';
  messageNode.hidden = true;
}

function buildTimeline(data) {
  const baseEvent = {
    type: 'status_change',
    newValue: 'submitted',
    isPublic: false,
    createdAt: data.createdAt,
  };
  return [baseEvent, ...(data.updates || [])];
}

function getPublicReplies(data) {
  return (data.updates || [])
    .filter((item) => item.type === 'public_reply')
    .slice()
    .sort((left, right) => Date.parse(right.createdAt || 0) - Date.parse(left.createdAt || 0));
}

function renderTrackingBanner(data) {
  return `
    <div class="result-banner text-left">
      <div>
        <div class="text-xs font-semibold uppercase tracking-[0.28em] text-[#72809a]">Current Snapshot</div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="status-token" data-status="${escapeHtml(data.status)}">${escapeHtml(statusLabels[data.status] || data.status)}</span>
          <span class="rounded-full bg-[rgba(23,32,51,0.08)] px-3 py-1 text-xs font-semibold text-[#4c566b]">${escapeHtml(categoryLabels[data.category] || data.category)}</span>
          ${data.category === 'counseling' && data.distressType ? `<span class="rounded-full bg-[rgba(217,138,23,0.12)] px-3 py-1 text-xs font-semibold text-[#8b5a12]">${escapeHtml(distressTypeLabels[data.distressType] || data.distressType)}</span>` : ''}
          ${data.category === 'counseling' && data.sceneTag ? `<span class="rounded-full bg-[rgba(19,121,91,0.12)] px-3 py-1 text-xs font-semibold text-[#13795b]">${escapeHtml(sceneTagLabels[data.sceneTag] || data.sceneTag)}</span>` : ''}
          <span class="rounded-full bg-[rgba(36,87,214,0.1)] px-3 py-1 text-xs font-semibold text-[#2147ac]">优先级 ${escapeHtml(priorityLabels[data.priority] || data.priority)}</span>
        </div>
      </div>
      <div class="result-meta-card text-center md:text-right">
        <div class="text-xs font-semibold uppercase tracking-[0.3em] text-[#72809a]">Tracking Code</div>
        <div class="mt-2 text-2xl font-black tracking-[0.22em] text-[#172033]">${escapeHtml(data.trackingCode)}</div>
        <div class="mt-2 text-sm leading-6 text-[#4c566b]">最近更新 ${escapeHtml(formatDate(data.updatedAt))}</div>
      </div>
    </div>
  `;
}

function renderPublicReplyList(publicReplies) {
  if (publicReplies.length === 0) {
    return '<div class="rounded-[1.2rem] border border-dashed border-[rgba(23,32,51,0.14)] bg-white/60 px-4 py-3 text-sm leading-6 text-[#5f6b80]">暂时还没有公开回复，可先查看右侧时间线了解状态变化。</div>';
  }

  return publicReplies.map((item) => `
    <article class="rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-[rgba(248,243,234,0.78)] px-4 py-3">
      <div class="text-xs font-semibold uppercase tracking-[0.24em] text-[#72809a]">${escapeHtml(formatDate(item.createdAt))}</div>
      <div class="mt-2 text-sm leading-7 text-[#172033]">${escapeHtml(item.content || '暂无内容')}</div>
    </article>
  `).join('');
}

function renderTrackingOverview(data, publicReplies) {
  return `
    <section class="result-panel-card text-left">
      <div class="text-xs font-semibold uppercase tracking-[0.3em] text-[#72809a]">Issue Overview</div>
      <div class="mt-3 text-lg leading-8 text-[#172033]">${escapeHtml(data.content)}</div>
      <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm leading-6 text-[#4c566b]">
        <span><strong class="text-[#172033]">提交：</strong>${escapeHtml(formatDate(data.createdAt))}</span>
        <span><strong class="text-[#172033]">更新：</strong>${escapeHtml(formatDate(data.updatedAt))}</span>
        <span><strong class="text-[#172033]">公开回复：</strong>${publicReplies.length > 0 ? `已同步 ${publicReplies.length} 条` : '暂无'}</span>
        ${data.category === 'counseling' && data.distressType ? `<span><strong class="text-[#172033]">困扰类别：</strong>${escapeHtml(distressTypeLabels[data.distressType] || data.distressType)}</span>` : ''}
        ${data.category === 'counseling' && data.sceneTag ? `<span><strong class="text-[#172033]">主要场景：</strong>${escapeHtml(sceneTagLabels[data.sceneTag] || data.sceneTag)}</span>` : ''}
      </div>
      <div class="mt-5 rounded-[1.4rem] border border-[rgba(23,32,51,0.08)] bg-[rgba(36,87,214,0.05)] p-4 text-sm leading-7 text-[#445069]">
        <div class="text-xs font-semibold uppercase tracking-[0.28em] text-[#72809a]">公开摘要</div>
        <div class="mt-2">${escapeHtml(data.publicSummary || '后台尚未填写公开摘要。')}</div>
      </div>
      <div class="mt-5 rounded-[1.4rem] border border-[rgba(23,32,51,0.08)] bg-white/72 p-4 text-sm leading-7 text-[#445069]">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="text-xs font-semibold uppercase tracking-[0.28em] text-[#72809a]">公开回复汇总</div>
          <div class="text-xs text-[#72809a]">${publicReplies.length > 0 ? `共 ${publicReplies.length} 条` : '暂无公开回复'}</div>
        </div>
        <div class="mt-3 space-y-3">${renderPublicReplyList(publicReplies)}</div>
      </div>
    </section>
  `;
}

function renderTimelineItems(timeline) {
  return timeline.map((item) => `
    <details class="timeline-card" role="listitem">
      <summary>
        <span class="timeline-card__dot" aria-hidden="true">${item.type === 'public_reply' ? '答' : '更'}</span>
        <span>
          <span class="timeline-card__title">${item.type === 'public_reply' ? '公开回复' : `状态更新为 ${escapeHtml(statusLabels[item.newValue] || item.newValue || '已更新')}`}</span>
          <span class="timeline-card__time">${escapeHtml(formatDate(item.createdAt))}</span>
        </span>
      </summary>
      <div class="timeline-card__content">${item.type === 'public_reply' ? escapeHtml(item.content || '暂无内容') : '处理状态已更新，可持续关注后续动作。'}</div>
    </details>
  `).join('');
}

function renderTrackingTimeline(timeline) {
  return `
    <section class="result-panel-card text-left">
      <div class="text-xs font-semibold uppercase tracking-[0.3em] text-[#72809a]">Timeline</div>
      <h3 class="display-font mt-2 text-2xl">处理时间线</h3>
      <div class="timeline-shell mt-5" data-timeline-shell data-can-scroll-backward="false" data-can-scroll-forward="true">
        <button class="timeline-control timeline-control--back" type="button" data-timeline-step="-1" aria-label="向左查看更多时间线">‹</button>
        <div class="timeline-scroll" data-timeline-scroll role="list" tabindex="0" aria-label="处理时间线，可使用左右方向键浏览">
          ${renderTimelineItems(timeline)}
        </div>
        <button class="timeline-control timeline-control--forward" type="button" data-timeline-step="1" aria-label="向右查看更多时间线">›</button>
      </div>
    </section>
  `;
}

function renderTrackingResult(data) {
  const timeline = buildTimeline(data);
  const publicReplies = getPublicReplies(data);

  return `
    ${renderTrackingBanner(data)}
    <div class="result-grid mt-5">
      ${renderTrackingOverview(data, publicReplies)}
      ${renderTrackingTimeline(timeline)}
    </div>
  `;
}

function renderResult(data) {
  document.getElementById('resultState').setAttribute('aria-busy', 'false');
  setTrackingCodeError();
  document.getElementById('resultState').innerHTML = renderTrackingResult(data);
  document.getElementById('resultPanel').focus({ preventScroll: true });
  setTrackingNotification('查询成功，已更新处理状态与时间线。', 'success');
}

function renderError(message) {
  document.getElementById('resultState').setAttribute('aria-busy', 'false');
  document.getElementById('resultState').innerHTML = `
    ${renderFeedbackBox(message, 'error')}
    <button class="ghost-button mt-4 px-4 py-2 text-sm font-semibold" type="button" data-retry-lookup>重新输入</button>
  `;
  document.querySelector('[data-retry-lookup]')?.addEventListener('click', () => {
    document.getElementById('trackingCode').focus();
  });
  document.getElementById('resultPanel').focus({ preventScroll: true });
  setTrackingNotification(message, 'error');
}

async function loadTracking(code) {
  const resultState = document.getElementById('resultState');
  resultState.setAttribute('aria-busy', 'true');
  resultState.innerHTML = renderSkeleton('detail');
  setTrackingNotification('正在校验并查询追踪编号...', 'info');

  try {
    const response = await retryFetchWithTimeout(`${API_BASE}/issues/${encodeURIComponent(code.trim().toUpperCase())}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.error || '查询失败');
    }

    renderResult(result.data);
  } catch (error) {
    const message = error.name === 'AbortError' ? '请求超时，请稍后重试' : error.message;
    renderError(message);
  }
}

document.getElementById('trackingForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = document.getElementById('trackingCode').value.trim().toUpperCase();
  document.getElementById('trackingCode').value = code;
  setTrackingCodeError();
  if (!TRACKING_CODE_PATTERN.test(code)) {
    setTrackingCodeError('请输入 8 位大写字母或数字。');
    setTrackingNotification('追踪编号格式无效。', 'error');
    document.getElementById('trackingCode').focus();
    return;
  }

  document.getElementById('queryButton').disabled = true;
  setButtonBusy(document.getElementById('queryButton'), true, '查询中...');
  try {
    await loadTracking(code);
  } finally {
    setButtonBusy(document.getElementById('queryButton'), false, '', '查询处理进度');
  }
});

const presetCode = new URLSearchParams(window.location.search).get('code');
if (presetCode) {
  const normalizedPresetCode = presetCode.toUpperCase();
  document.getElementById('trackingCode').value = normalizedPresetCode;
  if (TRACKING_CODE_PATTERN.test(normalizedPresetCode)) {
    loadTracking(normalizedPresetCode);
  } else {
    setTrackingCodeError('链接中的追踪编号格式无效。');
    setTrackingNotification('链接中的追踪编号格式无效。', 'error');
    document.getElementById('trackingCode').focus();
  }
}
document.getElementById('trackingCode').addEventListener('input', () => setTrackingCodeError());
window.addEventListener('app:retry', () => {
  const code = document.getElementById('trackingCode').value.trim().toUpperCase();
  if (TRACKING_CODE_PATTERN.test(code)) {
    loadTracking(code);
  }
});
