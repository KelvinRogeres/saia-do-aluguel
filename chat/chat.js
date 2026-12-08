/* Saia do Aluguel · Engelux — chat "Qual combina com você?" */
(function () {
"use strict";
const CFG = window.SDA_CONFIG || {};
const EMB = window.SDA_CHAT || {};
const BASE = EMB.base != null ? EMB.base : "../";
const D = window.SDA_DATA;
const P = D.P, REG = D.REG, FAIXAS = D.FAIXAS;
window.dataLayer = window.dataLayer || [];
const track = (event, extra) => window.dataLayer.push(Object.assign({ event }, extra || {}));
if (CFG.GTM_ID) { (function (w, d, s, l, i) { w[l] = w[l] || []; w[l].push({ "gtm.start": Date.now(), event: "gtm.js" }); const f = d.getElementsByTagName(s)[0], j = d.createElement(s); j.async = true; j.src = "https://www.googletagmanager.com/gtm.js?id=" + i; f.parentNode.insertBefore(j, f); })(window, document, "script", "dataLayer", CFG.GTM_ID); }

const em = r => r === "Centro" ? "no Centro" : "na " + REG[r];
const ALUGUEL = [
  { id: "a1", label: "Até R$ 1.000", ano: "até R$ 12 mil", ref: 1000 },
  { id: "a2", label: "R$ 1.000 a 1.500", ano: "de R$ 12 mil a R$ 18 mil", ref: 1500 },
  { id: "a3", label: "R$ 1.500 a 2.500", ano: "de R$ 18 mil a R$ 30 mil", ref: 2500 },
  { id: "a4", label: "Mais de R$ 2.500", ano: "mais de R$ 30 mil", ref: null }
];
const MORA = [{ id: 1, label: "Só eu" }, { id: 2, label: "2 pessoas" }, { id: 3, label: "3 pessoas" }, { id: 4, label: "4 ou mais" }];
const REGIOES = [["Norte", "Zona Norte"], ["Oeste", "Zona Oeste"], ["Centro", "Centro"], ["Leste", "Zona Leste"], ["Sul", "Zona Sul"], ["Tanto", "Tanto faz"]];
const PRIOS = [["metro", "Perto do metrô"], ["vaga", "Vaga de garagem"], ["lazer", "Lazer completo"], ["pronto", "Pronto para morar"], ["preco", "Menor preço"]];
const IMG = id => window.SDA_IMG_URL ? window.SDA_IMG_URL(id) : BASE + "assets/img/emp/" + id + ".jpg";
const brl = n => n == null ? "sob consulta" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const uid = () => { try { return crypto.randomUUID(); } catch (e) { return "sda-" + Date.now(); } };

/* ---------- LÓGICA ---------- */
function vizinha(a, b) { if (a === b) return false; return a === "Centro" || b === "Centro" || (["Sul", "Leste"].includes(a) && ["Sul", "Leste"].includes(b)); }
function dormsOk(p, m) { if (m <= 2) return p.dorms.some(d => d <= 2); if (m === 3) return p.dorms.includes(2) || p.dorms.includes(3); return p.dorms.includes(3) || p.suite; }
function moraTxt(m) { return m === 1 ? "quem mora sozinho" : m === 4 ? "4 ou mais pessoas" : m + " pessoas"; }
function calcular(a) {
  const { list, aviso } = D.elegiveis(a.renda);
  const baratos = list.filter(p => p.preco != null).sort((x, y) => x.preco - y.preco).slice(0, 3).map(p => p.id);
  const fx = FAIXAS.find(f => f.id === a.renda);
  const rows = P.map(p => {
    const ok = list.includes(p);
    const c = []; let pts = 0, pedidos = 0, atend = 0, prioOk = 0;
    if (!ok) return { p, ok, motivo: p.pendente || ("Sem unidades " + fx.nome + " no site"), pts: 0 };
    pedidos++; atend++;
    c.push({ s: "ok", t: a.renda === "f1" ? "Entre as opções de menor preço (enquadramento a confirmar)" : a.renda === "f4" ? "Unidades sem selo HIS/HMP (a confirmar)" : "Unidades " + fx.nome + ", faixa da renda que você informou" });
    if (a.regiao === "Tanto") { pts += 40; }
    else { pedidos++; if (p.reg === a.regiao) { pts += 40; atend++; c.push({ s: "ok", t: "Fica " + em(p.reg) + ", a região que você escolheu" }); } else if (vizinha(p.reg, a.regiao)) { pts += 20; c.push({ s: "part", t: "Fica " + em(p.reg) + ", vizinha à região que você escolheu" }); } else c.push({ s: "no", t: "Fica " + em(p.reg) }); }
    pedidos++; if (dormsOk(p, a.mora)) { pts += 20; atend++; c.push({ s: "ok", t: "Opções de " + D.dormTxt(p) + " para " + moraTxt(a.mora) }); } else c.push({ s: "no", t: "Tem " + D.dormTxt(p) });
    for (const k of a.prios) {
      pedidos++; let hit = false, t = "";
      if (k === "metro") { hit = !!p.metro; t = hit ? p.metro : "O site não cita estação de metrô próxima"; }
      if (k === "vaga") { hit = p.vaga === true; t = hit ? "Opções com vaga de garagem" : (p.vaga === null ? "Vaga não informada no site" : "Sem vaga"); }
      if (k === "lazer") { hit = p.lazer; t = hit ? "Lazer completo, com piscina" : "Lazer sem piscina"; }
      if (k === "pronto") { hit = p.pronto; t = hit ? "Pronto para morar" : p.status; }
      if (k === "preco") { hit = baratos.includes(p.id); t = hit ? "Entre os 3 menores preços de partida da sua faixa" : "Não está entre os 3 menores preços da faixa"; }
      if (hit) { pts += 20; atend++; prioOk++; } c.push({ s: hit ? "ok" : "no", t });
    }
    return { p, ok, pts, pedidos, atend, prioOk, crit: c, aviso };
  });
  const ranked = rows.filter(r => r.ok).sort((x, y) => y.pts - x.pts || y.prioOk - x.prioOk || (x.p.preco ?? 9e9) - (y.p.preco ?? 9e9));
  return { rows, ranked, top: ranked.slice(0, 3), list, aviso };
}

/* ---------- ESTADO ---------- */
const S = { step: 0, a: {}, hist: [], leadId: uid() };
const $ = s => document.querySelector(s);
const log = $("#log"), dock = $("#dock"), side = $("#side");
const wait = ms => new Promise(r => setTimeout(r, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms));
let busy = false;
const TESTE = !EMB.embed && new URLSearchParams(location.search).get("teste") === "1";
if (TESTE && $("#openTest")) $("#openTest").hidden = false;

function scrollEnd() { const suave = !matchMedia("(prefers-reduced-motion: reduce)").matches; if (log.scrollTo) log.scrollTo({ top: log.scrollHeight, behavior: suave ? "smooth" : "auto" }); else log.scrollTop = log.scrollHeight; }
function el(tag, attrs = {}, html = "") { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (html) e.innerHTML = html; return e; }
function addRow(node, cls = "") { const r = el("div", { class: "row " + cls }); r.appendChild(node); log.appendChild(r); scrollEnd(); r.querySelectorAll("img").forEach(i => { if (!i.complete) i.addEventListener("load", scrollEnd, { once: true }); }); return r; }
/* persona: assistente virtual (nunca se passa por corretor) */
const BOT = "Lia";
let digitando = false;
function botRow(node) {
  const prev = log.lastElementChild, cont = prev && prev.classList.contains("bot");
  const r = el("div", { class: "row bot" + (cont ? " cont" : "") }, '<span class="av" aria-hidden="true">L</span>');
  r.appendChild(node); log.appendChild(r); scrollEnd(); return r;
}
function tempoDigitando(t, curto) {
  const ms = 380 + t.length * 17 + Math.random() * 220;
  return Math.round(Math.min(curto ? 750 : 1900, Math.max(600, ms)));
}
async function bot(text, delay = 520) {
  if (delay) {
    digitando = true; setHeader();
    const t = botRow(el("div", { class: "typing", role: "status", "aria-label": BOT + " está digitando" }, "<i></i><i></i><i></i>"));
    await wait(tempoDigitando(text, delay <= 300)); t.remove();
    digitando = false; setHeader();
  }
  const b = el("div", { class: "bubble" }); b.textContent = text; botRow(b);
}
function note(text) { const n = el("div", { class: "note" }); n.textContent = text; log.appendChild(n); scrollEnd(); }
function you(text, stepIdx) {
  const b = el("button", { class: "bubble", type: "button", "aria-label": "Editar resposta: " + text }); b.append(document.createTextNode(text));
  if (stepIdx != null) { const s = el("span", { class: "edit" }); s.textContent = "Toque para editar"; b.appendChild(s); b.addEventListener("click", () => { if (!busy) goTo(stepIdx); }); }
  else b.disabled = true;
  addRow(b, "you");
}
function setHeader() {
  const labels = ["Pergunta 1 de 6", "Pergunta 2 de 6", "Pergunta 3 de 6", "Pergunta 4 de 6", "Pergunta 5 de 6", "Pergunta 6 de 6", "Quase lá", "Seu resultado", "Tudo certo"];
  const st = $("#status");
  st.textContent = digitando ? "digitando…" : "online · " + (labels[S.step] || "").toLowerCase();
  st.classList.toggle("dig", digitando);

  $("#back").disabled = S.step === 0 || busy;
}

/* ---------- PERGUNTAS ---------- */
const nomeOk = () => S.a.nome || "você";
const STEPS = [
  { key: "nome", ask: async (replay) => { if (!replay) { await bot("Oi! Aqui é a Lia, assistente virtual da Engelux.", 300); await bot("Me conta umas coisas rapidinho e, em 6 perguntas, eu te mostro qual empreendimento combina mais com você. Sem compromisso, tá?"); } await bot("Pra começar: como você gosta de ser chamado?", replay ? 0 : 520); },
    input: { ph: "Seu primeiro nome", valid: v => v.trim().replace(/[^A-Za-zÀ-ÿ]/g, "").length >= 2 ? null : "Digite pelo menos 2 letras.", save: v => { const n = v.trim().split(/\s+/)[0]; return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase(); } },
    label: v => v, after: async () => { await bot("Que bom ter você por aqui, " + S.a.nome + "!", 300); track("sda_chat_start"); } },
  { key: "renda", ask: async (r) => { await bot("Agora me conta: qual é a renda mensal da família? Pode somar a de quem vai comprar com você.", r ? 0 : 520); note("Por que eu pergunto? As faixas seguem os limites de HIS e HMP da Prefeitura de SP para 2026 e mostram quais unidades podem ser compatíveis."); },
    chips: FAIXAS.map(f => [f.id, f.label]).concat([["digitar", "Prefiro digitar"]]),
    label: v => S.a.rendaValor ? brl(S.a.rendaValor) : FAIXAS.find(f => f.id === v).label,
    after: async () => {
      const n = D.elegiveis(S.a.renda).list.length;
      if (S.a.renda === "f1") await bot("Olha, nessa faixa eu não encontrei unidades HIS-1 no portfólio publicado hoje. Mas vou te mostrar as opções de menor preço, e um consultor confirma as condições para a sua renda.");
      else if (S.a.renda === "f4") await bot("Acima de R$ 16,2 mil, as unidades HIS e HMP não se aplicam. Hoje " + n + " empreendimento sem selo pode combinar; o consultor confirma os demais.");
      else await bot("Opa, boa notícia! Nessa faixa, " + n + " empreendimentos Engelux têm unidades que podem ser compatíveis.");
    } },
  { key: "aluguel", ask: async (r) => { await bot("E hoje, quanto vai pro aluguel todo mês?", r ? 0 : 520); }, chips: ALUGUEL.map(x => [x.id, x.label]),
    label: v => ALUGUEL.find(x => x.id === v).label, after: async () => { await bot("Em um ano, isso dá " + ALUGUEL.find(x => x.id === S.a.aluguel).ano + " só de aluguel. Bora ver se dá pra mudar isso?"); } },
  { key: "mora", ask: async (r) => { await bot("Quantas pessoas vão morar no apê? Contando você, tá?", r ? 0 : 520); }, chips: MORA.map(m => [m.id, m.label]),
    label: v => MORA.find(m => m.id === v).label, after: async () => { const m = S.a.mora; await bot(m <= 2 ? "Para " + (m === 1 ? "quem mora sozinho" : "2 pessoas") + ", 1 ou 2 dormitórios funcionam bem." : m === 3 ? "Para 3 pessoas, 2 dormitórios costuma ser o ideal." : "Para 4 ou mais, vale olhar 3 dormitórios ou 2 com suíte."); } },
  { key: "regiao", ask: async (r) => { await bot("E em que região de São Paulo você se imagina morando?", r ? 0 : 520); }, chips: REGIOES,
    label: v => REGIOES.find(x => x[0] === v)[1], after: async () => {
      const L = D.elegiveis(S.a.renda).list; if (S.a.regiao === "Tanto") { await bot("Combinado, vou olhar todas as regiões.", 300); return; }
      const n = L.filter(p => p.reg === S.a.regiao).length;
      if (n === 0) await bot((S.a.regiao === "Centro" ? "No Centro" : "Na " + REG[S.a.regiao]) + " não tenho opção para essa faixa agora. Vou priorizar as regiões mais próximas.");
      else await bot((S.a.regiao === "Centro" ? "No Centro" : "Na " + REG[S.a.regiao]) + ", " + (n === 1 ? "1 opção" : n + " opções") + " da sua faixa. Vou olhar as regiões vizinhas também.");
    } },
  { key: "prios", ask: async (r) => { if (!r) await bot("Última pergunta, prometo!", 300); await bot("O que mais pesa na sua escolha? Pode marcar até 2.", r ? 0 : 520); }, multi: 2, chips: PRIOS,
    label: v => v.length ? v.map(k => PRIOS.find(p => p[0] === k)[1]).join(" · ") : "Nada em especial", after: async () => { } }
];

/* ---------- DOCK ---------- */
const SETA = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 10H16M11 5L16 10L11 15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function renderDock() {
  dock.innerHTML = "";
  const st = STEPS[S.step];
  if (S.step <= 5 && st) {
    if (st.input) { composer(st.input.ph, "text", v => st.input.valid(v), v => answer(st.input.save(v))); return; }
    const box = el("div", { class: "chips", role: "group", "aria-label": "Respostas" });
    if (st.multi) {
      const sel = new Set(S.a.prios || []);
      const conf = el("button", { class: "btn", type: "button" });
      const upd = () => { box.querySelectorAll(".chip").forEach(c => { const on = sel.has(c.dataset.v); c.setAttribute("aria-pressed", on); c.disabled = !on && sel.size >= st.multi; }); conf.innerHTML = (sel.size ? "Confirmar (" + sel.size + ")" : "Seguir sem prioridade") + " " + SETA; };
      st.chips.forEach(([v, l]) => { const c = el("button", { class: "chip", type: "button", "data-v": v, "aria-pressed": "false" }); c.textContent = l; c.addEventListener("click", () => { sel.has(v) ? sel.delete(v) : sel.add(v); upd(); }); box.appendChild(c); });
      conf.addEventListener("click", () => answer([...sel]));
      dock.append(box, conf); upd(); return;
    }
    st.chips.forEach(([v, l]) => { const c = el("button", { class: "chip", type: "button" }); c.textContent = l; c.addEventListener("click", () => {
      if (v === "digitar") return rendaManual();
      if (st.key === "renda") S.a.rendaValor = null;
      answer(v);
    }); box.appendChild(c); });
    dock.appendChild(box); return;
  }
  if (S.step === 6) { contactDock(); return; }
  if (S.step === 7) { resultDock(); return; }
  if (S.step === 8) { finalDock(); return; }
}
function composer(ph, type, validate, onSend, extra) {
  const wrap = el("form", { class: "composer", novalidate: "" });
  const inp = el("input", { id: "answer-" + S.step, type: type === "tel" ? "tel" : "text", placeholder: ph, autocomplete: type === "tel" ? "tel-national" : type === "num" ? "off" : "given-name", inputmode: type === "tel" ? "tel" : type === "num" ? "numeric" : "text", "aria-label": ph });
  const btn = el("button", { class: "send", type: "button", "aria-label": "Enviar" }, SETA);
  inp.setAttribute("enterkeyhint", "send");
  const err = el("div", { class: "err", role: "alert" });
  if (type === "tel") inp.addEventListener("input", () => { const d = inp.value.replace(/\D/g, "").slice(0, 11); let o = d; if (d.length > 2) o = "(" + d.slice(0, 2) + ") " + d.slice(2); if (d.length > 7) o = "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7); inp.value = o; });
  if (type === "num") inp.addEventListener("input", () => { const d = inp.value.replace(/\D/g, "").slice(0, 7); inp.value = d ? "R$ " + Number(d).toLocaleString("pt-BR") : ""; });
  wrap.append(inp, btn);
  /* envio que não depende do submit nativo (bloqueado em iframes e alguns navegadores de apps) */
  let enviado = false;
  const go = () => {
    if (busy || enviado) return;
    const m = validate(inp.value);
    if (m) { err.textContent = m; inp.setAttribute("aria-invalid", "true"); inp.focus(); return; }
    enviado = true; btn.disabled = true; onSend(inp.value);
  };
  const sync = () => {
    btn.classList.toggle("vazio", !inp.value.trim());
    if (err.textContent) { err.textContent = ""; inp.removeAttribute("aria-invalid"); }
  };
  inp.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); go(); } });
  inp.addEventListener("input", sync);
  btn.addEventListener("click", e => { e.preventDefault(); go(); });
  wrap.addEventListener("submit", e => { e.preventDefault(); go(); });
  sync();
  if (extra) dock.appendChild(extra);
  dock.append(wrap, err); setTimeout(() => inp.focus({ preventScroll: true }), 50);
}
function rendaManual() {
  dock.innerHTML = ""; const h = el("div", { class: "hint" }); h.textContent = "Renda familiar bruta por mês, somando quem compra junto.";
  dock.appendChild(h);
  composer("R$ 0", "num", v => { const n = Number(v.replace(/\D/g, "")); return n >= 500 ? null : "Informe um valor mensal, por exemplo R$ 6.500."; }, v => { const n = Number(v.replace(/\D/g, "")); S.a.rendaValor = n; answer(D.faixaDaRenda(n).id); });
}
function contactDock() {
  const c = el("label", { class: "consent" }); const cb = el("input", { type: "checkbox", id: "consent" });
  const sp = el("span", {}, 'Aceito a <a href="' + esc(CFG.POLITICA_URL || "#") + '" target="_blank" rel="noopener">Política de Privacidade</a> e o contato da Engelux sobre esta simulação.');
  c.append(cb, sp);
  composer("(11) 90000-0000", "tel", v => { const d = v.replace(/\D/g, ""); if (d.length !== 11 || d[2] !== "9") return "Confira o número: são 11 dígitos com DDD, como (11) 98765-4321."; if (!cb.checked) return "Marque o aceite para continuar."; return null; },
    v => { S.a.whats = v; S.a.consent = new Date().toISOString(); you(v.replace(/(\(\d{2}\) 9)\d{4}-\d{2}(\d{2})/, "$1••••-••$2")); enviar("contato").catch(() => {}); afterContact(); }, c);
}
function resultDock() {
  dock.innerHTML = ""; const b = el("div", { class: "chips" });
  [["Mudar a região", () => goTo(4)], ["Mudar as prioridades", () => goTo(5)]].forEach(([l, f]) => { const c = el("button", { class: "chip", type: "button" }); c.textContent = l; c.addEventListener("click", f); b.appendChild(c); });
  dock.appendChild(b);
}
function finalDock() {
  dock.innerHTML = ""; const b = el("div", { class: "chips" }); const top = S.chosen;
  const a = el("a", { class: "chip", href: top.url, target: "_blank", rel: "noopener" }); a.textContent = "Ver página do " + top.nome.split(" ")[0]; b.appendChild(a);
  if (EMB.embed) { const v = el("button", { class: "chip", type: "button" }); v.textContent = "Voltar para a página"; v.addEventListener("click", () => EMB.onClose && EMB.onClose()); b.appendChild(v); }
  else { const v = el("a", { class: "chip", href: "../" }); v.textContent = "Voltar para a página"; b.appendChild(v); }
  [["Ver as outras opções", () => { S.step = 7; S.chosen = null; showResult(true); }]].forEach(([l, f]) => { const c = el("button", { class: "chip", type: "button" }); c.textContent = l; c.addEventListener("click", f); b.appendChild(c); });
  dock.appendChild(b);
}

