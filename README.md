# ControleLinkedin

Dashboard de telemetria de comentários e respostas dos posts de Rodrigo Aiosa no LinkedIn, a partir de dezembro/2026.

## Estrutura

- `index.html` + `assets/` — dashboard (KPIs, gráficos por tema/autor, evolução, tabela com busca e filtros). Publicável no GitHub Pages (Settings → Pages → branch `main`, pasta raiz).
- `data/comentarios.csv` — um registro por comentário de terceiro, com post, métricas, autor, texto, resposta, status e quem respondeu (29 colunas).
- `data/posts.csv` — posts com comentários e métricas.
- `data/resumo_diario.csv` — fotografia diária recalculada pelo script.
- `logs/atualizacoes.csv` — log de cada execução da atualização.
- `scripts/atualizar.py` — valida os CSVs, recalcula o resumo do dia e grava o log.
- `.github/workflows/atualizar.yml` — GitHub Actions diário às **05:55 America/Sao_Paulo** (07:45 UTC), com commit automático de `resumo_diario.csv` e do log. Também roda manualmente em Actions → Run workflow.

## Como os dados entram

O LinkedIn não oferece API pública para comentários de perfil pessoal e exige login, então a coleta é feita pelo monitoramento (Muse, com login salvo, verificações a cada 2h) e novos comentários/respostas são acrescentados a `data/comentarios.csv`. O Actions diário consolida o resumo e o log — ele não usa credenciais do LinkedIn.

Para adicionar manualmente: acrescente uma linha em `data/comentarios.csv` mantendo as colunas, ou peça ao Muse para atualizar a partir do monitoramento.

## Rodar local

```bash
python scripts/atualizar.py
python -m http.server 8000   # dashboard em http://localhost:8000
```

