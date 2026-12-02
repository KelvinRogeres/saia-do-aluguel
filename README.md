# Saia do Aluguel · Engelux — LP de captação

LP da campanha **Saia do Aluguel** (Engelux), identidade **D · Chaveiro**. O site é estático (HTML, CSS e JavaScript, sem build) e é publicado pelo GitHub Pages.

- **No ar:** https://kelvinrogeres.github.io/saia-do-aluguel/
- **Chat "Qual combina com você?":** https://kelvinrogeres.github.io/saia-do-aluguel/chat/
- **Figma (fonte de verdade do design):** arquivo "Saia do Aluguel", página 08 · Protótipo ponta a ponta

## O que a página faz

0. **Header e footer oficiais da Engelux**, reproduzidos do engelux.com.br (logo, menu com "Quem somos", Área do cliente, telefones, redes e Política de Privacidade), na fonte Montserrat. Links levam para o site oficial. Estilos em `assets/css/engelux.css`.

1. **Hero com formulário em 3 etapas** (o mesmo componente aparece no hero e no modal):
   - **1 · Seu perfil:** renda familiar e aluguel atual.
   - **2 · Seu contato:** nome, WhatsApp e aceite da Política de Privacidade.
   - **3 · Sua chave:** aluguel × 12 (quanto o aluguel leva por ano) e até 3 empreendimentos da faixa de renda, para a pessoa escolher.
   - **Enviado:** interesse registrado, com o imóvel escolhido.
2. **Modal:** os CTAs da página (nav, "mais um mês", CTA final e barra fixa do mobile) abrem o mesmo formulário num modal. O modal fecha no X, no Esc ou com clique fora. Hero e modal compartilham o estado.
3. **Mais um mês:** exemplo fixo (R$ 1.800 × 12 = R$ 21.600) ligado a um imóvel, com CTA para o modal.
4. **Dúvidas** em sanfona e **CTA final**.
5. **Barra fixa no mobile**, que aparece quando o formulário do hero sai da tela.
6. **Chat dentro da LP:** "Descubra em 6 perguntas" (no formulário, no rodapé e no botão flutuante do desktop) abre o chat num painel ao lado da página; no mobile ele ocupa a tela e fecha no X. São 6 perguntas, recomendação por pontuação e registro de interesse. O link direto `…/#chat` já abre a página com o chat aberto. A página `/chat/` continua existindo para links antigos.

## Configuração: `assets/js/config.js`

| Chave | Para que serve | Quem define |
|---|---|---|
| `LEAD_ENDPOINT` | URL que recebe o lead (POST JSON). **Vazio = o lead não é enviado a lugar nenhum**, só vai para o `dataLayer` e para o console. | André |
| `GTM_ID` | Container do GTM próprio da LP (`GTM-XXXXXXX`). Vazio = GTM não carrega. | Littiany |
| `POLITICA_URL` | Link da Política de Privacidade no aceite (o mesmo do rodapé do site oficial). | — |

> **Antes de rodar mídia:** preencher `LEAD_ENDPOINT`. Sem ele, quem preencher o formulário vê a confirmação, mas o lead não chega ao comercial.

## Lead (payload)

Cada lead é enviado duas vezes com o **mesmo `lead_id`**: uma ao concluir a etapa 2 (`etapa: "contato"`, para não perder quem desiste na etapa 3) e outra na escolha do imóvel (`etapa: "escolha"`). O back-end deve fazer *upsert* por `lead_id`.

```json
{
  "lead_id": "uuid",
  "etapa": "contato | escolha",
  "origem": "LP Saia do Aluguel",
  "formato": "hero | modal",
  "nome": "Camila Souza",
  "whatsapp": "11987654321",
  "renda_familiar": 6500,
  "aluguel_mensal": 1800,
  "aluguel_ano": 21600,
  "faixa": "HIS-2",
  "opcoes_exibidas": ["Aura Jaçanã", "Liber Jaçanã", "Marco Butantã"],
  "empreendimento_escolhido": "Liber Jaçanã",
  "consentimento_em": "2026-12-01T22:00:00.000Z",
  "pagina": "https://…",
  "utm": { "utm_source": "meta", "utm_campaign": "…" },
  "enviado_em": "2026-12-01T22:00:05.000Z"
}
```

O chat envia o mesmo formato com `formato: "chat"`, mais `renda_faixa`, `aluguel_faixa`, `moradores`, `regiao`, `prioridades` e `sugestoes`.

O endpoint precisa aceitar CORS da origem da LP (`POST`, `Content-Type: application/json`).

## Eventos no `dataLayer` (para o GTM)

| Evento | Quando | Campos |
|---|---|---|
| `sda_form_start` | primeira digitação no formulário | `formato` |
| `sda_form_step` | etapa concluída (1, 2 e 3) | `step`, `formato`, `faixa` |
| `sda_lead` | lead enviado | `etapa`, `faixa`, `formato`, `empreendimento` |
| `sda_cta_click` | clique em CTA que abre o modal | `cta` (`nav`, `mais-um-mes`, `cta-final`, `barra-fixa`) |
| `sda_modal_open` | modal aberto | `cta` |
| `sda_faq_open` | pergunta aberta | `pergunta` |
| `sda_chat_open`, `sda_chat_start`, `sda_chat_result` | chat | — |

UTMs, `gclid` e `fbclid` da URL são guardados na sessão e vão no lead.

## Regra renda → empreendimento

Está em `assets/js/data.js`, com o portfólio publicado em engelux.com.br (levantamento de 03/11/2026) e as faixas HIS/HMP 2026. A regra definitiva fica no back-end (André). Ao trocar o portfólio, editar `data.js` e as fotos em `assets/img/emp/`.

- HIS-1 (até R$ 4.863): não há unidades HIS-1 publicadas; mostra Aura e Liber com aviso de enquadramento.
- HIS-2 (até R$ 9.726), HMP (até R$ 16.210): empreendimentos com o selo, do menor preço de partida para o maior.
- Acima de R$ 16.210: unidades sem selo.

## Publicação

Todo push na `main` publica automaticamente pelo GitHub Actions (`.github/workflows/pages.yml`). Configuração do repositório: Settings → Pages → Source: **GitHub Actions**.

Os links de CSS e JS em `index.html` e `chat/index.html` levam `?v=AAAAMMDD-N`. **Ao publicar mudança em CSS ou JS, troque essa versão** (buscar e substituir), senão quem já visitou a página pode ver o HTML novo com o CSS antigo por até 10 minutos.

Para rodar local: `python3 -m http.server` na pasta do projeto e abrir `http://localhost:8000`.

A página tem `noindex` enquanto estiver neste endereço provisório. Ao ir para o subdomínio definitivo (`/saia-do-aluguel` no domínio da Engelux), remover o `noindex` e atualizar `og:url` e `og:image`.

## Imagens e fontes

- Foto do hero: Freepik/Magnific id 11072690, licenciada pela conta **Marketing Engelux**.
- Fotos dos empreendimentos: imagens ilustrativas publicadas no site da Engelux.
- Fontes (licença OFL, hospedadas no próprio site): Unbounded 900, DM Sans 400/500/700, Caveat 700 e Montserrat 400/600/700 (header e footer oficiais).

## A validar

- Endpoint do lead e fila de corretores SWAT da LP (André / Edson / Vânia).
- Container GTM da LP (Littiany).
- Texto do aceite (jurídico).
- Respostas do FAQ sobre parcela e entrada.
- Quantos imóveis mostrar na etapa 3.