/* ---------- LEAD ---------- */
function enviar(etapa) {
  const R = calcular(S.a);
  const body = {
    lead_id: S.leadId, etapa, origem: (CFG.ORIGEM || "LP Saia do Aluguel") + " · chat", formato: "chat",
    nome: S.a.nome, whatsapp: (S.a.whats || "").replace(/\D/g, ""),
    renda_familiar: S.a.rendaValor || null, renda_faixa: FAIXAS.find(f => f.id === S.a.renda).nome,
    aluguel_faixa: STEPS[2].label(S.a.aluguel), moradores: S.a.mora, regiao: STEPS[4].label(S.a.regiao),
    prioridades: (S.a.prios || []).map(k => PRIOS.find(p => p[0] === k)[1]),
    sugestoes: R.top.map(r => ({ empreendimento: r.p.nome, aderencia: r.atend + "/" + r.pedidos })),
    empreendimento_escolhido: S.chosen ? S.chosen.nome : null,
    consentimento_em: S.a.consent || null, pagina: location.href.split("#")[0], enviado_em: new Date().toISOString()
  };
  track("sda_lead", { etapa, formato: "chat", faixa: body.renda_faixa, empreendimento: body.empreendimento_escolhido });
  if (!CFG.LEAD_ENDPOINT) { console.info("[Saia do Aluguel] LEAD_ENDPOINT vazio: lead não enviado.", body); return Promise.resolve(true); }
  return fetch(CFG.LEAD_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).then(r => { if (!r.ok) throw new Error(r.status); return true; });
}

