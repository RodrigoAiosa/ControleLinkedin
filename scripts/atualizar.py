#!/usr/bin/env python3
"""Atualização diária do ControleLinkedin.

Lê data/comentarios.csv e data/posts.csv, valida, recalcula o resumo do dia
(data/resumo_diario.csv) e registra a execução em logs/atualizacoes.csv.
Novos comentários entram em data/comentarios.csv (coleta do monitoramento);
este script não acessa o LinkedIn nem usa credenciais.
"""
import csv, os, sys
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TZ = ZoneInfo("America/Sao_Paulo")

def read_csv(rel):
    path = os.path.join(ROOT, rel)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))

def append_csv(rel, fieldnames, row):
    path = os.path.join(ROOT, rel)
    exists = os.path.exists(path) and os.path.getsize(path) > 0
    with open(path, "a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        if not exists:
            w.writeheader()
        w.writerow(row)

def main():
    agora = datetime.now(TZ)
    comentarios = read_csv("data/comentarios.csv")
    posts = [p for p in read_csv("data/posts.csv") if str(p.get("ID do post", "")).strip().isdigit()]
    if not comentarios:
        print("ERRO: data/comentarios.csv vazio ou ausente", file=sys.stderr)
        append_csv("logs/atualizacoes.csv",
                   ["data_hora", "status", "comentarios", "respondidos", "pendentes", "detalhe"],
                   {"data_hora": agora.isoformat(timespec="seconds"), "status": "erro",
                    "comentarios": 0, "respondidos": 0, "pendentes": 0,
                    "detalhe": "comentarios.csv vazio ou ausente"})
        return 1

    respondidos = sum(1 for c in comentarios if (c.get("Respondido?") or "").strip().lower() == "sim")
    pendentes = len(comentarios) - respondidos
    autores = len({(c.get("Autor do comentário") or "").strip() for c in comentarios if c.get("Autor do comentário")})
    impressoes = sum(int(float(p.get("Impressões") or 0)) for p in posts)
    taxa = round(100 * respondidos / len(comentarios), 1) if comentarios else 0

    resumo_fields = ["data", "posts_com_comentarios", "comentarios", "respondidos",
                     "pendentes", "taxa_resposta_pct", "comentaristas_unicos", "impressoes_posts"]
    resumo_path = os.path.join(ROOT, "data/resumo_diario.csv")
    existentes = [r for r in read_csv("data/resumo_diario.csv") if r.get("data") != agora.date().isoformat()]
    existentes.append({
        "data": agora.date().isoformat(),
        "posts_com_comentarios": len({c.get("URL do post") for c in comentarios}),
        "comentarios": len(comentarios), "respondidos": respondidos,
        "pendentes": pendentes, "taxa_resposta_pct": taxa,
        "comentaristas_unicos": autores, "impressoes_posts": impressoes,
    })
    with open(resumo_path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=resumo_fields)
        w.writeheader()
        w.writerows(sorted(existentes, key=lambda r: r["data"]))

    append_csv("logs/atualizacoes.csv",
               ["data_hora", "status", "comentarios", "respondidos", "pendentes", "detalhe"],
               {"data_hora": agora.isoformat(timespec="seconds"), "status": "ok",
                "comentarios": len(comentarios), "respondidos": respondidos,
                "pendentes": pendentes,
                "detalhe": f"resumo_diario atualizado; taxa de resposta {taxa}%"})
    print(f"OK {agora.isoformat(timespec='seconds')} comentarios={len(comentarios)} "
          f"respondidos={respondidos} pendentes={pendentes} taxa={taxa}%")
    return 0

if __name__ == "__main__":
    sys.exit(main())
