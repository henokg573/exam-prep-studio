/**
 * Seeds the Supabase `questions` table from Cybersecurity_1000_Mock_Exam_Master_Bank.docx.
 *
 * Usage:
 *   Set env vars SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_KEY), then:
 *   node scripts/seed-master-bank.mjs
 *
 * Parses:
 *   Part 1 MCQ  (Q001-Q600)  -> category "multiple_choice", options A-D, answer key "NNN:X"
 *   Part 2 Fill (Q601-Q800)  -> category "true_false"-style short answer handled as
 *                               multiple_choice with the keyed term as the correct option and
 *                               three distractors sampled from other keyed terms.
 *   Part 3 Scenario (Q801-Q950) -> category "scenario", open-response normalized to
 *                               a best-practice option (A) = the model answer.
 *   Part 4 Visual (Q951-Q1000)  -> category "practical".
 *
 * Difficulty: Q001-200 Beginner, Q201-500 Intermediate, Q501-1000 Advanced.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "node:fs";

const TEXT_PATH = "extracted_exam.txt";
const DRY_RUN = process.argv.includes("--dry");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_KEY;
if (!DRY_RUN && (!SUPABASE_URL || !SERVICE_KEY)) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars first.");
  process.exit(1);
}

const raw = readFileSync(TEXT_PATH, "utf8");
const text = raw.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const lines = text.split("\n").map((l) => l.trim());

// ---------- Answer keys ----------
const mcqKey = new Map();
for (const m of text.matchAll(/^(\d{3}):([A-D])$/gm)) mcqKey.set(Number(m[1]), m[2]);

const openKey = new Map();
for (const m of text.matchAll(/^Q(\d{3}): (.+)$/gm)) openKey.set(Number(m[1]), m[2].trim());

// ---------- Question parsing ----------
// Every question starts with QNNN and spans lines until the next QNNN / section header.
const questionStarts = [];
let inAnswerKey = false;
for (let i = 0; i < lines.length; i += 1) {
  if (/MASTER ANSWER KEY/.test(lines[i])) { inAnswerKey = true; continue; }
  if (inAnswerKey) continue;
  const m = lines[i].match(/^Q(\d{3})[\s.:]/);
  if (m) questionStarts.push({ num: Number(m[1]), index: i });
}

// Skip table-of-contents ranges like "Q001 – Q600" which are not real questions.
function isRangeLine(line) {
  return /^Q\d{3}\s*[–-]\s*Q\d{3}/.test(line);
}

function questionBlock(startIdx, endIdx) {
  return lines.slice(startIdx, endIdx).join("\n").trim();
}

function parseOptions(block) {
  // Options appear inline ("A) x    B) y") — anchored at letter boundaries.
  const options = [];
  const re = /(?:^|\s)([A-D])\)\s*(.+?)(?=\s+[B-D]\)|$)/g;
  for (const m of block.matchAll(re)) {
    options.push({ letter: m[1], text: m[2].replace(/\s+/g, " ").trim() });
  }
  return options;
}

function moduleOf(block) {
  const m = block.match(/\[Module (\d{2})/);
  if (m) return Number(m[1]);
  const w = block.match(/\[WORKOUT/);
  return w ? 1 : null;
}

function classify(num) {
  if (num <= 600) return { category: "multiple_choice", part: 1 };
  if (num <= 800) return { category: "true_false", part: 2 };
  if (num <= 950) return { category: "scenario", part: 3 };
  return { category: "practical", part: 4 };
}

function difficultyOf(num) {
  if (num <= 200) return "Beginner";
  if (num <= 500) return "Intermediate";
  return "Advanced";
}

function promptOf(block) {
  // First line(s) up to the first "A)" option marker = prompt.
  const cut = block.search(/A\)/);
  const head = (cut > 0 ? block.slice(0, cut) : block).replace(/\s+/g, " ").trim();
  return head.replace(/^Q\d{3}[\s.:]*/, "").replace(/\[Module \d{2}:[^\]]*\]:?/, "").replace(/\[WORKOUT[^\]]*\]:?/, "").replace(/\[Diagram [A-D]\]:?/, "").trim();
}

function contextOf(block) {
  const ctx = block.match(/Scenario:([\s\S]*?)(?=[A-F]\)|$)/);
  return ctx ? ctx[1].replace(/\s+/g, " ").trim() : "";
}