/* ---------- FLUXO ---------- */
async function ask(replay = false) { busy = true; setHeader(); dock.innerHTML = ""; await STEPS[S.step].ask(replay); busy = false; setHeader(); renderDock(); updateSide(); }
async function answer(v) {
  if (busy) return; busy = true; dock.innerHTML = "";
  const st = STEPS[S.step]; S.a[st.key] = v; you(st.label(v), S.step);
  await st.after(); S.step++; busy = false;
  if (S.step <= 5) return ask();
  return askContact();
}
async function askContact() {
  S.step = 6; busy = true; setHeader(); updateSide();
  const R = calcular(S.a); const t = R.top[0]; const full = t && t.atend === t.pedidos;
  await bot("Pronto, " + nomeOk() + "! Encontrei " + (R.top.length === 1 ? "1 opção" : R.top.length + " opções") + " para você" + (full ? " — e uma atende tudo o que você pediu." : ". A que mais combina atende " + t.atend + " de " + t.pedidos + " pontos."));
  addRow(el("div", { class: "teaser" }, '<img alt="" src="' + IMG(t.p.id) + '"><div><b>' + R.top.length + (R.top.length === 1 ? " opção" : " opções") + "</b><span>1 com " + t.atend + " de " + t.pedidos + " pontos</span></div>"));
  await bot("Me passa seu WhatsApp? Eu te mostro tudo aqui, e um consultor Engelux continua a conversa por lá.");
  busy = false; setHeader(); renderDock();
}
async function afterContact() { dock.innerHTML = ""; return showResult(); }
async function showResult(again = false) {
  S.step = 7; busy = true; setHeader(); dock.innerHTML = "";
  const R = calcular(S.a); S.R = R; const wide = !!side && matchMedia("(min-width: 981px)").matches;
  if (R.aviso) note(R.aviso);
  if (wide) { await bot((again ? "De volta às opções. " : "") + "Ao lado está o que mais combina com você, " + nomeOk() + ". Toque em \"Quero este\" para um consultor continuar pelo WhatsApp."); }
  else {
    await bot("Este é o que mais combina com você, " + nomeOk() + ":"); addRow(mainCard(R.top[0]));
    if (R.top.length > 1) { await bot("Também podem te interessar:", 300); addRow(altsRow(R.top.slice(1))); }
    note("Referência de compatibilidade com o perfil informado. Não é aprovação de crédito nem garantia de compra. Sujeita a análise, condições comerciais e disponibilidade.");
  }
  track("sda_chat_result", { empreendimento: R.top[0] && R.top[0].p.nome });
  busy = false; setHeader(); updateSide(); renderDock();
}
async function choose(r) {
  if (busy) return; S.chosen = r.p; you("Quero conhecer o " + r.p.nome);
  registerInterest();
}
async function registerInterest() {
  S.step = 8; busy = true; setHeader(); dock.innerHTML = ""; const p = S.chosen;
  enviar("escolha").catch(() => {});
  await bot("Feito! Registrei seu interesse no " + p.nome + ".", 300);
  await bot("Um consultor Engelux vai te chamar no WhatsApp já sabendo de tudo que você me contou. Não precisa repetir nada.");
  const s = el("div", { class: "summary" });
  [["Escolhido", p.nome], ["Renda", STEPS[1].label(S.a.renda)], ["Aluguel hoje", STEPS[2].label(S.a.aluguel)], ["Moradores", STEPS[3].label(S.a.mora)], ["Região", STEPS[4].label(S.a.regiao)], ["Prioridades", STEPS[5].label(S.a.prios)]].forEach(([k, v]) => { const d = el("div"); const a = el("span"); a.textContent = k; const b = el("b"); b.textContent = v; d.append(a, b); s.appendChild(d); });
  addRow(s); busy = false; setHeader(); updateSide(); renderDock();
}
function goTo(i) {
  if (busy) return; const keep = { ...S.a }; log.innerHTML = ""; S.step = 0; S.chosen = null;
  for (let k = 0; k < i; k++) replayStatic(k, keep);
  for (const st of STEPS.slice(i)) { if (st.key !== "nome") delete S.a[st.key]; }
  S.step = i; ask(true);
}
function replayStatic(k, keep) {
  const st = STEPS[k];
  const q = { 0: "Pra começar: como você gosta de ser chamado?", 1: "Qual é a renda mensal da família?", 2: "E hoje, quanto vai pro aluguel todo mês?", 3: "Quantas pessoas vão morar no apê?", 4: "E em que região de São Paulo você se imagina morando?", 5: "O que mais pesa na sua escolha?" }[k];
  const b = el("div", { class: "bubble" }); b.textContent = q; b.style.animation = "none"; botRow(b);
  S.a[st.key] = keep[st.key]; if (st.key === "renda") S.a.rendaValor = keep.rendaValor; you(st.label(keep[st.key]), k);
}
function restart() { S.a = {}; S.chosen = null; S.step = 0; S.leadId = uid(); log.innerHTML = ""; ask(); }

