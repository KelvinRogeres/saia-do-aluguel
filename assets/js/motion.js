/* Saia do Aluguel · movimento (carregado antes de lp.js; expõe ganchos em window.SDA_MOTION) */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduz = !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ativo = doc.classList.contains("mo") && !reduz;
  if (ativo) doc.classList.add("mo-ok");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var E = "cubic-bezier(.2,.8,.2,1)";

  function brl(n) { return "R$ " + Math.round(n).toLocaleString("pt-BR"); }
  function numDe(t) { return Number(String(t).replace(/\D/g, "")) || 0; }
  function conta(el, dur, fim) {
    if (!el) return;
    var alvo = numDe(el.textContent);
    if (!ativo || !alvo) { if (fim) fim(); return; }
    var t0 = null;
    function q(t) {
      if (el.dataset.vivo) { if (fim) fim(); return; }
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = brl(alvo * e);
      if (p < 1) requestAnimationFrame(q); else { el.textContent = brl(alvo); if (fim) fim(); }
    }
    el.textContent = brl(0);
    requestAnimationFrame(q);
  }
  function chamar(el, atraso) {
    if (!el || !ativo) return;
    setTimeout(function () {
      el.classList.remove("chamar"); void el.offsetWidth; el.classList.add("chamar");
      setTimeout(function () { el.classList.remove("chamar"); }, 3200);
    }, atraso || 0);
  }

  /* títulos em linhas (para a revelação por máscara) */
  $$(".h-hero, .h-fin").forEach(function (h) {
    var partes = h.innerHTML.split(/<br\s*\/?>/i);
    h.innerHTML = partes.map(function (p) { return '<span class="ln"><span>' + p.trim() + "</span></span>"; }).join("");
  });

  /* ganchos usados por lp.js (funcionam também sem .mo, para o FAQ e o formulário) */
  window.SDA_MOTION = {
    passo: function (slot, dir, passo) {
      if (reduz) return;
      var card = slot.querySelector(".form-card");
      if (!card) return;
      card.classList.add(dir === "prox" ? "ent-prox" : "ent-volta");
      if (dir === "prox" && typeof passo === "number") {
        var seg = card.querySelectorAll(".f-barra i")[passo - 1];
        if (seg) seg.classList.add("novo");
      }
      if (passo === 3 && dir === "prox" && slot.offsetParent) conta(card.querySelector(".f-conta strong"), 1100);
    },
    erro: function (slot) {
      if (reduz) return;
      $$(".campo.erro .entrada, .aceite.erro", slot).forEach(function (el) {
        el.classList.remove("treme"); void el.offsetWidth; el.classList.add("treme");
      });
    },
    escolha: function (slot) {
      if (reduz) return;
      var op = slot.querySelector(".op.sel");
      if (op) op.classList.add("pop");
    },
    faq: function (r, abrir) {
      if (reduz || !r.animate) { r.hidden = !abrir; return; }
      if (r._a) r._a.cancel();
      var pb = "";
      if (abrir) {
        r.hidden = false;
        pb = getComputedStyle(r).paddingBottom;
        var h = r.scrollHeight;
        r.style.overflow = "hidden";
        r._a = r.animate([{ height: "0px", paddingBottom: "0px", opacity: 0 }, { height: h + "px", paddingBottom: pb, opacity: 1 }], { duration: 380, easing: E });
        r._a.onfinish = function () { r.style.overflow = ""; r._a = null; };
      } else {
        var h2 = r.offsetHeight;
        pb = getComputedStyle(r).paddingBottom;
        r.style.overflow = "hidden";
        r._a = r.animate([{ height: h2 + "px", paddingBottom: pb, opacity: 1 }, { height: "0px", paddingBottom: "0px", opacity: 0 }], { duration: 260, easing: E });
        r._a.onfinish = function () { r.hidden = true; r.style.overflow = ""; r._a = null; };
      }
    },
    ativo: ativo
  };

  /* ---------- pilha: hero e "mais um mês" ficam fixos; a seção seguinte sobe por cima ---------- */
  var pilha = [$(".hero"), $(".mes")].filter(Boolean);
  var cobre = [$(".mes"), $(".duvidas")];
  var lancVis = false;
  function fixaTopo() {
    pilha.forEach(function (el) { el.style.top = Math.min(0, window.innerHeight - el.offsetHeight) + "px"; });
  }
  /* quem começou a preencher o formulário do hero não pode ter o formulário coberto */
  var heroP = $(".hero"), slotP = $("#form-hero");
  function solta() {
    if (!heroP || heroP.classList.contains("solto")) return;
    heroP.classList.add("solto"); heroP.classList.remove("coberto"); heroP.style.setProperty("--cobre", "0");
    noPilha();
  }
  if (slotP) { slotP.addEventListener("focusin", solta); slotP.addEventListener("input", solta); slotP.addEventListener("pointerdown", solta); }
  function noPilha() {
    var h = window.innerHeight;
    pilha.forEach(function (el, i) {
      var c = cobre[i]; if (!c) return;
      if (el.classList.contains("solto")) { if (i === 0 && doc.classList.contains("hero-coberto")) { doc.classList.remove("hero-coberto"); if (window.SDA_ATUALIZA_BARRA) window.SDA_ATUALIZA_BARRA(); atualizaLanc(); } return; }
      var t = c.getBoundingClientRect().top;
      /* só escurece quando a próxima seção já passou da metade da tela */
      var p = Math.max(0, Math.min(1, (h * 0.5 - t) / (h * 0.5)));
      el.style.setProperty("--cobre", p.toFixed(3));
      el.classList.toggle("coberto", t <= 0);
      if (i === 0) {
        var cob = t < h * 0.35;
        if (cob !== doc.classList.contains("hero-coberto")) {
          doc.classList.toggle("hero-coberto", cob);
          if (window.SDA_ATUALIZA_BARRA) window.SDA_ATUALIZA_BARRA();
          atualizaLanc();
        }
      }
    });
  }
  fixaTopo(); noPilha();
  window.addEventListener("resize", function () { fixaTopo(); noPilha(); });
  window.addEventListener("scroll", noPilha, { passive: true });
  if ("ResizeObserver" in window) { var ro = new ResizeObserver(fixaTopo); pilha.forEach(function (el) { ro.observe(el); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fixaTopo);

  /* o botão do chat não disputa atenção com o formulário do hero */
  var lanc = $(".chat-launch"), slotHero = $("#form-hero");
  function atualizaLanc() {
    if (!lanc) return;
    var esconde = lancVis && !doc.classList.contains("hero-coberto");
    lanc.classList.toggle("recolhido", esconde); lanc.tabIndex = esconde ? -1 : 0;
  }
  if (lanc && slotHero && "IntersectionObserver" in window) {
    lancVis = true; atualizaLanc();
    new IntersectionObserver(function (es) { lancVis = es[0].isIntersecting; atualizaLanc(); }, { threshold: 0.25 }).observe(slotHero);
  }

  if (!ativo) return;

  /* ---------- hero: depois da entrada, aponta o primeiro campo ---------- */
  var heroSlot = $("#form-hero");
  setTimeout(function () {
    if (!heroSlot || heroSlot.contains(document.activeElement)) return;
    var c = heroSlot.querySelector(".campo");
    var r = heroSlot.getBoundingClientRect();
    if (c && r.top < window.innerHeight && r.bottom > 0) {
      c.classList.add("chamar");
      setTimeout(function () { c.classList.remove("chamar"); }, 2800);
    }
  }, 2000);

  /* parallax leve na foto */
  var foto = $(".foto-fechadura img"), hero = $(".hero");
  var raf = 0;

  /* ---------- revelações ao rolar ---------- */
  function marca(els, classe, passo, base) {
    els.forEach(function (el, i) { if (!el) return; el.classList.add(classe); el.style.setProperty("--d", ((base || 0) + i * (passo || 0)).toFixed(2) + "s"); });
  }
  marca($$(".mes-txt > :not(.mao)"), "rv", 0.09);
  marca([$(".mao-mes")], "esc", 0, 0.35);
  marca([$(".conta")], "rv", 0, 0.15);
  marca([$(".conta-dica")], "esc", 0, 0.9);
  marca($$(".duv-txt > :not(.mao)"), "rv", 0.09);
  marca([$(".mao-duv")], "esc", 0, 0.4);
  marca($$(".faq-item"), "rv", 0.07, 0.1);
  marca([$(".fin-pre")], "rv", 0);
  marca([$(".h-fin")], "rv-l", 0);
  $$(".h-fin .ln > span").forEach(function (s, i) { s.style.setProperty("--d", (0.1 + i * 0.12).toFixed(2) + "s"); });
  marca([$(".fin-acao")], "rv", 0, 0.45);
  marca([$(".mao-fin")], "esc", 0, 1.1);
  var finChave = $(".fin-chave");
  if (finChave) finChave.classList.add("gira-in");
  var meses = $$(".meses li");
  meses.forEach(function (li, i) { li.classList.add("cai"); li.style.setProperty("--d", (i * 0.065 + (li.classList.contains("ultimo") ? 0.25 : 0)).toFixed(2) + "s"); });
  var maoUlt = $(".mao-ultima");
  if (maoUlt) maoUlt.classList.add("esc");

  function revela(el) {
    el.classList.add("in");
    if (el.classList.contains("rv")) {
      var d = parseFloat(el.style.getPropertyValue("--d")) || 0;
      setTimeout(function () { el.classList.remove("rv", "in"); el.style.removeProperty("--d"); }, (d + 1) * 1000);
    }
  }

  var alvos = $$(".rv, .esc, .rv-l").filter(function (el) { return el !== maoUlt; });
  if (!("IntersectionObserver" in window)) {
    alvos.concat(meses, [maoUlt, finChave]).forEach(function (el) { if (el) el.classList.add("in"); });
    return;
  }
  /* texto escrito à mão começa recortado (área visível zero): observa o bloco pai */
  var mapa = new Map();
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      (mapa.get(e.target) || []).forEach(revela);
      mapa.delete(e.target); io.unobserve(e.target);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  alvos.forEach(function (el) {
    var t = el.classList.contains("esc") ? el.parentElement : el;
    if (!mapa.has(t)) mapa.set(t, []);
    mapa.get(t).push(el);
    io.observe(t);
  });

  /* sequência "mais um mês": meses caem, DEZ brilha, frase escreve */
  var lista = $(".meses");
  if (lista) {
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      meses.forEach(function (li) { li.classList.add("in"); });
      var ult = $(".meses li.ultimo");
      var tUlt = meses.length * 65 + 250 + 500;
      setTimeout(function () { if (ult) ult.classList.add("brilha"); if (maoUlt) maoUlt.classList.add("in"); }, tUlt);
      setTimeout(function () { meses.forEach(function (li) { li.classList.remove("cai", "in"); li.style.removeProperty("--d"); }); }, tUlt + 1200);
    }, { threshold: 0.35 }).observe(lista);
  }

  /* conta do ano: soma até R$ 21.600 e chama o botão */
  var total = $(".conta-total");
  if (total) {
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      setTimeout(function () {
        conta(total, 1500, function () {
          total.classList.add("bate");
          chamar($(".conta .btn"), 350);
        });
      }, 450);
    }, { threshold: 0.6 }).observe(total);
  }

  /* dúvidas: depois da leitura, o botão do consultor chama */
  var btnDuv = $(".duv-cta .btn");
  if (btnDuv) {
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect(); chamar(btnDuv, 1200);
    }, { threshold: 0.8 }).observe(btnDuv);
  }

  /* CTA final: chave gira até o lugar, depois respira */
  if (finChave) {
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      finChave.classList.add("in");
      setTimeout(function () { finChave.classList.remove("gira-in", "in"); finChave.classList.add("vivo"); }, 1500);
      chamar($(".fin-acao .btn"), 1500);
    }, { threshold: 0.3 }).observe($(".final"));
  }

  /* ---------- barra da campanha fixa (desktop): some ao descer, volta ao subir ---------- */
  var nav = $("#topo"), ultimoY = window.scrollY, chamouEm = 0;
  var desk = window.matchMedia("(min-width: 821px)");
  function heroFormVisivel() {
    if (!heroSlot || doc.classList.contains("hero-coberto")) return false;
    var r = heroSlot.getBoundingClientRect();
    return r.bottom > 80 && r.top < window.innerHeight;
  }
  function noScroll() {
    raf = 0;
    var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    if (foto && hero && y < hero.offsetTop + hero.offsetHeight) {
      foto.style.translate = "0 " + Math.min(18, Math.max(-18, (y - hero.offsetTop + 120) * 0.06)).toFixed(1) + "px";
    }
    if (nav && desk.matches) {
      nav.style.setProperty("--prog", max > 0 ? (y / max).toFixed(4) : 0);
      var hd = document.querySelector(".eg-header"), top = hd ? hd.offsetTop + hd.offsetHeight : 0, preso = y > top + 4 && nav.getBoundingClientRect().top <= 0.5;
      nav.classList.toggle("fixa", preso);
      var desce = y > ultimoY + 4, sobe = y < ultimoY - 4;
      if (preso && desce && y > top + 400) nav.classList.add("some");
      else if (sobe || !preso) {
        if (nav.classList.contains("some") && !heroFormVisivel() && Date.now() - chamouEm > 15000) {
          chamouEm = Date.now();
          chamar(nav.querySelector(".nav-cta"), 250);
        }
        nav.classList.remove("some");
      }
    } else if (nav) { nav.classList.remove("fixa", "some"); }
    ultimoY = y;
  }
  window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(noScroll); }, { passive: true });
  noScroll();
  /* se o foco do teclado cair na barra escondida, ela volta */
  if (nav) nav.addEventListener("focusin", function () { nav.classList.remove("some"); });
})();
