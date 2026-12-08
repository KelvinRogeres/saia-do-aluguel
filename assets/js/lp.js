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
  var S = { step: 1, renda: "", aluguel: "", nome: "", whats: "", aceite: false, escolha: null, erros: {}, enviando: false, erroEnvio: "", leadId: uid(), iniciado: false, formato: "hero", aceiteEm: null, vistos: [], origemInteresse: null };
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
        '<h2 class="f-tit" tabindex="-1">SEU CONTATO</h2><p class="f-desc">Você vê o resultado na hora, e um consultor Engelux fala com você pelo WhatsApp.</p>' + alerta() +
        campo(p + "nome", "nome", "Seu nome", "", "Como prefere ser chamado(a)", "text", "given-name") +
        campo(p + "whats", "whats", "WhatsApp", "", "(11) 90000-0000", "tel", "tel-national") +
        '<label class="aceite' + (ea ? " erro" : "") + '"><input type="checkbox" name="aceite"' + (S.aceite ? " checked" : "") + (ea ? ' aria-invalid="true"' : "") + '><span>Aceito a <a href="' + esc(CFG.POLITICA_URL || "#") + '" target="_blank" rel="noopener">Política de Privacidade</a> e o contato da Engelux sobre esta simulação.</span></label>' +
        (ea ? '<p class="msg f-erroenvio">' + ea + "</p>" : "") +
        '<button class="btn btn-flo" type="submit">Ver minhas opções ' + seta() + "</button>" +
        '<p class="f-nota">Sujeita a análise de crédito, condições comerciais e disponibilidade.</p></form>';
    }
    if (S.step === 3) {
      var o = opcoes();
      var ano = valor("aluguel") * 12;
      var ops = o.list.map(function (x) {
        var mandando = S.enviando && S.escolha === x.id;
        return '<div class="op op-emp" role="listitem" data-ver="' + x.id + '">' +
          '<img src="' + imgEmp(x.id) + '" width="64" height="64" alt="">' +
          '<div class="op-t"><b>' + esc(x.nome) + "</b><span>" + esc(x.bairro) + " · " + D.REG[x.reg] + "</span><span>" + D.dormTxt(x) + " · " + esc(x.status) + "</span>" +
          '<div class="op-acoes"><button type="button" class="op-ver" data-ver="' + x.id + '" aria-label="Ver detalhes do ' + esc(x.nome) + '">Ver detalhes</button>' +
          '<button type="button" class="op-quero" data-quero="' + x.id + '" data-origem="card"' + (S.enviando ? " disabled" : "") + ' aria-label="Quero este: ' + esc(x.nome) + '">' + (mandando ? "Enviando…" : "Quero este") + "</button></div>" +
          "</div></div>";
      }).join("");
      return '<div class="form-card" data-etapa="3">' + topo(3, true) +
        '<h2 class="f-tit" tabindex="-1">SUA CHAVE</h2><p class="f-desc">' + (o.list.length > 1 ? "Estes " + o.list.length + " empreendimentos combinam com o seu perfil." : "Este empreendimento combina com o seu perfil.") + " Veja os detalhes e escolha o que mais te interessa.</p>" +
        '<div class="f-conta"><small>Seu aluguel em 1 ano</small><strong>' + brl(ano) + "</strong><span>" + brl(valor("aluguel")) + " × 12 meses, com o valor que você informou</span></div>" +
        '<div class="f-opcoes" role="list">' + ops + "</div>" +
        (o.aviso ? '<p class="f-aviso">' + esc(o.aviso) + "</p>" : "") +
        (S.erroEnvio ? '<p class="f-erroenvio" role="alert">' + esc(S.erroEnvio) + "</p>" : "") +
        '<p class="f-nota">A parcela não é igual ao aluguel: ela depende da entrada, do prazo, da análise de crédito e das condições de cada empreendimento.</p></div>';
    }
    // enviado
    var esc1 = D.P.filter(function (x) { return x.id === S.escolha; })[0];
    return '<div class="form-card" data-etapa="enviado"><div class="f-topo"><div class="f-ini"><i class="f-furo" aria-hidden="true"></i></div><p class="f-pronto">pronto!</p></div>' +
      '<div class="f-barra" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i></div>' +
      '<h2 class="f-tit" tabindex="-1">INTERESSE REGISTRADO</h2>' +
      '<p class="f-desc">' + esc(S.nome.split(" ")[0] || "Tudo certo") + ", recebemos seu interesse" + (esc1 ? " no <b>" + esc(esc1.nome) + "</b>" : "") + ". Um consultor Engelux vai entrar em contato pelo WhatsApp " + esc(S.whats) + " para tirar suas dúvidas e explicar as condições.</p>" +
      (esc1 ? '<div class="op sel op-fim"><img src="' + imgEmp(esc1.id) + '" width="64" height="64" alt=""><span class="op-t"><b>' + esc(esc1.nome) + "</b><span>" + esc(esc1.bairro) + " · " + D.REG[esc1.reg] + '</span></span><span class="op-r" aria-hidden="true"></span></div>' : "") +
      '<p class="f-nota">O consultor já recebe sua renda, seu aluguel e o empreendimento que você escolheu. Não precisa repetir nada.</p>' +
      (esc1 ? '<p class="f-conversar"><a href="#" data-ver="' + esc1.id + '">Ver os detalhes de novo</a></p>' : "") +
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
      opcoes_exibidas_ids: o.list.map(function (x) { return x.id; }),
      empreendimento_escolhido: etapa === "escolha" && esc1 ? esc1.nome : null,
      empreendimento_id: etapa === "escolha" && esc1 ? esc1.id : null,
      interesse_origem: etapa === "escolha" ? (S.origemInteresse || null) : null,
      detalhes_vistos: S.vistos.slice(),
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
      if (rf) { ev.preventDefault(); var keep = { nome: S.nome, whats: S.whats, aceite: S.aceite, aceiteEm: S.aceiteEm }; S.step = 1; S.renda = ""; S.aluguel = ""; S.escolha = null; S.vistos = []; S.origemInteresse = null; S.erros = {}; S.leadId = uid(); for (var k in keep) S[k] = keep[k]; render(slot); return; }

    });
    slot.addEventListener("submit", function (ev) { ev.preventDefault(); processa(slot); });
    /* Enter e clique no botão não dependem do submit nativo */
    slot.addEventListener("keydown", function (ev) {
      var t = ev.target;
      if (ev.key === "Enter" && t.tagName === "INPUT" && t.type !== "checkbox" && t.type !== "radio" && !ev.isComposing && ev.keyCode !== 229) { ev.preventDefault(); processa(slot); }
    });
    slot.addEventListener("click", function (ev) {
      if (ev.target.closest('button[type="submit"]')) { ev.preventDefault(); processa(slot); }
    });
  });
  function processa(slot) {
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
  }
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

  /* ---------- empreendimento: detalhes em modal + "Quero este" ---------- */
  var emp = document.getElementById("emp-modal"), empIn = document.getElementById("emp-conteudo"), empAtual = null, empGatilho = null;
  function slotAtivo() { return slots.filter(function (o) { return o && o.getAttribute("data-formato") === S.formato; })[0] || slots[0]; }
  function custosTxt(x) {
    return x.pronto
      ? "Além das parcelas do financiamento, a compra costuma envolver entrada e custos de escritura e registro. Os valores variam e o consultor explica tudo antes de qualquer decisão."
      : "Por ser um imóvel " + (x.status === "Lançamento" ? "em lançamento" : "em construção") + ", além das parcelas do financiamento a compra costuma envolver entrada, pagamentos durante a obra e custos de escritura e registro. Os valores variam por empreendimento e o consultor explica tudo antes de qualquer decisão.";
  }
  function empHtml(x) {
    var o = opcoes(), fatos = [];
    fatos.push(["Plantas", D.dormTxt(x) + (x.suite ? ", com suíte" : "")]);
    fatos.push(["Fase da obra", x.status]);
    fatos.push(["Localização", x.bairro + " · " + D.REG[x.reg]]);
    if (x.metro) fatos.push(["Metrô", x.metro]);
    if (x.vaga) fatos.push(["Vaga", "Unidades com vaga de garagem"]);
    if (x.lazer) fatos.push(["Lazer", "Área de lazer no condomínio"]);
    var selos = (x.selos || []).filter(function (s) { return s !== "MERCADO"; }).map(function (s) { return s === "HIS2" ? "HIS-2" : s; });
    if (selos.length) fatos.push(["Faixas de renda", selos.join(" e ")]);
    var porque = o.aviso ? esc(o.aviso) : "Combina com a faixa de renda que você informou" + (o.faixa.nome !== "sem selo" ? " (" + esc(o.faixa.nome) + ")" : "") + ".";
    var mandando = S.enviando && S.escolha === x.id;
    return '<button class="emp-fechar" type="button" data-fechar-emp aria-label="Fechar detalhes"><svg class="ic"><use href="#i-x"/></svg></button>' +
      '<div class="emp-topo"><img class="emp-foto" src="' + imgEmp(x.id) + '" width="318" height="188" alt="Imagem ilustrativa do ' + esc(x.nome) + '">' +
      '<div class="emp-cab"><span class="emp-status">' + esc(x.status) + '</span><h2 class="emp-nome" id="emp-tit">' + esc(x.nome) + '</h2><p class="emp-loc">' + esc(x.bairro) + " · " + D.REG[x.reg] + "</p></div></div>" +
      '<p class="emp-porque">' + porque + "</p>" +
      '<dl class="emp-fatos">' + fatos.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + esc(f[1]) + "</dd></div>"; }).join("") + "</dl>" +
      '<div class="emp-custos"><b>Além da parcela</b><p>' + custosTxt(x) + "</p></div>" +
      (S.erroEnvio && S.escolha === x.id ? '<p class="f-erroenvio" role="alert">' + esc(S.erroEnvio) + "</p>" : "") +
      '<div class="emp-acoes">' + (S.step === "enviado"
        ? '<p class="emp-ok">' + (S.escolha === x.id ? "Interesse registrado neste empreendimento. O consultor já está com os seus dados." : "Seu interesse já foi registrado. Para trocar de opção, fale com o consultor pelo WhatsApp.") + "</p>"
        : '<button class="btn btn-flo" type="button" data-quero="' + x.id + '" data-origem="modal"' + (S.enviando ? " disabled" : "") + ">" + (mandando ? "Enviando…" : "Quero este " + seta()) + "</button>") +
      '</div>' +
      '<p class="f-nota">Imagem ilustrativa. Informações do site da Engelux, sujeitas a alteração.</p>';
  }
  function abrirEmp(id, gatilho) {
    var x = D.P.filter(function (p) { return p.id === id; })[0];
    if (!x || !emp) return;
    empAtual = id; empGatilho = gatilho || null;
    if (S.vistos.indexOf(id) < 0) S.vistos.push(id);
    track("sda_emp_detalhes", { empreendimento: x.nome, empreendimento_id: id });
    empIn.innerHTML = empHtml(x);
    if (typeof emp.showModal === "function") { if (!emp.open) emp.showModal(); } else emp.setAttribute("open", "");
    empIn.scrollTop = 0; emp.scrollTop = 0;
    var t = document.getElementById("emp-tit"); if (t) { t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); }
  }
  var empSaindo = false;
  function fecharEmp(depois) {
    if (!emp || !emp.open || empSaindo) { if (depois) depois(); return; }
    var fim = function () {
      empSaindo = false; emp.classList.remove("saindo"); if (typeof emp.close === "function") emp.close(); else emp.removeAttribute("open");
      empAtual = null;
      if (depois) depois(); else if (empGatilho && document.contains(empGatilho)) empGatilho.focus({ preventScroll: true });
    };
    if (reduced()) { fim(); return; }
    empSaindo = true; emp.classList.add("saindo"); setTimeout(fim, 190);
  }
  function querer(id, origem) {
    if (S.enviando || S.step !== 3) return;
    var x = D.P.filter(function (p) { return p.id === id; })[0]; if (!x) return;
    S.escolha = id; S.origemInteresse = origem; S.enviando = true; S.erroEnvio = "";
    track("sda_interesse", { empreendimento: x.nome, empreendimento_id: id, origem: origem });
    render(); if (emp && emp.open && empAtual === id) empIn.innerHTML = empHtml(x);
    enviar("escolha").then(function () {
      S.enviando = false; S.step = "enviado";
      track("sda_form_step", { step: 3, formato: S.formato, empreendimento_id: id });
      fecharEmp(function () { render(slotAtivo()); });
    }).catch(function () {
      S.enviando = false; S.erroEnvio = "Não conseguimos enviar agora. Confira sua conexão e tente de novo.";
      render(); if (emp && emp.open && empAtual === id) empIn.innerHTML = empHtml(x);
    });
  }
  document.addEventListener("click", function (ev) {
    var q = ev.target.closest("[data-quero]");
    if (q) { ev.preventDefault(); querer(q.getAttribute("data-quero"), q.getAttribute("data-origem") || "card"); return; }
    if (ev.target.closest("[data-fechar-emp]")) { fecharEmp(); return; }
    if (emp && ev.target === emp) { fecharEmp(); return; }
    var v = ev.target.closest("[data-ver]");
    if (v && !ev.target.closest("a[target]")) {
      ev.preventDefault();
      var foco = v.matches("button, a") ? v : v.querySelector(".op-ver");
      abrirEmp(v.getAttribute("data-ver"), foco);
    }
  });
  if (emp) emp.addEventListener("cancel", function (ev) { ev.preventDefault(); fecharEmp(); });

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