/* ---------- CARTÕES ---------- */
function mainCard(r) {
  const c = el("article", { class: "card" });
  const crit = r.crit.map(x => '<li class="' + (x.s === "ok" ? "" : x.s) + '">' + esc(x.t) + "</li>").join("");
  c.innerHTML = '<div class="ph"><img src="' + IMG(r.p.id) + '" alt="Imagem ilustrativa do ' + esc(r.p.nome) + '"><span class="tag">a sua chave nº 1</span></div>' +
    '<div class="body"><div class="meta">' + REG[r.p.reg] + " · " + esc(r.p.bairro) + " · " + esc(r.p.status) + '</div><h3 class="name">' + esc(r.p.nome) + "</h3>" +
    '<div class="score">Atende ' + r.atend + " de " + r.pedidos + ' pontos que você pediu</div><ul class="crit">' + crit + "</ul>" +
    '<div class="price">Preço: tabela vigente no atendimento</div></div>';
  const b = el("button", { class: "btn", type: "button" }, "Quero este " + SETA);
  b.addEventListener("click", () => choose(r)); c.querySelector(".body").appendChild(b); return c;
}
function altsRow(rs) {
  const w = el("div", { class: "alts" });
  rs.forEach(r => {
    const a = el("article", { class: "alt" });
    const why = r.crit.slice(1).filter(x => x.s !== "no").reverse().map(x => x.t).slice(0, 2).join(". ") + ".";
    a.innerHTML = '<img src="' + IMG(r.p.id) + '" alt="Imagem ilustrativa do ' + esc(r.p.nome) + '"><div class="b"><div class="meta">' + REG[r.p.reg] + " · " + esc(r.p.bairro) + '</div><div class="n">' + esc(r.p.nome) + '</div><div class="s">Atende ' + r.atend + " de " + r.pedidos + "</div><p>" + esc(why) + "</p></div>";
    const b = el("button", { type: "button" }); b.textContent = "Quero este →"; b.addEventListener("click", () => choose(r)); a.querySelector(".b").appendChild(b); w.appendChild(a);
  });
  return w;
}