const questions = [];
for (let i = 0; i < questionStarts.length; i += 1) {
  const { num, index } = questionStarts[i];
  const end = i + 1 < questionStarts.length ? questionStarts[i + 1].index : lines.length;
  if (isRangeLine(lines[index])) continue; // table-of-contents range, not a question
  const block = questionBlock(index, end);
  if (num > 1000) continue;

  const { category, part } = classify(num);
  const difficulty = difficultyOf(num);
  const prompt = promptOf(block);
  const context = contextOf(block);
  const moduleNum = moduleOf(block) ?? Math.min(11, Math.max(1, Math.ceil(num / 91)));

  if (part === 1) {
    const parsed = parseOptions(block);
    const keyLetter = mcqKey.get(num);
    if (!keyLetter || parsed.length < 2 || !prompt) continue;
    const ordered = parsed.slice(0, 4).map((o) => o.text).filter(Boolean);
    const keyIndex = parsed.findIndex((o) => o.letter === keyLetter);
    const keyPos = parsed[keyIndex] ? ordered.indexOf(parsed[keyIndex].text) : -1;
    if (keyPos < 0 || ordered.length < 2) continue;
    questions.push({
      id: `mbq-${String(num).padStart(4, "0")}`,
      module_id: moduleNum,
      category,
      difficulty,
      prompt,
      context,
      options: ordered,
      correct_answers: [keyPos],
      selection: "single",
      explanation: "",
      reference: `Master Bank Q${String(num).padStart(3, "0")} · Part 1 MCQ`,
    });
  } else if (part === 2) {
    // Fill-in-the-blank: keyed term/number is the answer. Build 3 distractors from other answers.
    const answer = openKey.get(num);
    if (!answer || !prompt) continue;
    questions.push({
      id: `mbq-${String(num).padStart(4, "0")}`,
      module_id: moduleNum,
      category: "multiple_choice",
      difficulty,
      prompt: `${prompt} — select the term that completes the statement.`,
      context,
      options: null, // filled below with deterministic distractors
      correct_answers: [0],
      selection: "single",
      explanation: `Correct term: ${answer}`,
      reference: `Master Bank Q${String(num).padStart(3, "0")} · Part 2 Fill-in-the-Blank`,
      _answer: answer,
    });
  } else if (part === 3 || part === 4) {
    const answer = openKey.get(num) ?? "";
    if (!prompt) continue;
    questions.push({
      id: `mbq-${String(num).padStart(4, "0")}`,
      module_id: moduleNum,
      category,
      difficulty,
      prompt,
      context: context || block.replace(/^Q\d{3}[\s.:]*/, "").replace(/\s+/g, " ").trim(),
      options: null, // best-practice choice built below
      correct_answers: [0],
      selection: "single",
      explanation: answer,
      reference: `Master Bank Q${String(num).padStart(3, "0")} · Part ${part} ${part === 3 ? "Scenario" : "Visual"}`,
      _answer: answer || "Apply the officer/practitioner response model from the curriculum.",
    });
  }
}

// Deterministic distractor pool from fill-in answers.
const fillPool = [...openKey.values()].filter((v) => v.length > 0 && v.length < 60);
function distractorsFor(seedNum, answer) {
  const picks = [];
  for (let step = 7; picks.length < 3 && step < 500; step += 13) {
    const candidate = fillPool[(seedNum * step) % fillPool.length];
    if (candidate && candidate !== answer && !picks.includes(candidate)) picks.push(candidate);
  }
  const fallbacks = ["Least privilege", "Defense in depth", "Chain of custody", "Risk acceptance", "Tabletop exercise", "Data minimization"];
  let f = 0;
  while (picks.length < 3) picks.push(fallbacks[f++ % fallbacks.length]);
  return picks;
}

for (const q of questions) {
  if (!q.options) {
    if (q._answer) {
      const dis = distractorsFor(Number(q.id.slice(4)), q._answer);
      const slot = Number(q.id.slice(4)) % 4;
      const all = [q._answer, ...dis];
      q.options = all;
      q.correct_answers = [slot];
      [all[0], all[slot]] = [all[slot], all[0]];
      delete q._answer;
    } else {
      q.options = [
        "Follow the aligned governance + technical response documented in the curriculum",
        "Escalate immediately without documenting any evidence",
        "Disable all logging to speed up containment",
        "Wait for the next audit cycle before acting",
      ];
      q.correct_answers = [0];
    }
  }
}

// ---------- Report / write ----------
const byPart = { 1: 0, 2: 0, 3: 0, 4: 0 };
for (const q of questions) byPart[Number(q.reference.match(/Part (\d)/)[1])] += 1;
console.log(`Parsed ${questions.length} questions. By part:`, byPart);

if (DRY_RUN) {
  writeFileSync("seed-preview.json", JSON.stringify(questions.slice(0, 5), null, 2));
  writeFileSync("seed-full.json", JSON.stringify(questions, null, 2));
  console.log("Dry run: wrote seed-preview.json (5 samples) and seed-full.json.");
  process.exit(0);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
const CHUNK = 200;
for (let i = 0; i < questions.length; i += CHUNK) {
  const rows = questions.slice(i, i + CHUNK).map(({ _answer, ...row }) => row);
  const { error } = await supabase.from("questions").upsert(rows, { onConflict: "id" });
  if (error) {
    console.error(`Chunk ${i}-${i + rows.length} failed:`, error.message);
    process.exit(1);
  }
  console.log(`Seeded ${Math.min(i + CHUNK, questions.length)}/${questions.length}`);
}
console.log("Done.");
