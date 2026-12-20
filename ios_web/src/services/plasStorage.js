/**
 * VerilogPLAS Storage & SHA-256 Evaluation Service
 * 100% parity with Flutter PlasStorageService & PlasEvaluatorService.
 */
import { sha256Hex } from './sha256.js';

const RECORD_PREFIX = 'plas_rec:';
const KEYS_ORDER_KEY = 'plas_rec_keys_order';
const STUDENT_ID_KEY = 'plas_student_id';
const STUDENT_NAME_KEY = 'plas_student_name';
const COURSE_NAME_KEY = 'plas_course_name';

export const DEFAULT_COURSE_NAME = 'Hardware Description Language (Verilog HDL)';

export const ProblemStatus = Object.freeze({
  NOT_ATTEMPTED: 'notAttempted',
  TRIED: 'tried',
  COMPLETED: 'completed'
});

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatDateTimeStandard(dt) {
  const d = dt instanceof Date ? dt : new Date();
  return (
    `${String(d.getFullYear()).padStart(4, '0')}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ` +
    `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
  );
}

export function computeHash(input) {
  return sha256Hex(String(input)).toLowerCase();
}

export function verifyAnswer({ userAnswer, statementId, inputIndex, expectedHash }) {
  if (!expectedHash) return false;
  const expected = String(expectedHash).toLowerCase();
  const ans = String(userAnswer ?? '');

  if (computeHash(`${ans}${statementId}${inputIndex}`) === expected) {
    return true;
  }

  const trimmed = ans.trim();
  if (trimmed !== ans && computeHash(`${trimmed}${statementId}${inputIndex}`) === expected) {
    return true;
  }
  return false;
}

export function evaluateProblem(problem, userAnswers, now = new Date()) {
  const inputs = problem.inputs || [];
  let correctCount = 0;
  const blankResults = [];
  const statementId = String(problem.statement ?? problem.id);

  for (const blank of inputs) {
    const answer = String(userAnswers[blank.index] ?? '');
    const isCorrect = verifyAnswer({
      userAnswer: answer,
      statementId,
      inputIndex: blank.index,
      expectedHash: blank.ans_hash || ''
    });
    if (isCorrect) correctCount++;
    blankResults.push({
      index: blank.index,
      userAnswer: answer,
      isCorrect,
      placeholder: String(blank.placeholder ?? blank.index)
    });
  }

  const totalCount = inputs.length;
  const accuracyRate = totalCount > 0 ? (correctCount / totalCount) * 100 : 0.0;
  const accuracyRateString = `${accuracyRate.toFixed(2)}%`;
  const storageKey = `${statementId}\t${formatDateTimeStandard(now)}`;
  const itemsStr = blankResults.map((r) => `${r.userAnswer}${r.isCorrect ? '[o]' : '[x]'}`).join(',');
  const storageValue = `\t${itemsStr}, Accuracy:${accuracyRateString}`;

  return {
    statementId,
    totalQuestions: totalCount,
    correctAnswers: correctCount,
    accuracyRate,
    accuracyRateString,
    blankResults,
    timestamp: now,
    storageKey,
    storageValue,
    isAllCorrect: correctCount === totalCount && totalCount > 0
  };
}

function getKeysOrder() {
  try {
    const raw = localStorage.getItem(KEYS_ORDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttempt(evalResult) {
  const key = evalResult.storageKey;
  const value = evalResult.storageValue;
  localStorage.setItem(`${RECORD_PREFIX}${key}`, value);

  const keys = getKeysOrder();
  if (!keys.includes(key)) {
    keys.push(key);
    localStorage.setItem(KEYS_ORDER_KEY, JSON.stringify(keys));
  }
}

export function getAllRecords() {
  const keys = getKeysOrder();
  const records = [];
  for (const k of keys) {
    const val = localStorage.getItem(`${RECORD_PREFIX}${k}`);
    if (val !== null) {
      records.push({ key: k, value: val });
    }
  }
  return records;
}

export function getProblemsStatus() {
  const records = getAllRecords();
  const statusMap = {};
  for (const rec of records) {
    const problemId = rec.key.split('\t')[0].trim();
    const hasError = rec.value.includes('[x]');
    if (!hasError) {
      statusMap[problemId] = ProblemStatus.COMPLETED;
    } else if (statusMap[problemId] !== ProblemStatus.COMPLETED) {
      statusMap[problemId] = ProblemStatus.TRIED;
    }
  }
  return statusMap;
}

export function clearRecords() {
  const keys = getKeysOrder();
  for (const k of keys) {
    localStorage.removeItem(`${RECORD_PREFIX}${k}`);
  }
  localStorage.removeItem(KEYS_ORDER_KEY);
}

export function getStudentId() {
  return localStorage.getItem(STUDENT_ID_KEY) || '';
}

export function setStudentId(val) {
  localStorage.setItem(STUDENT_ID_KEY, String(val || '').trim());
}

export function getStudentName() {
  return localStorage.getItem(STUDENT_NAME_KEY) || '';
}

export function setStudentName(val) {
  localStorage.setItem(STUDENT_NAME_KEY, String(val || '').trim());
}

export function getCourseName() {
  const saved = localStorage.getItem(COURSE_NAME_KEY);
  return saved && saved.trim() ? saved.trim() : DEFAULT_COURSE_NAME;
}

export function setCourseName(val) {
  localStorage.setItem(COURSE_NAME_KEY, String(val || '').trim());
}

export function generateRecordText(studentId) {
  const uid = String(studentId || '').trim();
  if (!uid) return 'Fill in Student ID';
  if (uid.toLowerCase() === 'r207clear') {
    clearRecords();
    return 'Records cleared via r207clear';
  }
  const records = getAllRecords();
  if (records.length === 0) {
    return 'No records found. Please answer some problems first.';
  }
  const hashid = computeHash(`${uid}\t${records[0].key}`);
  const lines = [hashid];
  for (const rec of records) {
    lines.push(`${uid}\t${rec.key}${rec.value}`);
  }
  return lines.join('\n');
}