/* ---------- PAINEL LATERAL (desktop) ---------- */
function updateSide() {
  if (!side) return;
  if ((S.step >= 7 && S.R && !S.chosen) || S.step === 8) return sideResult();
  const has = S.a.renda && S.a.renda !== "digitar";
  const L = has ? D.elegiveis(S.a.renda).list : P;
  let count = L.length, legend = has ? "empreendimentos podem combinar com você" : "empreendimentos no portfólio hoje";
  if (S.a.prios !== undefined && S.step >= 6) { count = calcular(S.a).top.length; legend = "opções prontas para você"; }
  const facts = [["Renda", S.a.renda ? STEPS[1].label(S.a.renda) : "—"], ["Aluguel", S.a.aluguel ? STEPS[2].label(S.a.aluguel) : "—"], ["Moradores", S.a.mora ? STEPS[3].label(S.a.mora) : "—"], ["Região", S.a.regiao ? STEPS[4].label(S.a.regiao) : "—"], ["Prioridades", S.a.prios ? STEPS[5].label(S.a.prios) : "—"]];
  const top = (S.step >= 6 && S.a.prios !== undefined) ? calcular(S.a).top.map(r => r.p) : null;
  const src = top || L;
  const zones = ["Norte", "Oeste", "Centro", "Leste", "Sul"].map(z => { const ps = src.filter(p => p.reg === z); return '<div class="' + (ps.length ? "" : "zero") + (S.a.regiao === z ? " sel" : "") + '"><b>' + ps.length + "</b><strong>" + REG[z] + "</strong><span>" + (ps.map(p => esc(p.nome.split(" ")[0])).join(" · ") || "—") + "</span></div>"; }).join("");
  side.innerHTML = '<section class="profile"><div class="eyebrow">Seu perfil até agora</div><div class="big"><b>' + count + "</b><i>" + legend + '</i></div><div class="facts">' + facts.map(([k, v]) => "<div><small>" + k + '</small><strong class="' + (v === "—" ? "empty" : "") + '">' + esc(v) + "</strong></div>").join("") + '</div><div class="pfoot">O número muda a cada resposta. Nada é enviado antes de você informar o WhatsApp.</div></section>' +
    '<section class="regions"><h2>' + (top ? "As melhores para o seu perfil" : has ? "Onde estão as opções da sua faixa" : "Onde estão os empreendimentos") + '</h2><div class="rgrid">' + zones + '</div><div class="rnote">Portfólio publicado em engelux.com.br.</div></section>';
  renderCalc();
}
function sideResult() {
  if (!side) return;
  const R = S.R || calcular(S.a); side.innerHTML = "";
  side.appendChild(el("div", { class: "rtitle" }, "<b>O que mais combina</b><i>com você.</i>"));
  const w = el("div", { class: "rwrap" }); const mc = mainCard(R.top[0]);
  if (S.step === 8 && S.chosen) { const b = mc.querySelector(".btn"); const mesmo = S.chosen.id === R.top[0].p.id; b.disabled = mesmo; b.innerHTML = mesmo ? "Interesse registrado ✓" : "Quero este " + SETA; }
  w.appendChild(mc); const col = el("div", { class: "rcol" });
  if (R.top.length > 1) { const h = el("h2"); h.textContent = "Também podem te interessar"; col.appendChild(h); col.appendChild(altsRow(R.top.slice(1))); }
  const n = el("div", { class: "rnote" }); n.textContent = "Referência de compatibilidade com o perfil informado. Não é aprovação de crédito nem garantia de compra. Sujeita a análise de crédito, condições comerciais e disponibilidade."; col.appendChild(n);
  w.appendChild(col); side.appendChild(w); renderCalc();
}

