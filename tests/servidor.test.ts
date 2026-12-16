import assert from "node:assert/strict";
import test from "node:test";
import { demoEntrada } from "../src/nucleo.ts";
import { criarServidor } from "../src/servidor.ts";

test("servidor: health, página, demo e POST", async () => {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  assert.ok(endereco && typeof endereco === "object");
  const base = `http://127.0.0.1:${endereco.port}`;
  try {
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.deepEqual(health, { ok: true, agente: "ara252", porta: 2520 });

    const pagina = await (await fetch(`${base}/`)).text();
    assert.ok(pagina.includes("Calendários"));
    assert.ok(pagina.includes("2520"));

    const demoApi = await (await fetch(`${base}/api/demo`)).json();
    assert.equal(demoApi.indice_agenda, 80);
    assert.equal(demoApi.melhor_janela.dia_nome, "quinta");

    const post = await fetch(`${base}/api/analisar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(demoEntrada()),
    });
    assert.equal(post.status, 200);
    assert.equal((await post.json()).conflitos.length, 1);

    const invalido = await fetch(`${base}/api/analisar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(invalido.status, 400);
  } finally {
    servidor.close();
  }
});
