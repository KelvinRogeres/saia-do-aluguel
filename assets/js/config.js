/*
  Saia do Aluguel · Engelux — configuração da LP
  Edite só este arquivo para ligar a LP ao back-end e às ferramentas de marketing.
*/
window.SDA_CONFIG = {
  // Endpoint que recebe o lead (POST JSON). Enquanto estiver vazio, a LP funciona
  // de ponta a ponta para quem acessa, mas o lead NÃO é enviado a lugar nenhum:
  // fica só no dataLayer (evento sda_lead) e no console do navegador.
  // André: apontar para a fila da LP no back-end / Hypnobox.
  LEAD_ENDPOINT: "",

  // Container do Google Tag Manager próprio da LP (Littiany cria e envia).
  // Formato: "GTM-XXXXXXX". Vazio = GTM não é carregado.
  GTM_ID: "",

  // Telefone padrão do site da Engelux (rodapé e dúvidas).
  TELEFONE: "(11) 3897-3333",
  TELEFONE_LINK: "tel:+551138973333",

  // Política de Privacidade da Engelux (link do aceite no formulário).
  // Link do rodapé do site oficial (conferido em 01/12/2026).
  POLITICA_URL: "https://www.engelux.com.br/politica-de-privacidade",

  SITE_ENGELUX: "https://www.engelux.com.br",

  // Origem gravada no lead.
  ORIGEM: "LP Saia do Aluguel"
};
