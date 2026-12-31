# ControleLinkedin

Dashboard de telemetria de comentários e respostas dos posts de **Rodrigo Aiosa** no LinkedIn, com dados de **agosto a dezembro de 2026**, atualização diária automática e monitoramento de comentários novos com meta de resposta em até **10 minutos**.

- **Dashboard ao vivo:** https://controle-linkedin.vercel.app
- **Repositório:** https://github.com/RodrigoAiosa/ControleLinkedin
- **Diagrama de arquitetura (GitDiagram):** https://gitdiagram.com/rodrigoaiosa/controlelinkedin

## O que o projeto faz

1. **Coleta e registra** cada comentário de terceiro nos posts, com autor, texto, post, métricas de alcance, data/hora exata do comentário e da resposta e tempo de resposta exato.
2. **Responde comentários novos** em até 10 minutos, no fio do comentário, com agradecimento em texto humano. Comentários polêmicos, reclamações, comerciais ou sobre preço vão para decisão do Rodrigo antes de qualquer resposta.
3. **Consolida os dados todo dia às 05:55** (America/Sao_Paulo) via GitHub Actions, recalculando o resumo diário e gravando o log da execução.
4. **Mostra tudo em um dashboard** estático, sem backend e sem credenciais, publicado na Vercel a cada push na branch `main`.

### Números atuais (31/12/2026)

| Indicador | Valor |
|---|---|
| Comentários registrados | 87 |
| Respondidos | 87 (100%) |
| Pendentes | 0 |
| Comentaristas únicos | 72 |
| Posts com comentários | 61 |
| Impressões dos posts com comentários | 174.047 |
| Período coberto | ago a dez/2026 (ago 17, set 13, out 8, nov 13, dez 36) |

Observação: a coleta histórica de agosto não inclui os comentários dos dois posts virais daquele mês (post da TIM, com 147 comentários e cerca de 187 mil impressões, e o post de 31/08, com 20 comentários), porque as datas exatas da maioria deles não puderam ser confirmadas. Julho/2026 também não foi coletado.

## Arquitetura

