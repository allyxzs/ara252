import assert from "node:assert/strict";
import test from "node:test";
import {
  analisar,
  demo,
  formatar,
  horaParaMinutos,
  mascarar,
  minutosParaHora,
} from "../src/nucleo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("demo determinística e valores conferidos", () => {
  const a = demo();
  assert.deepEqual(a, demo());
  assert.equal(a.total_pessoas, 5);
  assert.equal(a.indice_agenda, 80);
  assert.equal(a.janelas_livres.length, 11);
  assert.deepEqual(a.melhor_janela, {
    dia: 3,
    dia_nome: "quinta",
    inicio: "11:00",
    fim: "20:00",
    minutos: 540,
  });
  assert.equal(a.conflitos.length, 1);
  assert.equal(a.conflitos[0].pessoa, "gabi");
  assert.equal(a.pessoas[1].horas_ocupadas, 24); // rafa
});

test("janela comum cruza todos os ocupados", () => {
  const a = analisar({
    pessoas: [
      { nome: "a", ocupados: [{ dia: 0, inicio: "08:00", fim: "10:00" }] },
      { nome: "b", ocupados: [{ dia: 0, inicio: "09:00", fim: "11:00" }] },
    ],
    duracao_min: 60,
  });
  const segunda = a.janelas_livres.filter((j) => j.dia === 0);
  assert.deepEqual(segunda, [
    { dia: 0, dia_nome: "segunda", inicio: "11:00", fim: "20:00", minutos: 540 },
  ]);
  assert.deepEqual(a.ocupados_por_dia[0].blocos, [{ inicio: "08:00", fim: "11:00" }]);
});

test("duração mínima filtra janelas curtas", () => {
  const a = analisar({
    pessoas: [{ nome: "a", ocupados: [{ dia: 0, inicio: "09:00", fim: "19:00" }] }],
    duracao_min: 120,
  });
  assert.equal(a.janelas_livres.filter((j) => j.dia === 0).length, 0);
});

test("conflito de evento e participante desconhecido", () => {
  const a = analisar({
    pessoas: [{ nome: "a", ocupados: [{ dia: 1, inicio: "10:00", fim: "12:00" }] }],
    eventos: [
      { titulo: "Reunião", dia: 1, inicio: "11:00", fim: "12:00", participantes: ["a", "zé"] },
    ],
  });
  assert.equal(a.conflitos.length, 2);
  assert.match(a.conflitos[0].detalhe, /ocupado/);
  assert.match(a.conflitos[1].detalhe, /não está no grupo/);
});

test("segredo mascarado em toda saída", () => {
  const a = demo();
  const tudo = JSON.stringify(a) + formatar(a);
  assert.ok(!tudo.includes("exemplo-secreto-5"));
  assert.ok(tudo.includes("token=••••"));
  assert.equal(mascarar("Bearer abc123"), "Bearer ••••");
  assert.ok(!mascarar("maria@exemplo.com").includes("maria@exemplo.com"));
});

test("entradas inválidas", () => {
  assert.throws(() => analisar({ pessoas: [] }));
  assert.throws(() =>
    analisar({ pessoas: [{ nome: "a", ocupados: [{ dia: 9, inicio: "08:00", fim: "09:00" }] }] }),
  );
  assert.throws(() =>
    analisar({ pessoas: [{ nome: "a", ocupados: [{ dia: 0, inicio: "10:00", fim: "09:00" }] }] }),
  );
  assert.throws(() => horaParaMinutos("25:00"));
  assert.throws(() => horaParaMinutos("dez horas"));
});

test("horas ida e volta", () => {
  assert.equal(minutosParaHora(horaParaMinutos("08:30")), "08:30");
  assert.equal(horaParaMinutos("20:00"), 1200);
});

test("gráfico e formatar", () => {
  const svg = graficoSVG(demo());
  assert.equal(svg, graficoSVG(demo()));
  assert.ok(svg.includes("ARA 252"));
  assert.ok(svg.includes("quinta 11:00–20:00"));
  assert.ok(formatar(demo()).includes("índice de agenda 80/100"));
  assert.ok(formatar(demo()).includes("← melhor"));
});
