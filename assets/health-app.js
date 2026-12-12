import{e as s,f as b,g as v,i as g,j as y}from"./chunks/chunk-JLWOGIXX.js";var S=3e4,x="\u5065\u5EB7\u68C0\u67E5\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",f="\u5065\u5EB7\u68C0\u67E5\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",e={heroStatus:document.getElementById("heroStatus"),heroSummary:document.getElementById("heroSummary"),heroVersion:document.getElementById("heroVersion"),heroTimestamp:document.getElementById("heroTimestamp"),heroAlertCount:document.getElementById("heroAlertCount"),healthNotification:document.getElementById("healthNotification"),metricRequestCount:document.getElementById("metricRequestCount"),metricErrorRate:document.getElementById("metricErrorRate"),metricLatency:document.getElementById("metricLatency"),metricRateLimitHits:document.getElementById("metricRateLimitHits"),serviceChecks:document.getElementById("serviceChecks"),servicesGrid:document.getElementById("servicesGrid"),alertBadge:document.getElementById("alertBadge"),alertList:document.getElementById("alertList"),alertRules:document.getElementById("alertRules"),trendChart:document.getElementById("trendChart"),rateLimitChart:document.getElementById("rateLimitChart"),errorLogList:document.getElementById("errorLogList"),refreshButton:document.getElementById("refreshButton"),toggleAutoRefresh:document.getElementById("toggleAutoRefresh")},u=null;function B(t){return`${(Number(t||0)*100).toFixed(2)}%`}function w(t){return`${Number(t)||0} ms`}function M(t){if(!t)return"-";let r=new Date(t);return`${String(r.getHours()).padStart(2,"0")}:${String(r.getMinutes()).padStart(2,"0")}`}function l(t="",r="info"){e.healthNotification.innerHTML=t?b(t,r):""}function R(){let t='<div class="skeleton h-24"></div>';e.servicesGrid.setAttribute("aria-busy","true"),e.alertList.setAttribute("aria-busy","true"),e.errorLogList.setAttribute("aria-busy","true"),e.servicesGrid.innerHTML=`${t}${t}`,e.alertList.innerHTML='<div class="skeleton h-20"></div>',e.trendChart.innerHTML='<div class="skeleton h-48"></div>',e.rateLimitChart.innerHTML='<div class="skeleton h-48"></div>',e.errorLogList.innerHTML='<div class="skeleton h-24"></div><div class="skeleton h-24"></div>'}function A(t){let r=t.status||"healthy",n=t.alerts||[],o=r==="healthy"?"\u7CFB\u7EDF\u5065\u5EB7":r==="degraded"?"\u7CFB\u7EDF\u964D\u7EA7":"\u7CFB\u7EDF\u5F02\u5E38",a=r==="healthy"?`\u5173\u952E\u4F9D\u8D56\u53EF\u7528\uFF0C\u5F53\u524D${n.length>0?`\u4ECD\u6709 ${n.length} \u6761\u6D3B\u52A8\u544A\u8B66`:"\u6CA1\u6709\u6D3B\u52A8\u544A\u8B66"}\u3002`:r==="degraded"?`\u90E8\u5206\u4F9D\u8D56\u6216\u6027\u80FD\u6307\u6807\u89E6\u53D1\u9884\u8B66\uFF0C\u5F53\u524D\u6709 ${n.length} \u6761\u6D3B\u52A8\u544A\u8B66\u3002`:`\u5B58\u5728\u5173\u952E\u4F9D\u8D56\u6545\u969C\u6216\u9AD8\u98CE\u9669\u544A\u8B66\uFF0C\u5F53\u524D\u6709 ${n.length} \u6761\u6D3B\u52A8\u544A\u8B66\u3002`;document.body.dataset.healthStatus=r,e.heroStatus.dataset.status=r,e.heroStatus.textContent=o,e.heroSummary.textContent=a,e.heroVersion.textContent=t.version||"-",e.heroTimestamp.textContent=g(t.timestamp),e.heroAlertCount.textContent=String(n.length)}function k(t){e.metricRequestCount.textContent=t.requestCount??0,e.metricErrorRate.textContent=B(t.errorRate),e.metricLatency.textContent=w(t.avgResponseTime),e.metricRateLimitHits.textContent=t.rateLimitHits??0}function I(t){let r={database:"\u6570\u636E\u5E93",cache:"\u7F13\u5B58",rateLimiter:"\u9650\u6D41\u5668"};e.serviceChecks.innerHTML=Object.entries(r).map(([n,o])=>{let a=t[n]||"warn";return`<span class="rounded-full px-3 py-1 text-xs font-semibold ${a==="pass"?"bg-[rgba(19,121,91,0.12)] text-[#13795b]":a==="fail"?"bg-[rgba(178,58,50,0.12)] text-[#b23a32]":"bg-[rgba(217,138,23,0.12)] text-[#966015]"}">${o} ${s(a==="pass"?"\u6B63\u5E38":a==="fail"?"\u5F02\u5E38":"\u9884\u8B66")}</span>`}).join("")}function _(t,r){let n={pass:"\u6B63\u5E38",fail:"\u5F02\u5E38",warn:"\u9884\u8B66"},o=[{title:"D1 \u6570\u636E\u5E93",detail:r.database,data:t.d1},{title:"KV / \u9650\u6D41\u7F13\u5B58",detail:r.cache,data:t.kv}];e.servicesGrid.innerHTML=o.map(a=>{let i=a.data||{},d=i.status==="connected"?"\u670D\u52A1\u53EF\u7528":i.status==="not_configured"?"\u5F53\u524D\u73AF\u5883\u672A\u914D\u7F6E KV\uFF0C\u9650\u6D41\u5C06\u56DE\u9000\u4E3A\u8DF3\u8FC7\u68C0\u67E5":i.error||"\u8FDE\u63A5\u5F02\u5E38";return`
      <article class="service-card rounded-[1.5rem] p-5">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="service-dot" data-status="${s(i.status||"warning")}"></span>
            <div>
              <div class="text-sm font-semibold text-[#172033]">${s(a.title)}</div>
              <div class="service-meta mt-1 text-xs uppercase tracking-[0.24em]">${s(i.status||"unknown")}</div>
            </div>
          </div>
          <div class="rounded-full bg-[rgba(23,32,51,0.06)] px-3 py-1 text-xs font-semibold text-[#4c566b]">${s(n[a.detail]||a.detail||"\u672A\u77E5")}</div>
        </div>
        <div class="mt-4 grid gap-3 text-sm text-[#4c566b] sm:grid-cols-2">
          <div class="rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-white/72 px-4 py-3">
            <div class="text-xs uppercase tracking-[0.24em] text-[#72809a]">\u5EF6\u8FDF</div>
            <div class="mt-2 font-semibold text-[#172033]">${i.latency==null?"-":`${s(String(i.latency))} ms`}</div>
          </div>
          <div class="rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-white/72 px-4 py-3">
            <div class="text-xs uppercase tracking-[0.24em] text-[#72809a]">\u68C0\u67E5\u65F6\u95F4</div>
            <div class="mt-2 font-semibold text-[#172033]">${s(g(i.lastChecked))}</div>
          </div>
        </div>
        <div class="mt-4 rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-[rgba(23,32,51,0.03)] px-4 py-3 text-sm leading-7 text-[#4c566b]">${s(d)}</div>
      </article>
    `}).join("")}function q(t,r){e.alertBadge.textContent=`${t.length} \u6761`,t.length?e.alertList.innerHTML=t.map(n=>`
      <article class="alert-item rounded-[1.3rem] px-4 py-4" data-severity="${s(n.severity||"warning")}">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="text-sm font-semibold text-[#172033]">${s(n.message||n.key||"\u544A\u8B66")}</div>
          <div class="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-[#4c566b]">${s(n.severity||"warning")}</div>
        </div>
        <div class="mt-3 text-sm leading-7 text-[#4c566b]">\u5F53\u524D\u503C\uFF1A${s(String(n.actual??"-"))}\uFF0C\u9608\u503C\uFF1A${s(String(n.threshold??"-"))}</div>
      </article>
    `).join(""):e.alertList.innerHTML='<div class="rounded-[1.3rem] border border-dashed border-[rgba(23,32,51,0.14)] bg-white/55 px-4 py-6 text-sm leading-7 text-[#5f6b80]">\u5F53\u524D\u6CA1\u6709\u6D3B\u52A8\u544A\u8B66\u3002</div>',e.alertRules.innerHTML=Object.entries(r||{}).map(([n,o])=>`
    <div class="alert-rule rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-white/65 px-4 py-3 text-sm">
      <div class="font-semibold text-[#172033]">${s(n)}</div>
      <div class="mt-1">\u9608\u503C ${s(String(o.threshold))} \xB7 \u6301\u7EED ${s(o.duration)}</div>
    </div>
  `).join("")}function L(t,r,n){if(!r.length){t.innerHTML='<div class="rounded-[1.3rem] border border-dashed border-[rgba(23,32,51,0.14)] bg-white/55 px-4 py-8 text-center text-sm leading-7 text-[#5f6b80]">\u8FD8\u6CA1\u6709\u8DB3\u591F\u7684\u91C7\u6837\u6570\u636E\u3002</div>';return}let o=Math.max(...r.map(c=>c.requestCount||0),1),a=n==="latency"?"avgResponseTime":"rateLimitHits",i=Math.max(...r.map(c=>Number(c[a])||0),1),d=r[r.length-1]||{},p=n==="latency"?`\u6700\u8FD1\u91C7\u6837\u8BF7\u6C42\u91CF ${d.requestCount||0}\uFF0C\u5E73\u5747\u54CD\u5E94\u65F6\u95F4 ${d.avgResponseTime||0} ms\u3002`:`\u6700\u8FD1\u91C7\u6837\u8BF7\u6C42\u91CF ${d.requestCount||0}\uFF0C\u9650\u6D41\u547D\u4E2D ${d.rateLimitHits||0} \u6B21\u3002`;t.innerHTML=`
    <div class="chart-grid" role="img" aria-label="${s(p)}">
      ${r.map(c=>{let T=Math.max(8,Math.round((c.requestCount||0)/o*120)),m=Number(c[a])||0,C=m>0?Math.max(8,Math.round(m/i*92)):6,H=n==="latency"?`\u54CD\u5E94\u65F6\u95F4 ${m} ms`:`\u9650\u6D41\u547D\u4E2D ${m}`;return`
          <div class="chart-bar">
            <div class="chart-bar__request" style="height:${T}px" title="\u8BF7\u6C42\u91CF ${c.requestCount||0}"></div>
            <div class="chart-bar__latency" style="height:${C}px" title="${s(H)}"></div>
            <div class="chart-bar__label">${s(M(c.timestamp))}</div>
          </div>
        `}).join("")}
    </div>
    <div class="mt-4 grid gap-2 text-sm text-[#4c566b] sm:grid-cols-2">
      <div class="rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-white/65 px-4 py-3">\u6700\u65B0\u8BF7\u6C42\u91CF\uFF1A<strong class="text-[#172033]">${s(String(d.requestCount||0))}</strong></div>
      <div class="rounded-[1.2rem] border border-[rgba(23,32,51,0.08)] bg-white/65 px-4 py-3">\u6700\u65B0${n==="latency"?"\u54CD\u5E94\u65F6\u95F4":"\u9650\u6D41\u547D\u4E2D"}\uFF1A<strong class="text-[#172033]">${n==="latency"?`${s(String(d.avgResponseTime||0))} ms`:s(String(d.rateLimitHits||0))}</strong></div>
    </div>
    <div class="chart-summary">${s(p)}</div>
  `}function j(t){if(!t.length){e.errorLogList.innerHTML='<div class="log-shell__empty rounded-[1.3rem] border border-dashed border-[rgba(23,32,51,0.14)] bg-white/55 px-4 py-8 text-center text-sm leading-7">\u6700\u8FD1\u6CA1\u6709\u9519\u8BEF\u65E5\u5FD7\u3002</div>';return}e.errorLogList.innerHTML=t.map(r=>{let n=r.status>=500?"critical":r.status===429?"warn":"success";return`
      <article class="log-item rounded-[1.3rem] border border-[rgba(23,32,51,0.08)] bg-white/72 px-4 py-4">
        <span class="log-dot" data-tone="${s(n)}"></span>
        <div class="flex flex-wrap items-center gap-3">
          <div class="text-sm font-semibold text-[#172033]">${s(r.method||"GET")} ${s(r.path||"/api")}</div>
          <div class="rounded-full bg-[rgba(23,32,51,0.06)] px-3 py-1 text-xs font-semibold text-[#4c566b]">HTTP ${s(String(r.status||500))}</div>
          <div class="text-xs uppercase tracking-[0.24em] text-[#72809a]">${s(g(r.timestamp))}</div>
        </div>
        <div class="mt-2 text-sm leading-7 text-[#4c566b]">${s(r.message||"\u8BF7\u6C42\u5931\u8D25")}</div>
      </article>
    `}).join("")}function G(t){A(t),k(t.metrics||{}),I(t.checks||{}),_(t.services||{},t.checks||{}),q(t.alerts||[],t.alertRules||{}),L(e.trendChart,t.trends||[],"latency"),L(e.rateLimitChart,t.trends||[],"rateLimit"),j(t.recentErrors||[]),e.servicesGrid.setAttribute("aria-busy","false"),e.alertList.setAttribute("aria-busy","false"),e.errorLogList.setAttribute("aria-busy","false")}function $(t){document.body.dataset.healthStatus="unhealthy",e.heroStatus.dataset.status="unhealthy",e.heroStatus.textContent="\u68C0\u67E5\u5931\u8D25",e.heroSummary.textContent=t,e.servicesGrid.setAttribute("aria-busy","false"),e.alertList.setAttribute("aria-busy","false"),e.errorLogList.setAttribute("aria-busy","false"),e.errorLogList.innerHTML=b(t,"error")}function N(t,r){let n=new Error(t);return n.details=r,n}async function h(){v(e.refreshButton,!0,"\u5237\u65B0\u4E2D..."),l("\u6B63\u5728\u83B7\u53D6\u6700\u65B0\u5065\u5EB7\u68C0\u67E5\u7ED3\u679C...","info");try{let t=await y("/v1/api/health",{cache:"no-store"}),r=await t.json();if(!t.ok||!r?.success)throw N(x,r?.error||`HTTP ${t.status}`);G(r.data),l("\u5065\u5EB7\u68C0\u67E5\u5DF2\u66F4\u65B0\u3002","success")}catch(t){if(t.name==="AbortError"){$(f),l(f,"error");return}console.error("Health dashboard request failed:",t?.details||t),$(x),l(x,"error")}finally{v(e.refreshButton,!1,"","\u7ACB\u5373\u5237\u65B0")}}function E(){let t=!!u;e.toggleAutoRefresh.dataset.active=t?"true":"false",e.toggleAutoRefresh.setAttribute("aria-pressed",String(t)),e.toggleAutoRefresh.textContent=t?"\u81EA\u52A8\u5237\u65B0\u5F00\u542F":"\u81EA\u52A8\u5237\u65B0\u5173\u95ED"}function F(){u?(window.clearInterval(u),u=null,l("\u81EA\u52A8\u5237\u65B0\u5DF2\u5173\u95ED\u3002","info")):(u=window.setInterval(h,S),l("\u81EA\u52A8\u5237\u65B0\u5DF2\u5F00\u542F\uFF0C\u6BCF 30 \u79D2\u540C\u6B65\u4E00\u6B21\u3002","success")),E()}R();h();E();e.refreshButton.addEventListener("click",h);e.toggleAutoRefresh.addEventListener("click",F);window.addEventListener("app:retry",h);
