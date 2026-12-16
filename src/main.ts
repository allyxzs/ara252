// CLI do ARA 252: demo, analisar, grafico, serve, --version.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { PORTA, VERSAO, analisar, demo, formatar, type Entrada } from "./nucleo.ts";
import { graficoSVG } from "./grafico.ts";
import { serve } from "./servidor.ts";

const AJUDA = `ARA 252 · Calendários de Grupo — eventos e disponibilidade compartilhados

Uso:
  ara252 demo                       semana fictícia analisada (offline)
  ara252 analisar <arquivo.json>    analisa o calendário do seu grupo
  ara252 grafico [caminho.svg]      gera o gráfico (padrão: assets/grafico.svg)
  ara252 serve [--porta N]          página local em 127.0.0.1:2520
  ara252 --version
`;

function main(argv: string[]): number {
  const [comando, ...resto] = argv;
  try {
    switch (comando) {
      case undefined:
      case "-h":
      case "--help":
      case "ajuda":
        console.log(AJUDA);
        return 0;
      case "--version":
        console.log(`ara252 ${VERSAO}`);
        return 0;
      case "demo":
        console.log(formatar(demo()));
        return 0;
      case "analisar": {
        if (!resto[0]) throw new Error("uso: ara252 analisar <arquivo.json>");
        const entrada = JSON.parse(readFileSync(resto[0], "utf-8")) as Entrada;
        console.log(formatar(analisar(entrada)));
        return 0;
      }
      case "grafico": {
        const destino = resto[0] || "assets/grafico.svg";
        mkdirSync(dirname(destino) || ".", { recursive: true });
        writeFileSync(destino, graficoSVG(demo()));
        console.log(`gráfico gerado em ${destino}`);
        return 0;
      }
      case "serve": {
        let porta = PORTA;
        const pos = resto.indexOf("--porta");
        if (pos >= 0) porta = Number(resto[pos + 1]);
        if (!Number.isInteger(porta) || porta <= 0) throw new Error("porta inválida");
        serve(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n\n${AJUDA}`);
        return 2;
    }
  } catch (erro) {
    console.error(`erro: ${erro instanceof Error ? erro.message : String(erro)}`);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
