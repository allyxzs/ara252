// ARA 252 — Calendários de Grupo.
// Eventos e disponibilidade compartilhados: cruza os horários
// ocupados de todo o grupo, encontra as janelas livres comuns da
// semana, aponta conflitos dos eventos marcados e sugere o melhor
// horário. Tudo local, só biblioteca padrão do Node.

export const VERSAO = "1.0.0";
export const AGENTE = "ara252";
export const PORTA = 2520;
export const DATA_REFERENCIA = "2026-12-16";
export const DIAS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];

export interface Ocupado {
  dia: number; // 0 = segunda … 6 = domingo
  inicio: string; // "HH:MM"
  fim: string;
  titulo?: string;
}

export interface Pessoa {
  nome: string;
  ocupados: Ocupado[];
}

export interface Evento {
  titulo: string;
  dia: number;
  inicio: string;
  fim: string;
  participantes: string[];
}

export interface Entrada {
  grupo?: string;
  semana_inicio?: string;
  janela?: { inicio: string; fim: string };
  duracao_min?: number;
  pessoas: Pessoa[];
  eventos?: Evento[];
}

export interface JanelaLivre {
  dia: number;
  dia_nome: string;
  inicio: string;
  fim: string;
  minutos: number;
}

export interface Conflito {
  evento: string;
  pessoa: string;
  detalhe: string;
}

export interface Analise {
  agente: string;
  grupo: string;
  semana_inicio: string;
  janela: { inicio: string; fim: string };
  duracao_min: number;
  total_pessoas: number;
  pessoas: { nome: string; horas_ocupadas: number; compromissos: number }[];
  ocupados_por_dia: { dia: number; dia_nome: string; blocos: { inicio: string; fim: string }[] }[];
  janelas_livres: JanelaLivre[];
  melhor_janela: JanelaLivre | null;
  eventos: Evento[];
  conflitos: Conflito[];
  indice_agenda: number;
  recomendacoes: string[];
}

export function mascarar(texto: string): string {
  return String(texto)
    .replace(/\b(token|senha|password|segredo|api[_-]?key|chave)\s*[:=]\s*\S+/gi, "$1=••••")
    .replace(/\bBearer\s+\S+/gi, "Bearer ••••")
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, (m) => m[0] + "•••@•••")
    .replace(/\b\d{9,}\b/g, "••••");
}

export function horaParaMinutos(hora: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora).trim());
  if (!m) throw new Error(`hora inválida: ${hora} (use HH:MM)`);
  const total = Number(m[1]) * 60 + Number(m[2]);
  if (Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(`hora inválida: ${hora}`);
  return total;
}

export function minutosParaHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

interface Bloco { inicio: number; fim: number }

function fundir(blocos: Bloco[]): Bloco[] {
  const ordenados = [...blocos].sort((a, b) => a.inicio - b.inicio || a.fim - b.fim);
  const fundidos: Bloco[] = [];
  for (const b of ordenados) {
    const ultimo = fundidos[fundidos.length - 1];
    if (ultimo && b.inicio <= ultimo.fim) {
      ultimo.fim = Math.max(ultimo.fim, b.fim);
    } else {
      fundidos.push({ ...b });
    }
  }
  return fundidos;
}

function validarBloco(dia: number, inicio: string, fim: string, rotulo: string): Bloco {
  if (!Number.isInteger(dia) || dia < 0 || dia > 6) {
    throw new Error(`${rotulo}: dia fora de 0–6 (segunda a domingo)`);
  }
  const bloco = { inicio: horaParaMinutos(inicio), fim: horaParaMinutos(fim) };
  if (bloco.fim <= bloco.inicio) throw new Error(`${rotulo}: fim deve ser depois do início`);
  return bloco;
}

