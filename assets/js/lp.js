/* Saia do Aluguel · Engelux — comportamento da LP */
(function () {
  "use strict";
  var CFG = window.SDA_CONFIG || {};
  var D = window.SDA_DATA;
  window.dataLayer = window.dataLayer || [];

  /* ---------- utilidades ---------- */
  function track(ev, extra) { var o = { event: ev }; for (var k in extra) o[k] = extra[k]; window.dataLayer.push(o); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function brl(n) { return "R$ " + Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 0 }); }
  function fmtMoney(s) { var d = digits(s).replace(/^0+/, "").slice(0, 7); return d ? Number(d).toLocaleString("pt-BR") : ""; }
  function fmtTel(s) {
    var d = digits(s).slice(0, 11), o = d;
    if (d.length > 2) o = "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length > 7) o = "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    return o;
  }
  function imgEmp(id) { return window.SDA_IMG_URL ? window.SDA_IMG_URL(id) : "assets/img/emp/" + id + ".jpg"; }
  function uid() { try { return crypto.randomUUID(); } catch (e) { return "sda-" + Date.now() + "-" + Math.random().toString(16).slice(2); } }
  function reduced() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* ---------- GTM (opcional) ---------- */
  if (CFG.GTM_ID) {
    (function (w, d, s, l, i) { w[l] = w[l] || []; w[l].push({ "gtm.start": new Date().getTime(), event: "gtm.js" }); var f = d.getElementsByTagName(s)[0], j = d.createElement(s); j.async = true; j.src = "https://www.googletagmanager.com/gtm.js?id=" + i; f.parentNode.insertBefore(j, f); })(window, document, "script", "dataLayer", CFG.GTM_ID);
  }

  /* ---------- links da configuração ---------- */
  document.querySelectorAll("[data-fone]").forEach(function (a) { if (CFG.TELEFONE_LINK) a.href = CFG.TELEFONE_LINK; if (CFG.TELEFONE) a.textContent = CFG.TELEFONE; });
  document.querySelectorAll("[data-politica]").forEach(function (a) { if (CFG.POLITICA_URL) a.href = CFG.POLITICA_URL; });
  document.querySelectorAll("[data-site]").forEach(function (a) { if (CFG.SITE_ENGELUX) a.href = CFG.SITE_ENGELUX; });

  /* ---------- UTMs ---------- */
  var UTM = {};
  try {
    var qs = new URLSearchParams(location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"].forEach(function (k) { if (qs.get(k)) UTM[k] = qs.get(k); });
    if (Object.keys(UTM).length) sessionStorage.setItem("sda_utm", JSON.stringify(UTM));
    else UTM = JSON.parse(sessionStorage.getItem("sda_utm") || "{}");
  } catch (e) { UTM = {}; }

  /* ---------- estado único do formulário (hero e modal mostram o mesmo) ---------- */
  var S = { step: 1, renda: "", aluguel: "", nome: "", whats: "", aceite: false, escolha: null, erros: {}, enviando: false, erroEnvio: "", leadId: uid(), iniciado: false, formato: "hero", aceiteEm: null };
  var slots = [document.getElementById("form-hero"), document.getElementById("form-modal")];

  function valor(campo) { return Number(digits(S[campo]) || 0); }
  function opcoes() {
    var fx = D.faixaDaRenda(valor("renda"));
    var r = D.elegiveis(fx.id);
    return { faixa: fx, list: D.porPreco(r.list).slice(0, 3), aviso: r.aviso };
  }

  function topo(n, voltar) {
    var barra = [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? "on" : "") + '"></i>'; }).join("");
    return '<div class="f-topo"><div class="f-ini"><i class="f-furo" aria-hidden="true"></i>' +
      (voltar ? '<button class="f-voltar" type="button" data-voltar>← Voltar</button>' : "") +
      '</div><p class="f-etapa">etapa ' + n + ' de 3</p></div><div class="f-barra" aria-hidden="true">' + barra + "</div>";
  }
  function campo(id, nome, rotulo, prefixo, ph, modo, auto) {
    var e = S.erros[nome];
    return '<div class="campo' + (e ? " erro" : "") + '"><label for="' + id + '">' + rotulo + '</label>' +
      '<div class="entrada">' + (prefixo ? "<b aria-hidden=\"true\">" + prefixo + "</b>" : "") +
      '<input id="' + id + '" name="' + nome + '" inputmode="' + modo + '" autocomplete="' + auto + '" placeholder="' + ph + '" value="' + esc(S[nome]) + '"' +
      (e ? ' aria-invalid="true" aria-describedby="' + id + '-m"' : "") + "></div>" +
      (e ? '<p class="msg" id="' + id + '-m">' + e + "</p>" : "") + "</div>";
  }
  function alerta() {
    var n = Object.keys(S.erros).length;
    if (!n) return "";
    return '<p class="f-alerta" role="alert">' + (n === 1 ? "Falta 1 informação para continuar." : "Faltam " + n + " informações para continuar.") + "</p>";
  }
  function seta() { return '<svg class="ic" aria-hidden="true"><use href="#i-seta"/></svg>'; }

  function html(fmt) {
    var p = fmt + "-";
    if (S.step === 1) {
      return '<form class="form-card" novalidate data-etapa="1">' + topo(1, false) +
        '<h2 class="f-tit" tabindex="-1">SEU PERFIL</h2><p class="f-desc">Usamos renda e aluguel só para montar sua referência.</p>' + alerta() +
        campo(p + "renda", "renda", "Renda familiar mensal", "R$", "0", "numeric", "off") +
        campo(p + "aluguel", "aluguel", "Aluguel atual", "R$", "0", "numeric", "off") +
        '<button class="btn btn-flo" type="submit">Continuar ' + seta() + "</button>" +
        '<p class="f-nota">Simulação de referência. Não é aprovação de crédito.</p>' +
        '<p class="f-conversar">Prefere conversar? <a href="chat/" data-chat>Descubra em 6 perguntas →</a></p></form>';
    }
    if (S.step === 2) {
      var ea = S.erros.aceite;
      return '<form class="form-card" novalidate data-etapa="2">' + topo(2, true) +
        '<h2 class="f-tit" tabindex="-1">SEU CONTATO</h2><p class="f-desc">Você vê o resultado na hora, e um corretor Engelux fala com você pelo WhatsApp.</p>' + alerta() +
        campo(p + "nome", "nome", "Seu nome", "", "Como prefere ser chamado(a)", "text", "given-name") +
        campo(p + "whats", "whats", "WhatsApp", "", "(11) 90000-0000", "tel", "tel-national") +
        '<label class="aceite' + (ea ? " erro" : "") + '"><input type="checkbox" name="aceite"' + (S.aceite ? " checked" : "") + (ea ? ' aria-invalid="true"' : "") + '><span>Aceito a <a href="' + esc(CFG.POLITICA_URL || "#") + '" target="_blank" rel="noopener">Política de Privacidade</a> e o contato da Engelux sobre esta simulação.</span></label>' +
        (ea ? '<p class="msg f-erroenvio">' + ea + "</p>" : "") +
        '<button class="btn btn-flo" type="submit">Ver minhas opções ' + seta() + "</button>" +
        '<p class="f-nota">Sujeita a análise de crédito, condições comerciais e disponibilidade.</p></form>';
    }
    if (S.step === 3) {
      var o = opcoes();
      if (!S.escolha || !o.list.some(function (x) { return x.id === S.escolha; })) S.escolha = o.list.length ? o.list[0].id : null;
      var ano = valor("aluguel") * 12;
      var ops = o.list.map(function (x, i) {
        var sel = x.id === S.escolha;
        return '<label class="op' + (sel ? " sel" : "") + '"><input type="radio" name="' + p + 'escolha" value="' + x.id + '"' + (sel ? " checked" : "") + '>' +
          '<img src="' + imgEmp(x.id) + '" width="64" height="64" alt="">' +
          '<span class="op-t"><b>' + esc(x.nome) + "</b><span>" + esc(x.bairro) + " · " + D.REG[x.reg] + "</span><span>" + D.dormTxt(x) + " · " + esc(x.status) + "</span></span>" +
          '<span class="op-r" aria-hidden="true"></span></label>';
      }).join("");
      return '<form class="form-card" novalidate data-etapa="3">' + topo(3, true) +
        '<h2 class="f-tit" tabindex="-1">SUA CHAVE</h2><p class="f-desc">Veja quanto o aluguel leva por ano e o que cabe na sua faixa.</p>' +
        '<div class="f-conta"><small>Seu aluguel em 1 ano</small><strong>' + brl(ano) + "</strong><span>" + brl(valor("aluguel")) + " × 12 meses, com o valor que você informou</span></div>" +
        '<fieldset style="border:0;margin:0;padding:0;display:grid;gap:10px"><legend class="f-rot">Da sua faixa, escolha sua chave:</legend><div class="f-opcoes">' + ops + "</div></fieldset>" +
        (o.aviso ? '<p class="f-aviso">' + esc(o.aviso) + "</p>" : "") +
        (S.erroEnvio ? '<p class="f-erroenvio" role="alert">' + esc(S.erroEnvio) + "</p>" : "") +
        '<button class="btn btn-flo" type="submit"' + (S.enviando ? " disabled" : "") + ">" + (S.enviando ? "Enviando…" : "Quero conhecer esta " + seta()) + "</button>" +
        '<p class="f-nota">Simulação de referência, sujeita a análise de crédito, condições comerciais e disponibilidade.</p></form>';
    }
    // enviado
    var esc1 = D.P.filter(function (x) { return x.id === S.escolha; })[0];
    return '<div class="form-card" data-etapa="enviado"><div class="f-topo"><div class="f-ini"><i class="f-furo" aria-hidden="true"></i></div><p class="f-pronto">pronto!</p></div>' +
      '<div class="f-barra" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i></div>' +
      '<h2 class="f-tit" tabindex="-1">INTERESSE REGISTRADO</h2>' +
      '<p class="f-desc">' + esc(S.nome.split(" ")[0] || "Tudo certo") + ", um corretor Engelux vai chamar você no WhatsApp " + esc(S.whats) + " com as opções da sua faixa. Ele já recebe sua renda, seu aluguel e sua escolha.</p>" +
      (esc1 ? '<p class="f-rot">Sua escolha:</p><div class="op sel" style="cursor:default"><img src="' + imgEmp(esc1.id) + '" width="64" height="64" alt=""><span class="op-t"><b>' + esc(esc1.nome) + "</b><span>" + esc(esc1.bairro) + " · " + D.REG[esc1.reg] + '</span></span><span class="op-r" aria-hidden="true"></span></div>' : "") +
      (esc1 ? '<a class="btn btn-flo" href="' + esc1.url + '" target="_blank" rel="noopener">Conhecer o ' + esc(esc1.nome.split(" ")[0]) + " no site " + seta() + "</a>" : "") +
      '<p class="f-nota">Fique de olho no WhatsApp. Se preferir, ligue para a Engelux: <a href="' + esc(CFG.TELEFONE_LINK || "#") + '">' + esc(CFG.TELEFONE || "") + "</a>.</p>" +
      '<p class="f-conversar"><a href="#" data-refazer>Refazer a simulação</a></p></div>';
  }

  var passoAnt = null;
  function ordem(p) { return p === "enviado" ? 4 : p; }
  function render(focoEm) {
    var ant = passoAnt, mudou = ant !== null && ant !== S.step;
    passoAnt = S.step;
    slots.forEach(function (s) {
      if (!s) return;
      s.innerHTML = html(s.getAttribute("data-formato"));
      if (mudou && window.SDA_MOTION) window.SDA_MOTION.passo(s, ordem(S.step) > ordem(ant) ? "prox" : "volta", S.step);
    });
    if (focoEm) {
      var t = focoEm.querySelector(".f-tit");
      if (t) t.focus({ preventScroll: true });
      var card = focoEm.querySelector(".form-card");
      if (card && focoEm.id === "form-hero") {
        var r = card.getBoundingClientRect();
        var livre = 0, nv = document.getElementById("topo");
        if (nv && getComputedStyle(nv).position === "sticky") { var nr = nv.getBoundingClientRect(); if (nr.bottom > 0) livre = nr.bottom; }
        if (r.top < livre + 8 || r.top > window.innerHeight * 0.6) card.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
      }
    }
  }

  /* ---------- validação ---------- */
  function validar1() {
    var e = {};
    if (valor("renda") < 500) e.renda = "Informe a renda familiar mensal.";
    if (valor("aluguel") < 100) e.aluguel = "Informe o aluguel que você paga por mês.";
    return e;
  }
  function validar2() {
    var e = {};
    if (S.nome.trim().replace(/[^A-Za-zÀ-ÿ]/g, "").length < 2) e.nome = "Informe seu nome.";
    var d = digits(S.whats);
    if (d.length !== 11 || d.charAt(2) !== "9") e.whats = "Confira o número: DDD + 9 dígitos.";
    if (!S.aceite) e.aceite = "Para ver suas opções, aceite a Política de Privacidade.";
    return e;
  }

  /* ---------- envio do lead ---------- */
  function payload(etapa) {
    var o = S.step >= 3 || etapa === "escolha" ? opcoes() : opcoes();
    var esc1 = D.P.filter(function (x) { return x.id === S.escolha; })[0];
    return {
      lead_id: S.leadId,
      etapa: etapa,
      origem: CFG.ORIGEM || "LP Saia do Aluguel",
      formato: S.formato,
      nome: S.nome.trim(),
      whatsapp: digits(S.whats),
      renda_familiar: valor("renda"),
      aluguel_mensal: valor("aluguel"),
      aluguel_ano: valor("aluguel") * 12,
      faixa: o.faixa.nome,
      opcoes_exibidas: o.list.map(function (x) { return x.nome; }),
      empreendimento_escolhido: etapa === "escolha" && esc1 ? esc1.nome : null,
      consentimento_em: S.aceiteEm,
      pagina: location.href.split("#")[0],
      utm: UTM,
      enviado_em: new Date().toISOString()
    };
  }
  function enviar(etapa) {
    var body = payload(etapa);
    track("sda_lead", { etapa: etapa, faixa: body.faixa, formato: S.formato, empreendimento: body.empreendimento_escolhido });
    if (!CFG.LEAD_ENDPOINT) {
      if (window.console) console.info("[Saia do Aluguel] LEAD_ENDPOINT vazio: lead não enviado.", body);
      return Promise.resolve(true);
    }
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    return fetch(CFG.LEAD_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined, keepalive: true })
      .then(function (r) { if (timer) clearTimeout(timer); if (!r.ok) throw new Error("HTTP " + r.status); return true; });
  }

  /* ---------- eventos dos formulários ---------- */
  slots.forEach(function (slot) {
    if (!slot) return;
    slot.addEventListener("input", function (ev) {
      var t = ev.target, n = t.name;
      if (!n) return;
      if (!S.iniciado) { S.iniciado = true; track("sda_form_start", { formato: slot.getAttribute("data-formato") }); }
      if (n === "renda" || n === "aluguel") { var f = fmtMoney(t.value); t.value = f; S[n] = f; if (n === "aluguel" && f) contaAluguel(f, false); }
      else if (n === "whats") { var w = fmtTel(t.value); t.value = w; S.whats = w; }
      else if (n === "nome") { S.nome = t.value; }
      // sincroniza o outro formulário sem perder o foco deste
      slots.forEach(function (o) { if (o && o !== slot) { var i = o.querySelector('[name="' + n + '"]'); if (i && i.type !== "checkbox") i.value = t.value; } });
    });
    slot.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t.name === "aceite") { S.aceite = t.checked; S.aceiteEm = t.checked ? new Date().toISOString() : null; slots.forEach(function (o) { var i = o && o.querySelector('[name="aceite"]'); if (i) i.checked = t.checked; }); }
      if (t.type === "radio") { S.escolha = t.value; S.erroEnvio = ""; render(); if (window.SDA_MOTION) slots.forEach(function (o) { if (o) window.SDA_MOTION.escolha(o); }); var i = slot.querySelector('input[value="' + t.value + '"]'); if (i) i.focus(); }
    });
    slot.addEventListener("click", function (ev) {
      var v = ev.target.closest("[data-voltar]");
      if (v) { S.step = Math.max(1, S.step - 1); S.erros = {}; S.erroEnvio = ""; render(slot); return; }
      var rf = ev.target.closest("[data-refazer]");
      if (rf) { ev.preventDefault(); var keep = { nome: S.nome, whats: S.whats, aceite: S.aceite, aceiteEm: S.aceiteEm }; S.step = 1; S.renda = ""; S.aluguel = ""; S.escolha = null; S.erros = {}; S.leadId = uid(); for (var k in keep) S[k] = keep[k]; render(slot); return; }

    });
    slot.addEventListener("submit", function (ev) {
      ev.preventDefault();
      S.formato = slot.getAttribute("data-formato");
      if (S.step === 1) {
        S.erros = validar1();
        if (Object.keys(S.erros).length) { render(); focoErro(slot); if (window.SDA_MOTION) window.SDA_MOTION.erro(slot); return; }
        S.step = 2; track("sda_form_step", { step: 1, formato: S.formato, faixa: opcoes().faixa.nome }); render(slot); return;
      }
      if (S.step === 2) {
        S.erros = validar2();
        if (Object.keys(S.erros).length) { render(); focoErro(slot); if (window.SDA_MOTION) window.SDA_MOTION.erro(slot); return; }
        S.step = 3; track("sda_form_step", { step: 2, formato: S.formato });
        enviar("contato").catch(function () { /* parcial: segue para a etapa 3 e tenta de novo no envio final */ });
        render(slot); return;
      }
      if (S.step === 3 && !S.enviando) {
        S.enviando = true; S.erroEnvio = ""; render();
        enviar("escolha").then(function () {
          S.enviando = false; S.step = "enviado"; track("sda_form_step", { step: 3, formato: S.formato }); render(slot);
        }).catch(function () {
          S.enviando = false; S.erroEnvio = "Não conseguimos enviar agora. Confira sua conexão e tente de novo."; render(slot);
        });
      }
    });
  });
  function focoErro(slot) {
    var i = slot.querySelector('[aria-invalid="true"]');
    if (i) i.focus();
  }

  render();

  /* ---------- modal ---------- */
  var modal = document.getElementById("modal");
  function abrirModal(cta) {
    track("sda_cta_click", { cta: cta });
    if (!modal) return;
    if (typeof modal.showModal === "function") { if (!modal.open) modal.showModal(); }
    else { modal.setAttribute("open", ""); }
    document.documentElement.style.overflow = "hidden";
    track("sda_modal_open", { cta: cta });
    var t = modal.querySelector(".f-tit"); if (t) t.focus({ preventScroll: true });
    setBarra(false);
  }
  var saindo = false;
  function fecharModal() {
    if (!modal || !modal.open || saindo) return;
    var fim = function () { saindo = false; modal.classList.remove("saindo"); if (typeof modal.close === "function") modal.close(); else modal.removeAttribute("open"); };
    if (reduced()) { fim(); return; }
    saindo = true; modal.classList.add("saindo"); setTimeout(fim, 190);
  }
  if (modal) {
    modal.addEventListener("cancel", function (ev) { ev.preventDefault(); fecharModal(); });
    modal.addEventListener("close", function () { document.documentElement.style.overflow = ""; atualizaBarra(); });
    modal.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-fechar]")) { fecharModal(); return; }
      if (ev.target === modal || ev.target.classList.contains("modal-in")) fecharModal();
    });
  }
  document.querySelectorAll("[data-abrir-form]").forEach(function (b) {
    b.addEventListener("click", function () { abrirModal(b.getAttribute("data-cta")); });
  });

  /* ---------- barra fixa (mobile) ---------- */
  var barra = document.getElementById("barra");
  var heroVisivel = true, finalVisivel = false;
  function atualizaBarra() {
    if (!barra) return;
    var mobile = window.matchMedia("(max-width: 820px)").matches;
    var heroNaTela = heroVisivel && !document.documentElement.classList.contains("hero-coberto");
    setBarra(mobile && !heroNaTela && !finalVisivel && !(modal && modal.open) && !(typeof chatAberto !== "undefined" && chatAberto));
  }
  window.SDA_ATUALIZA_BARRA = function () { atualizaBarra(); };
  function setBarra(v) {
    if (!barra) return;
    if (barra.hidden && !v) return;
    barra.hidden = false;
    barra.classList.toggle("fora", !v);
    barra.inert = !v;
    barra.setAttribute("aria-hidden", String(!v));
  }
  if ("IntersectionObserver" in window) {
    var heroSlot = document.getElementById("form-hero");
    var fim = document.querySelector(".final");
    new IntersectionObserver(function (es) { var e = es[0]; heroVisivel = e.isIntersecting || e.boundingClientRect.top > 0; atualizaBarra(); }, { threshold: 0 }).observe(heroSlot);
    if (fim) new IntersectionObserver(function (es) { finalVisivel = es[0].isIntersecting; atualizaBarra(); }, { threshold: 0.2 }).observe(fim);
  }
  window.addEventListener("resize", atualizaBarra);


  /* ---------- chat dentro da LP ---------- */
  var chatbox = document.getElementById("chatbox");
  var launch = document.querySelector(".chat-launch");
  var chatAberto = false, chatOrigem = null;
  function mobileQ() { return window.matchMedia("(max-width: 820px)").matches; }
  function abrirChat(origem) {
    if (!chatbox || chatAberto) return;
    chatAberto = true; chatOrigem = document.activeElement;
    if (modal && modal.open) fecharModal();
    chatbox.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { chatbox.classList.add("aberto"); }); });
    if (launch) { launch.classList.add("escondido"); launch.setAttribute("aria-expanded", "true"); }
    if (mobileQ()) document.documentElement.style.overflow = "hidden";
    setBarra(false);
    if (window.SDA_CHAT_START) window.SDA_CHAT_START();
    track("sda_chat_open", { origem: origem || "link" });
    setTimeout(function () { var f = chatbox.querySelector("#dock input, #dock button"); if (f) f.focus({ preventScroll: true }); }, 700);
  }
  function fecharChat() {
    if (!chatbox || !chatAberto) return;
    chatAberto = false;
    chatbox.classList.remove("aberto");
    setTimeout(function () { if (!chatAberto) chatbox.hidden = true; }, reduced() ? 0 : 300);
    if (launch) { launch.classList.remove("escondido"); launch.setAttribute("aria-expanded", "false"); }
    document.documentElement.style.overflow = "";
    atualizaBarra();
    if (chatOrigem && chatOrigem.focus) chatOrigem.focus({ preventScroll: true });
  }
  window.SDA_FECHAR_CHAT = fecharChat;
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest("[data-chat], [data-abrir-chat]");
    if (a) { ev.preventDefault(); var slot = a.closest(".form-slot"); abrirChat(slot ? slot.getAttribute("data-formato") : (a.hasAttribute("data-abrir-chat") ? "botao-flutuante" : "rodape")); return; }
    if (ev.target.closest("[data-fechar-chat]")) fecharChat();
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && chatAberto) fecharChat(); });
  if (location.hash === "#chat") abrirChat("url");


  /* ---------- header oficial Engelux ---------- */
  var sub = document.querySelector(".eg-sub");
  if (sub) {
    var sb = sub.querySelector("button");
    sb.addEventListener("click", function (e) { e.stopPropagation(); var ab = !sub.classList.contains("aberto"); sub.classList.toggle("aberto", ab); sb.setAttribute("aria-expanded", String(ab)); });
    document.addEventListener("click", function (e) { if (!sub.contains(e.target)) { sub.classList.remove("aberto"); sb.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sub.classList.contains("aberto")) { sub.classList.remove("aberto"); sb.setAttribute("aria-expanded", "false"); sb.focus(); } });
  }
  var egMenu = document.querySelector(".eg-menu"), egDrawer = document.getElementById("eg-drawer");
  if (egMenu && egDrawer) {
    var fecharEg = function () { egDrawer.hidden = true; egMenu.setAttribute("aria-expanded", "false"); document.documentElement.style.overflow = ""; egMenu.focus(); };
    egMenu.addEventListener("click", function () { egDrawer.hidden = false; egMenu.setAttribute("aria-expanded", "true"); document.documentElement.style.overflow = "hidden"; var f = egDrawer.querySelector("[data-eg-fechar]"); if (f) f.focus(); });
    egDrawer.querySelector("[data-eg-fechar]").addEventListener("click", fecharEg);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !egDrawer.hidden) fecharEg(); });
  }

  /* ---------- simulador do cartão "seu aluguel no ano" ---------- */
  var cIn = document.getElementById("conta-aluguel"), cTot = document.querySelector(".conta-total");
  var cEx = document.querySelector(".conta-ex"), cSua = document.querySelector(".conta-sua"), cDica = document.getElementById("conta-dica");
  var cMexeu = false, cBate = 0;
  function contaAluguel(f, doCartao) {
    if (!cTot) return;
    cTot.dataset.vivo = "1";
    var n = Number(digits(f)) || 0;
    if (!doCartao && cIn) cIn.value = f;
    cTot.textContent = brl(n * 12);
    var ex = n === 1800 && !cMexeu;
    if (cEx) cEx.hidden = !ex;
    if (cSua) cSua.hidden = ex;
    if (cDica && cMexeu) cDica.textContent = n === 1800 ? "troque pelo seu valor" : "agora com o seu valor";
    if (!reduced()) { clearTimeout(cBate); cTot.classList.remove("bate"); void cTot.offsetWidth; cTot.classList.add("bate"); cBate = setTimeout(function () { cTot.classList.remove("bate"); }, 650); }
  }
  if (cIn) {
    cIn.addEventListener("input", function () {
      var f = fmtMoney(cIn.value); cIn.value = f;
      if (!cMexeu) { cMexeu = true; track("sda_conta_edit", {}); }
      S.aluguel = f;
      slots.forEach(function (o) { var i = o && o.querySelector('[name="aluguel"]'); if (i) i.value = f; });
      contaAluguel(f, true);
    });
    cIn.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); abrirModal("conta-enter"); } });
    var cEnt = cIn.closest(".conta-ent");
    if (cEnt) cEnt.addEventListener("click", function () { cIn.focus(); });
  }

  /* ---------- FAQ ---------- */
  document.querySelectorAll(".faq-item button").forEach(function (b) {
    b.addEventListener("click", function () {
      var item = b.closest(".faq-item"), r = document.getElementById(b.getAttribute("aria-controls"));
      var abrir = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(abrir));
      item.classList.toggle("aberto", abrir);
      if (window.SDA_MOTION) window.SDA_MOTION.faq(r, abrir); else r.hidden = !abrir;
      if (abrir) track("sda_faq_open", { pergunta: b.textContent.trim() });
    });
  });
})();
