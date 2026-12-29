// Dispara o workflow "Atualizar dados" (equivalente ao botão Run workflow)
// O token fica só no servidor (variável GITHUB_TOKEN na Vercel), nunca no navegador.
const OWNER = "RodrigoAiosa", REPO = "ControleLinkedin", WORKFLOW = "atualizar.yml";

async function gh(path, opts = {}) {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(opts.headers || {}),
    },
  });
  return r;
}

export default async function handler(req, res) {
  if (!process.env.GITHUB_TOKEN) {
    return res.status(501).json({ erro: "GITHUB_TOKEN não configurado na Vercel" });
  }
  try {
    if (req.method === "POST") {
      const r = await gh(`/actions/workflows/${WORKFLOW}/dispatches`, {
        method: "POST",
        body: JSON.stringify({ ref: "main" }),
      });
      if (r.status !== 204) {
        return res.status(r.status).json({ erro: "GitHub recusou o disparo", detalhe: await r.text() });
      }
      return res.status(202).json({ ok: true, mensagem: "Workflow disparado" });
    }
    if (req.method === "GET") {
      const r = await gh(`/actions/workflows/${WORKFLOW}/runs?per_page=1`);
      const j = await r.json();
      const run = j.workflow_runs && j.workflow_runs[0];
      if (!run) return res.json({ status: "sem_execucoes" });
      return res.json({
        status: run.status,            // queued | in_progress | completed
        conclusao: run.conclusion,     // success | failure | null
        criado_em: run.created_at,
        url: run.html_url,
      });
    }
    return res.status(405).json({ erro: "método não permitido" });
  } catch (e) {
    return res.status(500).json({ erro: String(e) });
  }
}
