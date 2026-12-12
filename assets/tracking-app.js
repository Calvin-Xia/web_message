import{a as c,b,c as x,d,e as u,g as l}from"./chunks/chunk-CUCDDPMD.js";import{b as y,e as n,f as m,g as p,i as r,j as v}from"./chunks/chunk-JLWOGIXX.js";var k="/v1/api";function o(e="",t="info"){document.getElementById("trackingNotification").innerHTML=e?m(e,t):""}function a(e=""){let t=document.getElementById("trackingCode"),s=document.getElementById("trackingCodeValidationMessage");if(e){t.setAttribute("aria-invalid","true"),s.textContent=e,s.hidden=!1;return}t.removeAttribute("aria-invalid"),s.textContent="",s.hidden=!0}function $(e){return[{type:"status_change",newValue:"submitted",isPublic:!1,createdAt:e.createdAt},...e.updates||[]]}function E(e){return(e.updates||[]).filter(t=>t.type==="public_reply").slice().sort((t,s)=>Date.parse(s.createdAt||0)-Date.parse(t.createdAt||0))}function T(e){return`
    <div class="result-banner text-left">
      <div>
        <div class="text-xs font-semibold uppercase tracking-[0.28em] text-[#72809a]">Current Snapshot</div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="status-token" data-status="${n(e.status)}">${n(c[e.status]||e.status)}</span>
          <span class="rounded-full bg-[rgba(23,32,51,0.08)] px-3 py-1 text-xs font-semibold text-[#4c566b]">${n(b[e.category]||e.category)}</span>
          ${e.category==="counseling"&&e.distressType?`<span class="rounded-full bg-[rgba(217,138,23,0.12)] px-3 py-1 text-xs font-semibold text-[#8b5a12]">${n(d[e.distressType]||e.distressType)}</span>`:""}
          ${e.category==="counseling"&&e.sceneTag?`<span class="rounded-full bg-[rgba(19,121,91,0.12)] px-3 py-1 text-xs font-semibold text-[#13795b]">${n(u[e.sceneTag]||e.sceneTag)}</span>`:""}
          <span class="rounded-full bg-[rgba(36,87,214,0.1)] px-3 py-1 text-xs font-semibold text-[#2147ac]">\u4F18\u5148\u7EA7 ${n(x[e.priority]||e.priority)}</span>
        </div>
      </div>
      <div class="result-meta-card text-center md:text-right">
        <div class="text-xs font-semibold uppercase tracking-[0.3em] text-[#72809a]">Tracking Code</div>
        <div class="mt-2 text-2xl font-black tracking-[0.22em] text-[#172033]">${n(e.trackingCode)}</div>
        <div class="mt-2 text-sm leading-6 text-[#4c566b]">\u6700\u8FD1\u66F4\u65B0 ${n(r(e.updatedAt))}</div>
      </div>
    </div>
  `}function B(e){return e.length===0?'<div class="rounded-[1.2rem] border border-dashed border-[rgba(23,32,51,0.14)] bg-white/60 px-4 py-3 text-sm leading-6 text-[#5f6b80]">\u6682\u65F6\u8FD8\u6CA1\u6709\u516C\u5F00\u56DE\u590D\uFF0C\u53EF\u5148\u67E5\u770B\u53F3\u4FA7\u65F6\u95F4\u7EBF\u4E86\u89E3\u72B6\u6001\u53D8\u5316\u3002</div>':e.map(t=>`
    <article class="rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-[rgba(248,243,234,0.78)] px-4 py-3">
      <div class="text-xs font-semibold uppercase tracking-[0.24em] text-[#72809a]">${n(r(t.createdAt))}</div>
      <div class="mt-2 text-sm leading-7 text-[#172033]">${n(t.content||"\u6682\u65E0\u5185\u5BB9")}</div>
    </article>
  `).join("")}function I(e,t){return`
    <section class="result-panel-card text-left">
      <div class="text-xs font-semibold uppercase tracking-[0.3em] text-[#72809a]">Issue Overview</div>
      <div class="mt-3 text-lg leading-8 text-[#172033]">${n(e.content)}</div>
      <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm leading-6 text-[#4c566b]">
        <span><strong class="text-[#172033]">\u63D0\u4EA4\uFF1A</strong>${n(r(e.createdAt))}</span>
        <span><strong class="text-[#172033]">\u66F4\u65B0\uFF1A</strong>${n(r(e.updatedAt))}</span>
        <span><strong class="text-[#172033]">\u516C\u5F00\u56DE\u590D\uFF1A</strong>${t.length>0?`\u5DF2\u540C\u6B65 ${t.length} \u6761`:"\u6682\u65E0"}</span>
        ${e.category==="counseling"&&e.distressType?`<span><strong class="text-[#172033]">\u56F0\u6270\u7C7B\u522B\uFF1A</strong>${n(d[e.distressType]||e.distressType)}</span>`:""}
        ${e.category==="counseling"&&e.sceneTag?`<span><strong class="text-[#172033]">\u4E3B\u8981\u573A\u666F\uFF1A</strong>${n(u[e.sceneTag]||e.sceneTag)}</span>`:""}
      </div>
      <div class="mt-5 rounded-[1.4rem] border border-[rgba(23,32,51,0.08)] bg-[rgba(36,87,214,0.05)] p-4 text-sm leading-7 text-[#445069]">
        <div class="text-xs font-semibold uppercase tracking-[0.28em] text-[#72809a]">\u516C\u5F00\u6458\u8981</div>
        <div class="mt-2">${n(e.publicSummary||"\u540E\u53F0\u5C1A\u672A\u586B\u5199\u516C\u5F00\u6458\u8981\u3002")}</div>
      </div>
      <div class="mt-5 rounded-[1.4rem] border border-[rgba(23,32,51,0.08)] bg-white/72 p-4 text-sm leading-7 text-[#445069]">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="text-xs font-semibold uppercase tracking-[0.28em] text-[#72809a]">\u516C\u5F00\u56DE\u590D\u6C47\u603B</div>
          <div class="text-xs text-[#72809a]">${t.length>0?`\u5171 ${t.length} \u6761`:"\u6682\u65E0\u516C\u5F00\u56DE\u590D"}</div>
        </div>
        <div class="mt-3 space-y-3">${B(t)}</div>
      </div>
    </section>
  `}function h(e){return e.map(t=>`
    <details class="timeline-card" role="listitem">
      <summary>
        <span class="timeline-card__dot" aria-hidden="true">${t.type==="public_reply"?"\u7B54":"\u66F4"}</span>
        <span>
          <span class="timeline-card__title">${t.type==="public_reply"?"\u516C\u5F00\u56DE\u590D":`\u72B6\u6001\u66F4\u65B0\u4E3A ${n(c[t.newValue]||t.newValue||"\u5DF2\u66F4\u65B0")}`}</span>
          <span class="timeline-card__time">${n(r(t.createdAt))}</span>
        </span>
      </summary>
      <div class="timeline-card__content">${t.type==="public_reply"?n(t.content||"\u6682\u65E0\u5185\u5BB9"):"\u5904\u7406\u72B6\u6001\u5DF2\u66F4\u65B0\uFF0C\u53EF\u6301\u7EED\u5173\u6CE8\u540E\u7EED\u52A8\u4F5C\u3002"}</div>
    </details>
  `).join("")}function C(e){return`
    <section class="result-panel-card text-left">
      <div class="text-xs font-semibold uppercase tracking-[0.3em] text-[#72809a]">Timeline</div>
      <h3 class="display-font mt-2 text-2xl">\u5904\u7406\u65F6\u95F4\u7EBF</h3>
      <div class="timeline-shell mt-5" data-timeline-shell data-can-scroll-backward="false" data-can-scroll-forward="true">
        <button class="timeline-control timeline-control--back" type="button" data-timeline-step="-1" aria-label="\u5411\u5DE6\u67E5\u770B\u66F4\u591A\u65F6\u95F4\u7EBF">\u2039</button>
        <div class="timeline-scroll" data-timeline-scroll role="list" tabindex="0" aria-label="\u5904\u7406\u65F6\u95F4\u7EBF\uFF0C\u53EF\u4F7F\u7528\u5DE6\u53F3\u65B9\u5411\u952E\u6D4F\u89C8">
          ${h(e)}
        </div>
        <button class="timeline-control timeline-control--forward" type="button" data-timeline-step="1" aria-label="\u5411\u53F3\u67E5\u770B\u66F4\u591A\u65F6\u95F4\u7EBF">\u203A</button>
      </div>
    </section>
  `}function w(e){let t=$(e),s=E(e);return`
    ${T(e)}
    <div class="result-grid mt-5">
      ${I(e,s)}
      ${C(t)}
    </div>
  `}function A(e){document.getElementById("resultState").setAttribute("aria-busy","false"),a(),document.getElementById("resultState").innerHTML=w(e),document.getElementById("resultPanel").focus({preventScroll:!0}),o("\u67E5\u8BE2\u6210\u529F\uFF0C\u5DF2\u66F4\u65B0\u5904\u7406\u72B6\u6001\u4E0E\u65F6\u95F4\u7EBF\u3002","success")}function _(e){document.getElementById("resultState").setAttribute("aria-busy","false"),document.getElementById("resultState").innerHTML=`
    ${m(e,"error")}
    <button class="ghost-button mt-4 px-4 py-2 text-sm font-semibold" type="button" data-retry-lookup>\u91CD\u65B0\u8F93\u5165</button>
  `,document.querySelector("[data-retry-lookup]")?.addEventListener("click",()=>{document.getElementById("trackingCode").focus()}),document.getElementById("resultPanel").focus({preventScroll:!0}),o(e,"error")}async function g(e){let t=document.getElementById("resultState");t.setAttribute("aria-busy","true"),t.innerHTML=y("detail"),o("\u6B63\u5728\u6821\u9A8C\u5E76\u67E5\u8BE2\u8FFD\u8E2A\u7F16\u53F7...","info");try{let s=await v(`${k}/issues/${encodeURIComponent(e.trim().toUpperCase())}`,{cache:"no-store"}),i=await s.json();if(!s.ok||!i.success)throw new Error(i.error||"\u67E5\u8BE2\u5931\u8D25");A(i.data)}catch(s){let i=s.name==="AbortError"?"\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5":s.message;_(i)}}document.getElementById("trackingForm").addEventListener("submit",async e=>{e.preventDefault();let t=document.getElementById("trackingCode").value.trim().toUpperCase();if(document.getElementById("trackingCode").value=t,a(),!l.test(t)){a("\u8BF7\u8F93\u5165 8 \u4F4D\u5927\u5199\u5B57\u6BCD\u6216\u6570\u5B57\u3002"),o("\u8FFD\u8E2A\u7F16\u53F7\u683C\u5F0F\u65E0\u6548\u3002","error"),document.getElementById("trackingCode").focus();return}document.getElementById("queryButton").disabled=!0,p(document.getElementById("queryButton"),!0,"\u67E5\u8BE2\u4E2D...");try{await g(t)}finally{p(document.getElementById("queryButton"),!1,"","\u67E5\u8BE2\u5904\u7406\u8FDB\u5EA6")}});var f=new URLSearchParams(window.location.search).get("code");if(f){let e=f.toUpperCase();document.getElementById("trackingCode").value=e,l.test(e)?g(e):(a("\u94FE\u63A5\u4E2D\u7684\u8FFD\u8E2A\u7F16\u53F7\u683C\u5F0F\u65E0\u6548\u3002"),o("\u94FE\u63A5\u4E2D\u7684\u8FFD\u8E2A\u7F16\u53F7\u683C\u5F0F\u65E0\u6548\u3002","error"),document.getElementById("trackingCode").focus())}document.getElementById("trackingCode").addEventListener("input",()=>a());window.addEventListener("app:retry",()=>{let e=document.getElementById("trackingCode").value.trim().toUpperCase();l.test(e)&&g(e)});