/* ---------- PAINEL DE TESTE (?teste=1) ---------- */
function renderCalc() {
  if (!TESTE || !$("#calc")) return;
  const ready = S.a.renda && S.a.regiao && S.a.mora && S.a.prios !== undefined;
  const tb = $("#calc");
  if (!ready) { tb.innerHTML = '<tr><td style="white-space:normal">Responda renda, moradores, região e prioridades para ver a pontuação.</td></tr>'; return; }
  const R = calcular(S.a); const top = R.top.map(r => r.p.id);
  tb.innerHTML = "<tr><th>#</th><th>Empreendimento</th><th>Região</th><th>Elegível</th><th>Pontos</th><th>Aderência</th><th>A partir de (ref.)</th></tr>" +
    R.rows.slice().sort((x, y) => (y.ok - x.ok) || (y.pts - x.pts)).map(r => { const i = top.indexOf(r.p.id); return '<tr class="' + (!r.ok ? "out" : i >= 0 ? "top" : "") + '"><td>' + (i >= 0 ? i + 1 : "") + "</td><td>" + esc(r.p.nome) + "</td><td>" + REG[r.p.reg] + "</td><td>" + (r.ok ? "sim" : esc(r.motivo)) + "</td><td>" + (r.ok ? r.pts : "—") + "</td><td>" + (r.ok ? r.atend + " de " + r.pedidos : "—") + "</td><td>" + brl(r.p.preco) + "</td></tr>"; }).join("");
}
function openTest() { renderCalc(); $("#drawer").hidden = false; $("#closeTest").focus(); }
if ($("#drawer")) {
$("#openTest").addEventListener("click", openTest);
$("#closeTest").addEventListener("click", () => { $("#drawer").hidden = true; });
$("#drawer").addEventListener("click", e => { if (e.target.id === "drawer") $("#drawer").hidden = true; });
document.addEventListener("keydown", e => { if (e.key === "Escape") $("#drawer").hidden = true; });
$("#restart").addEventListener("click", () => { $("#drawer").hidden = true; restart(); });
$("#fillCamila").addEventListener("click", () => { $("#drawer").hidden = true; S.a = { nome: "Camila", renda: "f2", aluguel: "a3", mora: 2, regiao: "Centro", prios: ["metro", "vaga"] }; log.innerHTML = ""; for (let k = 0; k < 6; k++) replayStatic(k, { ...S.a }); S.chosen = null; askContact(); });
}
$("#back").addEventListener("click", () => { if (busy || S.step === 0) return; goTo(Math.min(S.step, 6) - 1); });
addEventListener("resize", () => { if (S.step === 7) updateSide(); });

if (EMB.embed) {
  let started = false; window.SDA_CHAT_START = () => { if (!started) { started = true; ask(); } };
  /* se o painel já foi aberto antes deste script carregar (ex.: link com #chat), começa agora */
  const cb = document.getElementById("chatbox"); if (cb && !cb.hidden) window.SDA_CHAT_START();
}
else ask();
})();
