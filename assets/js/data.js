/*
  Portfólio Engelux publicado em engelux.com.br (levantamento de 03/11/2026)
  e faixas de renda HIS/HMP 2026 da Prefeitura de São Paulo.
  A regra definitiva renda → empreendimento fica no back-end (André).
  Esta tabela é a referência usada na LP e no chat.
*/
window.SDA_DATA = (function () {
  const P = [
    { id: "liber",    nome: "Liber Jaçanã",             reg: "Norte",  bairro: "Jaçanã",        status: "Em construção",    dorms: [1, 2], suite: false, vaga: null, selos: ["HIS2"],        metro: null, preco: 209500, lazer: false, pronto: false, url: "https://www.engelux.com.br/liber-jacana" },
    { id: "aura",     nome: "Aura Jaçanã",              reg: "Norte",  bairro: "Jaçanã",        status: "Lançamento",       dorms: [1, 2], suite: false, vaga: null, selos: ["HIS2"],        metro: null, preco: 191600, lazer: false, pronto: false, url: "https://www.engelux.com.br/aura-jacana" },
    { id: "solaris",  nome: "Solaris Jd Guedala",       reg: "Oeste",  bairro: "Caxingui",      status: "Lançamento",       dorms: [1, 2], suite: false, vaga: null, selos: [], pendente: "Selo HIS/HMP não informado no site", metro: "Perto da Estação São Paulo-Morumbi (Linha 4)", preco: 239000, lazer: true, pronto: false, url: "https://www.engelux.com.br/solaris-jdguedala" },
    { id: "marco",    nome: "Marco Butantã",            reg: "Oeste",  bairro: "Butantã",       status: "Em construção",    dorms: [1, 2], suite: false, vaga: true, selos: ["HIS2", "HMP"], metro: null, preco: 260000, lazer: true,  pronto: false, url: "https://www.engelux.com.br/marco-butanta" },
    { id: "vitto",    nome: "Vitto Santa Cecília",      reg: "Centro", bairro: "Santa Cecília", status: "Em construção",    dorms: [1, 2], suite: false, vaga: true, selos: ["HIS2"],        metro: "Cerca de 450 m da Estação Santa Cecília (Linha 3)", preco: 277500, lazer: false, pronto: false, url: "https://www.engelux.com.br/vitto-santa-cecilia" },
    { id: "terranoa", nome: "Terranoá Lapa",            reg: "Oeste",  bairro: "Lapa",          status: "Em construção",    dorms: [2],    suite: true,  vaga: true, selos: ["HIS2", "HMP"], metro: null, preco: 383500, lazer: true,  pronto: false, url: "https://www.engelux.com.br/terranoa-lapa" },
    { id: "golden",   nome: "Golden Life Tatuapé",      reg: "Leste",  bairro: "Tatuapé",       status: "Em construção",    dorms: [2],    suite: true,  vaga: true, selos: ["HMP"],         metro: null, preco: 410686, lazer: true,  pronto: false, url: "https://www.engelux.com.br/golden-life-tatuape" },
    { id: "laparque", nome: "Laparque Lapa",            reg: "Oeste",  bairro: "Lapa",          status: "Pronto para morar", dorms: [3],   suite: false, vaga: true, selos: ["HIS2"],        metro: null, preco: 455000, lazer: false, pronto: true,  url: "https://www.engelux.com.br/laparque-lapa" },
    { id: "ayna",     nome: "Ayna Ipiranga",            reg: "Sul",    bairro: "Ipiranga",      status: "Em construção",    dorms: [2],    suite: true,  vaga: true, selos: ["HMP"],         metro: null, preco: 605000, lazer: true,  pronto: false, url: "https://www.engelux.com.br/ayna-ipiranga" },
    { id: "vita",     nome: "Vita Parque Vila Formosa", reg: "Leste",  bairro: "Vila Formosa",  status: "Pronto para morar", dorms: [2],   suite: false, vaga: true, selos: ["MERCADO"],     metro: null, preco: null,   lazer: false, pronto: true,  url: "https://www.engelux.com.br/vita-parque-vila-formosa" }
  ];

  const REG = { Norte: "Zona Norte", Oeste: "Zona Oeste", Centro: "Centro", Leste: "Zona Leste", Sul: "Zona Sul" };

  const FAIXAS = [
    { id: "f1", label: "Até R$ 4,8 mil",         max: 4863,     selo: "HIS1",    nome: "HIS-1" },
    { id: "f2", label: "R$ 4,8 mil a 9,7 mil",   max: 9726,     selo: "HIS2",    nome: "HIS-2" },
    { id: "f3", label: "R$ 9,7 mil a 16,2 mil",  max: 16210,    selo: "HMP",     nome: "HMP" },
    { id: "f4", label: "Mais de R$ 16,2 mil",    max: Infinity, selo: "MERCADO", nome: "sem selo" }
  ];

  function faixaDaRenda(valor) {
    return FAIXAS.find(function (f) { return valor <= f.max; });
  }

  // Empreendimentos com unidades compatíveis com a faixa.
  function elegiveis(faixaId) {
    if (faixaId === "f1") {
      // Não há unidades HIS-1 publicadas: mostramos as de menor preço e o consultor confirma.
      return { list: P.filter(function (p) { return p.id === "aura" || p.id === "liber"; }), aviso: "Na sua faixa, um consultor confirma o enquadramento destas opções." };
    }
    const selo = FAIXAS.find(function (f) { return f.id === faixaId; }).selo;
    const list = P.filter(function (p) { return p.selos.indexOf(selo) >= 0; });
    const aviso = faixaId === "f4" ? "Acima de R$ 16,2 mil, as unidades HIS e HMP não se aplicam. Um consultor apresenta as demais opções." : null;
    return { list: list, aviso: aviso };
  }

  // Ordena por menor preço de partida (sem preço vai para o fim).
  function porPreco(list) {
    return list.slice().sort(function (a, b) { return (a.preco == null ? 9e12 : a.preco) - (b.preco == null ? 9e12 : b.preco); });
  }

  function dormTxt(p) {
    const d = p.dorms;
    return (d.length > 1 ? d.join(" e ") : d[0]) + (d.length === 1 && d[0] === 1 ? " dormitório" : " dormitórios") + (p.suite ? " com suíte" : "");
  }

  return { P: P, REG: REG, FAIXAS: FAIXAS, faixaDaRenda: faixaDaRenda, elegiveis: elegiveis, porPreco: porPreco, dormTxt: dormTxt };
})();