export function analisar(entrada: Entrada): Analise {
  if (!entrada || !Array.isArray(entrada.pessoas) || entrada.pessoas.length === 0) {
    throw new Error("informe ao menos uma pessoa em 'pessoas'");
  }
  const grupo = mascarar(entrada.grupo?.trim() || "Grupo sem nome");
  const semanaInicio = entrada.semana_inicio || "2026-12-14";
  const janela = {
    inicio: entrada.janela?.inicio || "08:00",
    fim: entrada.janela?.fim || "20:00",
  };
  const janelaMin = {
    inicio: horaParaMinutos(janela.inicio),
    fim: horaParaMinutos(janela.fim),
  };
  if (janelaMin.fim <= janelaMin.inicio) throw new Error("janela do dia inválida");
  const duracao = entrada.duracao_min ?? 60;
  if (!(duracao > 0)) throw new Error("duracao_min deve ser positiva");

  const ocupadosPorDia: Bloco[][] = Array.from({ length: 7 }, () => []);
  const pessoas: Analise["pessoas"] = [];
  const porNome = new Map<string, { nome: string; blocos: (Bloco & { dia: number })[] }>();

  for (const pessoa of entrada.pessoas) {
    const nome = mascarar(String(pessoa.nome || "").trim());
    if (!nome) throw new Error("pessoa sem nome");
    if (porNome.has(nome)) throw new Error(`pessoa repetida: ${nome}`);
    const blocos: (Bloco & { dia: number })[] = [];
    let minutos = 0;
    for (const o of pessoa.ocupados || []) {
      const bloco = validarBloco(o.dia, o.inicio, o.fim, `compromisso de ${nome}`);
      blocos.push({ ...bloco, dia: o.dia });
      ocupadosPorDia[o.dia].push(bloco);
      minutos += bloco.fim - bloco.inicio;
    }
    porNome.set(nome, { nome, blocos });
    pessoas.push({
      nome,
      horas_ocupadas: Math.round((minutos / 60) * 10) / 10,
      compromissos: blocos.length,
    });
  }

  const janelas: JanelaLivre[] = [];
  const ocupadosResumo: Analise["ocupados_por_dia"] = [];
  for (let dia = 0; dia < 7; dia++) {
    const fundidos = fundir(ocupadosPorDia[dia])
      .map((b) => ({
        inicio: Math.max(b.inicio, janelaMin.inicio),
        fim: Math.min(b.fim, janelaMin.fim),
      }))
      .filter((b) => b.fim > b.inicio);
    ocupadosResumo.push({
      dia,
      dia_nome: DIAS[dia],
      blocos: fundidos.map((b) => ({
        inicio: minutosParaHora(b.inicio),
        fim: minutosParaHora(b.fim),
      })),
    });
    let cursor = janelaMin.inicio;
    for (const b of [...fundidos, { inicio: janelaMin.fim, fim: janelaMin.fim }]) {
      if (b.inicio - cursor >= duracao) {
        janelas.push({
          dia,
          dia_nome: DIAS[dia],
          inicio: minutosParaHora(cursor),
          fim: minutosParaHora(b.inicio),
          minutos: b.inicio - cursor,
        });
      }
      cursor = Math.max(cursor, b.fim);
    }
  }
  const melhor = janelas.length
    ? [...janelas].sort((a, b) => b.minutos - a.minutos || a.dia - b.dia)[0]
    : null;

  const eventos: Evento[] = (entrada.eventos || []).map((e) => {
    validarBloco(e.dia, e.inicio, e.fim, `evento ${e.titulo}`);
    return {
      titulo: mascarar(String(e.titulo || "Evento sem título")),
      dia: e.dia,
      inicio: e.inicio,
      fim: e.fim,
      participantes: (e.participantes || []).map((p) => mascarar(String(p))),
    };
  });

  const conflitos: Conflito[] = [];
  for (const evento of eventos) {
    const blocoEvento = {
      inicio: horaParaMinutos(evento.inicio),
      fim: horaParaMinutos(evento.fim),
    };
    for (const participante of evento.participantes) {
      const pessoa = porNome.get(participante);
      if (!pessoa) {
        conflitos.push({
          evento: evento.titulo,
          pessoa: participante,
          detalhe: "participante não está no grupo",
        });
        continue;
      }
      for (const b of pessoa.blocos) {
        if (b.dia === evento.dia && b.inicio < blocoEvento.fim && blocoEvento.inicio < b.fim) {
          conflitos.push({
            evento: evento.titulo,
            pessoa: participante,
            detalhe: `ocupado(a) das ${minutosParaHora(b.inicio)} às ${minutosParaHora(b.fim)}`,
          });
        }
      }
    }
  }

  let indice = 30;
  if (melhor) indice += Math.min(40, Math.round(melhor.minutos / 6));
  indice += Math.min(20, janelas.length * 2);
  indice -= Math.min(30, conflitos.length * 10);
  indice = Math.max(0, Math.min(100, indice));

  const recomendacoes: string[] = [];
  if (melhor) {
    recomendacoes.push(
      `Melhor janela comum: ${melhor.dia_nome} das ${melhor.inicio} às ${melhor.fim} (${melhor.minutos} min livres para todo o grupo).`,
    );
  } else {
    recomendacoes.push(
      `Nenhuma janela comum de ${duracao} min nesta semana — tentem duração menor ou outra semana.`,
    );
  }
  if (conflitos.length) {
    recomendacoes.push(
      `${conflitos.length} conflito(s) nos eventos marcados: remarcar ou trocar participantes.`,
    );
  }
  const maisOcupada = [...pessoas].sort((a, b) => b.horas_ocupadas - a.horas_ocupadas)[0];
  if (maisOcupada && maisOcupada.horas_ocupadas >= 30) {
    recomendacoes.push(
      `${maisOcupada.nome} está com ${maisOcupada.horas_ocupadas}h ocupadas na semana — cuidado para não sobrecarregar.`,
    );
  }

  return {
    agente: AGENTE,
    grupo,
    semana_inicio: semanaInicio,
    janela,
    duracao_min: duracao,
    total_pessoas: pessoas.length,
    pessoas,
    ocupados_por_dia: ocupadosResumo,
    janelas_livres: janelas,
    melhor_janela: melhor,
    eventos,
    conflitos,
    indice_agenda: indice,
    recomendacoes,
  };
}

