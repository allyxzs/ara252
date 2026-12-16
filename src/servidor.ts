// Servidor local do ARA 252 — só 127.0.0.1, só biblioteca padrão.
import { createServer, type Server } from "node:http";
import { AGENTE, PORTA, analisar, demo, type Entrada } from "./nucleo.ts";
import { PAGINA } from "./pagina.ts";

export function criarServidor(): Server {
  return createServer((req, res) => {
    const enviar = (codigo: number, corpo: string, tipo = "application/json; charset=utf-8") => {
      res.writeHead(codigo, { "Content-Type": tipo });
      res.end(corpo);
    };
    const caminho = (req.url || "/").split("?")[0];
    if (req.method === "GET" && (caminho === "/" || caminho === "/index.html")) {
      enviar(200, PAGINA, "text/html; charset=utf-8");
    } else if (req.method === "GET" && caminho === "/api/health") {
      enviar(200, JSON.stringify({ ok: true, agente: AGENTE, porta: PORTA }));
    } else if (req.method === "GET" && caminho === "/api/demo") {
      enviar(200, JSON.stringify(demo()));
    } else if (req.method === "POST" && caminho === "/api/analisar") {
      const partes: Buffer[] = [];
      req.on("data", (p: Buffer) => partes.push(p));
      req.on("end", () => {
        try {
          const entrada = JSON.parse(Buffer.concat(partes).toString("utf-8")) as Entrada;
          enviar(200, JSON.stringify(analisar(entrada)));
        } catch (erro) {
          enviar(400, JSON.stringify({ erro: erro instanceof Error ? erro.message : String(erro) }));
        }
      });
    } else {
      enviar(404, JSON.stringify({ erro: "rota não encontrada" }));
    }
  });
}

export function serve(porta: number = PORTA): void {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 252 em http://127.0.0.1:${porta} (Ctrl+C para parar)`);
  });
}
