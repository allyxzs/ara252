# ARA 252 — Calendários de Grupo

![Demonstração do ARA 252](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo: calendário roxo com janela livre em lima">

**Eventos e disponibilidade compartilhados — acha a janela em que o
grupo inteiro está livre, sem mandar a agenda de ninguém para a nuvem.**

O ARA 252 cruza os horários ocupados de cada pessoa do grupo e
devolve: as **janelas livres comuns** da semana (com duração mínima
configurável), a **melhor janela**, os **conflitos** dos eventos já
marcados (participante ocupado naquele horário), a ocupação de cada
pessoa e um índice de agenda de 0 a 100. É TypeScript com type
stripping nativo do Node 22+, zero dependências.

> **Ressalva honesta:** o ARA 252 lê o retrato da semana que você
> informar; ele não sincroniza com Google Agenda, Outlook ou
> qualquer serviço externo, nem envia convites. Quem marca o evento
> continua sendo o grupo — aqui vocês descobrem quando dá.

## O que ele faz

- **Janelas livres comuns** — interseção real da disponibilidade de
  todo o grupo dentro da janela do dia (padrão 08:00–20:00).
- **Melhor janela** — a maior janela livre da semana, destacada.
- **Conflitos** — evento marcado com participante ocupado (ou fora do
  grupo) aparece com o detalhe do choque.
- **Ocupação por pessoa** — horas ocupadas e nº de compromissos, com
  alerta de sobrecarga.
- **Índice de agenda** — combina tamanho da melhor janela, nº de
  janelas e conflitos.
- **Segredos mascarados** — `token=••••`, `Bearer ••••`, e-mails e
  números longos nunca aparecem por inteiro em saída, UI ou log.

## Formato de entrada (JSON)

```json
{
  "grupo": "Turma do mutirão",
  "semana_inicio": "2026-12-14",
  "janela": {"inicio": "08:00", "fim": "20:00"},
  "duracao_min": 60,
  "pessoas": [
    {"nome": "lia",
     "ocupados": [{"dia": 0, "inicio": "09:00", "fim": "12:00", "titulo": "trabalho"}]}
  ],
  "eventos": [
    {"titulo": "Reunião do mutirão", "dia": 5, "inicio": "10:00",
     "fim": "11:00", "participantes": ["lia", "rafa"]}
  ]
}
```

`dia`: 0 = segunda … 6 = domingo. Veja o arquivo completo em
`exemplo/grupo-exemplo.json`.

## Demonstração (valores conferidos)

```console
$ ./bin/ara252 demo
ARA 252 · Calendários de Grupo — Turma do mutirão (semana de 2026-12-14)
5 pessoas · janela 08:00–20:00 · índice de agenda 80/100

Ocupação da semana:
  lia — 9h ocupadas em 3 compromissos
  rafa — 24h ocupadas em 3 compromissos
  gabi — 8h ocupadas em 3 compromissos
  bento — 10h ocupadas em 2 compromissos
  seu antonio — 4h ocupadas em 2 compromissos

Janelas livres comuns (≥ 60 min):
  segunda 17:00–20:00 (180 min)
  terça 17:00–20:00 (180 min)
  quarta 12:00–14:00 (120 min)
  quarta 18:00–20:00 (120 min)
  quinta 08:00–09:00 (60 min)
  quinta 11:00–20:00 (540 min) ← melhor
  sexta 08:00–13:00 (300 min)
  sexta 19:00–20:00 (60 min)
  sábado 18:00–20:00 (120 min)
  domingo 08:00–10:00 (120 min)
  domingo 12:00–20:00 (480 min)

Eventos marcados:
  sábado 10:00–11:00 · Reunião do mutirão (lia, rafa, gabi, bento)
  sábado 14:00–16:00 · Pintura dos bancos (lia, bento, seu antonio)
  sexta 10:00–11:00 · Entrega das mudas (token=•••• (lia, gabi)

Conflitos:
  Reunião do mutirão: gabi — ocupado(a) das 08:00 às 12:00

Recomendações:
  - Melhor janela comum: quinta das 11:00 às 20:00 (540 min livres para todo o grupo).
  - 1 conflito(s) nos eventos marcados: remarcar ou trocar participantes.
```

A demo embutida (simulação local, semana de 2026-12-14) é a "Turma do
mutirão": **5 pessoas**, **11 janelas livres** de pelo menos 60 min,
melhor janela **quinta 11:00–20:00** (540 min), **1 conflito** (a
reunião de sábado bate com o plantão da gabi) e **índice de agenda
80/100**.

![Interface: roxo vidro, semana em grade com janela comum em lima](assets/print.png)

![Gráfico de minutos livres comuns por dia](assets/grafico.svg)

## Como rodar

Pré-requisito: Node 22.18+. Sem dependências externas.

```bash
./bin/ara252 demo                                  # ensaio offline
./bin/ara252 analisar exemplo/grupo-exemplo.json
./bin/ara252 grafico                               # regenera assets/grafico.svg
./bin/ara252 serve                                 # http://127.0.0.1:2520
./bin/ara252 --version
```

## Interface web

Roxo vidro sobre fundo ameixa escuro: a **semana em grade** mostra os
blocos ocupados em roxo e as **janelas livres comuns em lima**, com o
dia da melhor janela destacado; as pílulas no topo destacam cada dia.
Números grandes mostram melhor janela, índice, janelas e conflitos.

## API JSON (local)

| Rota | O que devolve |
| --- | --- |
| `GET /api/health` | `{"ok": true, "agente": "ara252", "porta": 2520}` |
| `GET /api/demo` | análise completa da semana fictícia |
| `POST /api/analisar` | análise do JSON enviado no corpo |

## Testes

```bash
make check   # node --test + gráfico byte a byte + demo + exemplo
```

## Privacidade

Servidor só em `127.0.0.1:2520`, sem rede externa, sem CDN, sem
telemetria. As agendas não saem da sua máquina; segredos na entrada
são mascarados antes de qualquer saída.

## Licença

MIT © 2026 allyxzs — veja `LICENSE`.