export function demoEntrada(): Entrada {
  return {
    grupo: "Turma do mutirão",
    semana_inicio: "2026-12-14",
    janela: { inicio: "08:00", fim: "20:00" },
    duracao_min: 60,
    pessoas: [
      { nome: "lia", ocupados: [
        { dia: 0, inicio: "09:00", fim: "12:00", titulo: "trabalho" },
        { dia: 2, inicio: "14:00", fim: "18:00", titulo: "aula" },
        { dia: 5, inicio: "08:00", fim: "10:00", titulo: "feira" },
      ]},
      { nome: "rafa", ocupados: [
        { dia: 0, inicio: "08:00", fim: "17:00", titulo: "trabalho" },
        { dia: 1, inicio: "08:00", fim: "17:00", titulo: "trabalho" },
        { dia: 5, inicio: "12:00", fim: "18:00", titulo: "jogo" },
      ]},
      { nome: "gabi", ocupados: [
        { dia: 1, inicio: "10:00", fim: "12:00", titulo: "dentista" },
        { dia: 3, inicio: "09:00", fim: "11:00", titulo: "curso" },
        { dia: 5, inicio: "08:00", fim: "12:00", titulo: "plantão" },
      ]},
      { nome: "bento", ocupados: [
        { dia: 2, inicio: "08:00", fim: "12:00", titulo: "trabalho" },
        { dia: 4, inicio: "13:00", fim: "19:00", titulo: "trabalho" },
      ]},
      { nome: "seu antonio", ocupados: [
        { dia: 0, inicio: "07:00", fim: "09:00", titulo: "padaria" },
        { dia: 6, inicio: "10:00", fim: "12:00", titulo: "missa" },
      ]},
    ],
    eventos: [
      { titulo: "Reunião do mutirão", dia: 5, inicio: "10:00", fim: "11:00",
        participantes: ["lia", "rafa", "gabi", "bento"] },
      { titulo: "Pintura dos bancos", dia: 5, inicio: "14:00", fim: "16:00",
        participantes: ["lia", "bento", "seu antonio"] },
      { titulo: "Entrega das mudas (token=exemplo-secreto-5)", dia: 4,
        inicio: "10:00", fim: "11:00", participantes: ["lia", "gabi"] },
    ],
  };
}

export function demo(): Analise {
  return analisar(demoEntrada());
}

export function formatar(a: Analise): string {
  const linhas: string[] = [
    `ARA 252 · Calendários de Grupo — ${a.grupo} (semana de ${a.semana_inicio})`,
    `${a.total_pessoas} pessoas · janela ${a.janela.inicio}–${a.janela.fim} · ` +
      `índice de agenda ${a.indice_agenda}/100`,
    "",
    "Ocupação da semana:",
  ];
  for (const p of a.pessoas) {
    linhas.push(`  ${p.nome} — ${p.horas_ocupadas}h ocupadas em ${p.compromissos} compromissos`);
  }
  linhas.push("", `Janelas livres comuns (≥ ${a.duracao_min} min):`);
  if (!a.janelas_livres.length) linhas.push("  nenhuma nesta semana");
  for (const j of a.janelas_livres) {
    const marca = a.melhor_janela && j.dia === a.melhor_janela.dia &&
      j.inicio === a.melhor_janela.inicio ? " ← melhor" : "";
    linhas.push(`  ${j.dia_nome} ${j.inicio}–${j.fim} (${j.minutos} min)${marca}`);
  }
  linhas.push("", "Eventos marcados:");
  for (const e of a.eventos) {
    linhas.push(`  ${DIAS[e.dia]} ${e.inicio}–${e.fim} · ${e.titulo} (${e.participantes.join(", ")})`);
  }
  if (a.conflitos.length) {
    linhas.push("", "Conflitos:");
    for (const c of a.conflitos) {
      linhas.push(`  ${c.evento}: ${c.pessoa} — ${c.detalhe}`);
    }
  }
  linhas.push("", "Recomendações:");
  for (const r of a.recomendacoes) linhas.push(`  - ${r}`);
  return linhas.join("\n");
}
