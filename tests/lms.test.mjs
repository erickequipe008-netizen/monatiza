// Rodar: npm run test:escola
import test from "node:test";
import assert from "node:assert/strict";
import { progressOf, gradeQuiz } from "../lib/lmsCore.ts";

const L = (id, m, o = {}) => ({ id, module_id: m, title: "a" + id, kind: "video", ...o });
const mods = [
  { id: 1, title: "M1", lessons: [L(11, 1), L(12, 1, { required: false })] },
  { id: 2, title: "M2", lessons: [L(21, 2), L(22, 2, { published: false })] },
];
const S = (...x) => new Set(x);

test("percentual ignora aula opcional e não publicada", () => {
  assert.equal(progressOf(mods, [], S(12, 22), S()).pct, 0);
  assert.equal(progressOf(mods, [], S(11), S()).pct, 50);
  const p = progressOf(mods, [], S(11, 21), S());
  assert.deepEqual([p.pct, p.complete, p.nextLesson], [100, true, null]);
});
test("avaliação obrigatória segura a conclusão, opcional não", () => {
  const q = (o) => [{ id: 5, module_id: null, title: "f", min_score: 70, max_attempts: null, required: true, ...o }];
  assert.equal(progressOf(mods, q(), S(11, 21), S()).complete, false);
  assert.equal(progressOf(mods, q(), S(11, 21), S(5)).complete, true);
  assert.equal(progressOf(mods, q({ required: false }), S(11, 21), S()).complete, true);
});
test("módulos em ordem: o segundo só abre com o primeiro concluído", () => {
  assert.equal(progressOf(mods, [], S(), S(), true).modules[2].locked, true);
  assert.equal(progressOf(mods, [], S(11), S(), true).modules[2].locked, false);
  assert.equal(progressOf(mods, [], S(), S(), false).modules[2].locked, false);
  const quiz = [{ id: 9, module_id: 1, title: "q", min_score: 70, max_attempts: 1, required: true }];
  assert.equal(progressOf(mods, quiz, S(11), S(), true).modules[2].locked, true);
  assert.equal(progressOf(mods, quiz, S(11), S(9), true).modules[2].locked, false);
});
test("curso vazio nunca fica concluído; só opcionais contam todas", () => {
  assert.deepEqual([progressOf([], [], S(), S()).pct, progressOf([], [], S(), S()).complete], [0, false]);
  const opt = [{ id: 1, title: "x", lessons: [L(1, 1, { required: false }), L(2, 1, { required: false })] }];
  assert.equal(progressOf(opt, [], S(1), S()).pct, 50);
});
test("correção: acertos, em branco, falso e discursiva", () => {
  const Q = [
    { id: 1, kind: "multipla", prompt: "p", options: ["a", "b"], correct: 0 },
    { id: 2, kind: "vf", prompt: "p", options: [], correct: 1 },
  ];
  assert.deepEqual([gradeQuiz(Q, { 1: 0, 2: 1 }, 70).score, gradeQuiz(Q, { 1: 0, 2: 1 }, 70).passed], [100, true]);
  assert.equal(gradeQuiz(Q, {}, 0).score, 0); // em branco não vale como a primeira opção
  assert.equal(gradeQuiz(Q, { 1: "0", 2: "0" }, 70).passed, false);
  const g = gradeQuiz([...Q, { id: 3, kind: "discursiva", prompt: "d", options: [], correct: null }], { 1: 0, 2: 1, 3: "texto" }, 70);
  assert.deepEqual([g.status, g.score, g.passed], ["aguardando", null, null]);
});
