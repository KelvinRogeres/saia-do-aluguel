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

Cada lead é enviado duas vezes com o **mesmo `lead_id`**: uma ao concluir a etapa 2 (`etapa: "contato"`, para não perder quem desiste na etapa 3) e outra quando a pessoa clica **"Quero este"** (`etapa: "escolha"`). O back-end deve fazer *upsert* por `lead_id`: o envio de `escolha` traz os mesmos dados do contato mais o interesse.

Na etapa 3 a pessoa vê até 3 empreendimentos compatíveis. Cada um abre os detalhes num modal (sem sair da página) e tem "Quero este" no cartão e no modal. Se o envio falhar, a pessoa vê o erro e pode tentar de novo; a confirmação só aparece com resposta 2xx do endpoint.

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
  "opcoes_exibidas_ids": ["aura", "liber", "marco"],
  "empreendimento_escolhido": "Liber Jaçanã",
  "empreendimento_id": "liber",
  "interesse_origem": "card | modal",
  "detalhes_vistos": ["liber", "marco"],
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
| `sda_emp_detalhes` | detalhes de um empreendimento abertos | `empreendimento`, `empreendimento_id` |
| `sda_interesse` | clique em "Quero este" | `empreendimento`, `empreendimento_id`, `origem` (`card` ou `modal`) |
| `sda_cta_click` | clique em CTA que abre o modal | `cta` (`nav`, `mais-um-mes`, `duvidas`, `cta-final`, `barra-fixa`, `conta-enter`) |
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

## Para o André: viabilidade do fluxo de interesse

1. O endpoint aceita dois POSTs com o mesmo `lead_id` e atualiza o lead (upsert) em vez de criar dois?
2. Os campos `empreendimento_id`, `interesse_origem` e `detalhes_vistos` podem ir para o CRM/Hypnobox e chegar ao consultor junto com o lead?
3. A distribuição para o consultor acontece no `contato` (etapa 2) ou só no `escolha`? Se for no `contato`, o consultor precisa receber a atualização do interesse depois.
4. CORS liberado para a origem da LP, resposta 2xx em até 12 s (depois disso a LP mostra erro e deixa tentar de novo).
5. Os ids de `data.js` (`aura`, `liber`, `marco`…) batem com os códigos de empreendimento do back-end? Se não, passar a tabela de/para.

## Para o comercial: custos e comunicação

- O modal de cada empreendimento tem um bloco **"Além da parcela"** com texto genérico: para imóveis prontos, entrada e custos de escritura e registro; para lançamento e em construção, também pagamentos durante a obra. Confirmar por empreendimento se há outros custos a citar (ex.: correção do saldo durante a obra, taxa de evolução de obra no financiamento) e se o texto pode ficar assim. O texto está em `custosTxt()` em `assets/js/lp.js`.
- Preço "a partir de" **não** aparece no modal de propósito: o valor existe em `data.js` (levantamento do site em 03/11/2026), mas só deve ir para a página com aval do comercial.
- A LP não diz em nenhum lugar que a parcela será igual ao aluguel: hero, seção "Mais um mês", cartão do ano, etapa 3 e FAQ deixam claro que a parcela depende de renda, entrada, prazo, crédito e condições do empreendimento.

## A validar

- Endpoint do lead e fila de corretores SWAT da LP (André / Edson / Vânia).
- Container GTM da LP (Littiany).
- Texto do aceite (jurídico).
- Respostas do FAQ sobre parcela e entrada.
- Quantos imóveis mostrar na etapa 3 (hoje até 3).
- Fotos dos empreendimentos em resolução maior (as atuais têm 318 px de largura).
