// Gráfico SVG determinístico: minutos livres comuns por dia, roxo.
import { DIAS, type Analise } from "./nucleo.ts";

function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function graficoSVG(a: Analise): string {
  const livresPorDia = DIAS.map((nome, dia) => ({
    nome,
    minutos: a.janelas_livres
      .filter((j) => j.dia === dia)
      .reduce((soma, j) => soma + j.minutos, 0),
  }));
  const maximo = Math.max(1, ...livresPorDia.map((d) => d.minutos));
  const partes: string[] = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="880" height="420" viewBox="0 0 880 420">',
    '<rect width="100%" height="100%" fill="#1b0f2e"/>',
    '<text x="40" y="52" font-family="sans-serif" font-size="26" font-weight="bold" fill="#f5f0ff">ARA 252 · Calendários de Grupo</text>',
    `<text x="40" y="82" font-family="sans-serif" font-size="16" fill="#c4b5fd">${escapar(a.grupo)} — minutos livres comuns por dia</text>`,
  ];
  let x = 60;
  for (const d of livresPorDia) {
    const altura = Math.round((220 * d.minutos) / maximo);
    const melhor = a.melhor_janela?.dia_nome === d.nome;
    partes.push(
      `<rect x="${x}" y="${340 - altura}" width="76" height="${altura}" rx="10" fill="${melhor ? "#a3e635" : "#8b5cf6"}"/>`,
      `<text x="${x + 38}" y="${330 - altura}" font-family="sans-serif" font-size="17" font-weight="bold" text-anchor="middle" fill="#f5f0ff">${d.minutos}</text>`,
      `<text x="${x + 38}" y="366" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#ddd6fe">${d.nome.slice(0, 3)}</text>`,
    );
    x += 112;
  }
  partes.push(
    `<text x="40" y="400" font-family="sans-serif" font-size="15" fill="#c4b5fd">melhor janela: ${a.melhor_janela ? `${a.melhor_janela.dia_nome} ${a.melhor_janela.inicio}–${a.melhor_janela.fim}` : "nenhuma"} · índice de agenda ${a.indice_agenda}/100</text>`,
    "</svg>",
  );
  return partes.join("\n") + "\n";
}