O diagrama abaixo resume os componentes e conexões identificados também pelo [GitDiagram](https://gitdiagram.com/rodrigoaiosa/controlelinkedin), gerado em 31/12/2026 a partir da árvore de arquivos, do README e do código-fonte do repositório.

```mermaid
flowchart LR
    visitante["Visitante do dashboard"] -->|abre| dash["Dashboard<br/>index.html + assets/"]
    monitoramento["Monitoramento Muse<br/>verificações a cada 8 min"] -->|fornece comentários e respostas| comentarios[("data/comentarios.csv")]
    monitoramento -->|registra cada verificação| monlog[("logs/monitoramento.csv")]
    actions["GitHub Actions<br/>diário 05:55 America/Sao_Paulo"] -->|executa| script["scripts/atualizar.py"]
    script -->|lê| comentarios
    script -->|lê| posts[("data/posts.csv")]
    script -->|escreve| resumo[("data/resumo_diario.csv")]
    script -->|registra a execução| log[("logs/atualizacoes.csv")]
    comentarios --> dash
    posts --> dash
    resumo --> dash
    log --> dash
    monlog --> dash
```

### Componentes (visão do GitDiagram)

O GitDiagram identificou **9 componentes** e **7 conexões** no projeto:

**Atualização diária**

- **CSV updater** (`scripts/atualizar.py`): lê os CSVs de comentários e posts, recalcula o resumo diário datado e registra a execução no log.
- **Comments CSV** (`data/comentarios.csv`): fonte dos comentários e respostas.
- **Posts CSV** (`data/posts.csv`): posts com comentários e suas métricas.
- **Daily summary CSV** (`data/resumo_diario.csv`): fotografia diária recalculada pelo script.
- **Update log CSV** (`logs/atualizacoes.csv`): log de cada consolidação.

**Componentes externos**

- **Dashboard visitor**: abre o dashboard (`index.html`), que apresenta a telemetria e as visões de comentários a partir dos CSVs.
- **Muse monitoring**: fornece os dados de comentários, pois o LinkedIn não oferece API pública para comentários de perfil pessoal e exige login.
- **GitHub Actions schedule**: agenda que dispara o script de atualização diária.

**Conexões**

| De | Para | Relação |
|---|---|---|
| Visitante | Dashboard | abre `index.html` |
| Monitoramento Muse | `data/comentarios.csv` | fornece comentários e respostas |
| GitHub Actions | `scripts/atualizar.py` | executa a atualização diária |
| `scripts/atualizar.py` | `data/comentarios.csv` | lê comentários |
| `scripts/atualizar.py` | `data/posts.csv` | lê posts |
| `scripts/atualizar.py` | `data/resumo_diario.csv` | escreve o resumo diário |
| `scripts/atualizar.py` | `logs/atualizacoes.csv` | registra a execução |

Além dessas, o monitoramento grava `logs/monitoramento.csv` a cada verificação, que alimenta o horário de "Último monitoramento" na capa do dashboard.

## Estrutura do repositório

```text
ControleLinkedin/
├── index.html                  # capa + dashboard (estrutura da página)
├── assets/
│   ├── style.css               # estilos, incluindo a imagem da capa embutida
│   └── app.js                  # leitura dos CSVs, indicadores, gráficos e filtros
├── data/
│   ├── comentarios.csv         # 1 linha por comentário de terceiro (32 colunas)
│   ├── posts.csv               # posts com comentários e métricas
│   └── resumo_diario.csv       # fotografia diária recalculada
├── logs/
│   ├── atualizacoes.csv        # log das consolidações diárias
│   └── monitoramento.csv       # log de cada verificação do monitoramento
├── scripts/
│   └── atualizar.py            # valida os CSVs, recalcula o resumo e grava o log
├── importar_historico.py       # importação da coleta histórica ago–nov/2026
└── .github/workflows/
    └── atualizar.yml           # GitHub Actions diário às 05:55 America/Sao_Paulo
```

## O dashboard

Página estática em HTML, CSS e JavaScript puro, sem framework e sem build. Lê os CSVs do próprio repositório no navegador.

**Capa**

- Tela cheia de abertura, com botão "Entrar no dashboard" e botão Home para voltar.
- Linhas "Última atualização" e "Último monitoramento", com data e hora em dd/mm/aaaa hh:mm:ss, horário de Brasília.

**Indicadores**

- Resultado das respostas: taxa de resposta, pendentes, respondidos e **tempo médio de respostas** (com a mediana).
- Volume e alcance: comentários, comentaristas únicos e impressões dos posts.

**Gráficos tradicionais**

- Rosca: comentários por tema, com legenda e total no centro.
- Linha: taxa de resposta por mês e meta de 10 minutos por mês (Jan a Dez).
- Colunas: comentários por mês, tempo médio de resposta por mês e horário dos comentários.
- Barras horizontais apenas nos rankings: top comentaristas, alcance por tema, quem respondeu, comentários por dia e tempo de resposta por faixa.
- Tooltip com os indicadores de cada ponto ao passar o mouse.

**Filtros**

- Sidebar retrátil em gradiente azul, com busca, status, tema, ano e mês.
- Ao filtrar, **todos os indicadores e gráficos recalculam** com o mesmo recorte da tabela.
- Os filtros selecionados aparecem em chips acima de "Resultado das respostas", com remoção individual e botão "Limpar todos".

**Tabela e detalhes**

- Tabela de comentários com data/hora exata, autor, post, tema, texto, status, data/hora da resposta, tempo de resposta e texto da resposta.
- Clique em uma linha abre o painel lateral com todos os detalhes do comentário, da resposta e do post, com link para o LinkedIn.
- Com o filtro Status = Pendente, cada linha mostra o botão **Responder**, que abre uma sugestão editável, copia o texto e abre o post em nova aba. A página estática não publica sozinha no LinkedIn; a publicação automática é feita pelo monitoramento.
- Layout responsivo para celular no mesmo endereço, sem barra de rolagem horizontal.

As leis de usabilidade (Jakob, Hick, Fitts, Gestalt, Von Restorff, Doherty, Tesler e posição serial) são aplicadas no desenho da interface, sem serem listadas na página.

## Os dados

### `data/comentarios.csv` (32 colunas)

Um registro por comentário de terceiro:

- **Post:** mês de referência, data exibida e aproximada, título/primeira linha, tema/formato, URL, impressões, reações, total de comentários e compartilhamentos.
- **Comentário:** autor, cargo/empresa, data exibida, texto, caracteres, reações, se Rodrigo reagiu e tipo.
- **Resposta:** respondido (sim/não), data exibida, texto, impressões, reações, quem respondeu, status (Respondido/Pendente), sensível, observações e fonte da coleta.
- **Tempos exatos:** `Data/hora do comentário (exata)`, `Data/hora da resposta (exata)` e `Tempo de resposta`, em dd/mm/aaaa hh:mm:ss, America/Sao_Paulo.

As datas/horas exatas são derivadas do ID do link do comentário no LinkedIn (snowflake: `ID >> 22` = epoch em milissegundos), método validado contra eventos conhecidos. Nada de tempos aproximados.

### Outros arquivos

- `data/posts.csv`: posts que receberam comentários, com impressões, reações, comentários de terceiros, respondidos, pendentes e taxa de resposta por post.
- `data/resumo_diario.csv`: uma linha por dia de consolidação, com posts, comentários, respondidos, pendentes, taxa, autores únicos e impressões.
- `logs/atualizacoes.csv`: data/hora, status e detalhe de cada consolidação.
- `logs/monitoramento.csv`: data/hora, resultado e detalhe de cada verificação do monitoramento (a cada 8 minutos).

## Como os dados entram

O LinkedIn não oferece API pública para comentários de perfil pessoal e exige login, então:

1. **Monitoramento (Muse, com login salvo)** verifica comentários e interações novas a cada **8 minutos**, responde no fio dentro da meta de 10 minutos, acrescenta a linha em `data/comentarios.csv`, registra a verificação em `logs/monitoramento.csv` e faz push para este repositório. Nenhuma credencial do LinkedIn fica no repositório.
2. **GitHub Actions** roda `scripts/atualizar.py` todo dia às **05:55 America/Sao_Paulo** (cron `55 8 * * *` em UTC), recalcula `data/resumo_diario.csv`, grava `logs/atualizacoes.csv` e commita as mudanças. Também pode ser disparado manualmente em Actions → "Atualizar dados (diário 05:55)" → Run workflow.
3. **Vercel** publica o dashboard automaticamente a cada push na branch `main`, no projeto `controle-linkedin`.

Para adicionar um comentário manualmente, acrescente uma linha em `data/comentarios.csv` mantendo as 32 colunas e rode o script de atualização.

## Rodar local

```bash
python scripts/atualizar.py     # valida os CSVs e recalcula o resumo do dia
python -m http.server 8000      # dashboard em http://localhost:8000
```

O dashboard precisa ser servido por HTTP, porque lê os CSVs com `fetch`; abrir o `index.html` direto do disco (`file://`) não carrega os dados.

## Histórico do projeto

- **29/12/2026:** criação do dashboard, dos CSVs e do workflow diário; capa em tela cheia, botão Responder para pendentes, datas exatas em horário de Brasília, consolidação às 05:55, publicação na Vercel e fechamento de dezembro com 31 de 31 comentários respondidos.
- **30/12/2026:** coleta histórica de agosto a novembro importada (83 comentários ago–dez), os 30 pendentes históricos respondidos no fio, incluindo 2 comentários comerciais respondidos de forma neutra, chegando a 84 de 84 (100%). Redesenho inspirado no modelo Jornada do Cliente 360: sidebar retrátil de filtros, topbar fixa, filtros de ano e mês que recalculam toda a tela e aparecem em chips, gráficos tradicionais de rosca, linha e colunas com tooltip, indicador de tempo médio de respostas, painel de detalhes da linha, versão para celular e horário do último monitoramento na capa.
- **31/12/2026:** este README detalhado, com a arquitetura e os detalhes do GitDiagram.

## Autor

Rodrigo Aiosa, consultor de BI e automação (SQL, Python, Power BI e Excel), Sky Data Solution.
