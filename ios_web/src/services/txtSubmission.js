/**
 * VerilogPLAS TXT Submission & Native iOS Share / Export Service
 */
import {
  DEFAULT_COURSE_NAME,
  computeHash,
  formatDateTimeStandard,
  getAllRecords
} from './plasStorage.js';

export function parseStorageValueAnswers(rawValue) {
  const trimmedVal = String(rawValue || '').trim();
  const commaAccIdx = trimmedVal.lastIndexOf(', Accuracy:');
  const itemsStr = commaAccIdx !== -1 ? trimmedVal.substring(0, commaAccIdx) : trimmedVal;

  const regex = /(.*?)(?:\[([ox])\])(?:,\s*|$)/g;
  const results = [];
  let match;
  while ((match = regex.exec(itemsStr)) !== null) {
    if (match[0] === '') break;
    results.push({
      answer: (match[1] || '').trim(),
      isCorrect: (match[2] || 'x').toLowerCase() === 'o'
    });
  }
  return results;
}

export function parseTimestamp(timestampStr) {
  try {
    const parts = String(timestampStr || '').trim().split(' ');
    if (parts.length === 2) {
      const d = parts[0].split('-').map(Number);
      const t = parts[1].split(':').map(Number);
      if (d.length === 3 && t.length >= 2) {
        return new Date(d[0], d[1] - 1, d[2], t[0], t[1], t[2] || 0);
      }
    }
  } catch {
    // fallback
  }
  return new Date();
}

export function calculateGrade(accuracyRate) {
  if (accuracyRate >= 90.0) return 'EXCELLENT (A)';
  if (accuracyRate >= 80.0) return 'VERY GOOD (B+)';
  if (accuracyRate >= 70.0) return 'GOOD (B)';
  if (accuracyRate >= 60.0) return 'SATISFACTORY (C)';
  return 'NEEDS IMPROVEMENT (D)';
}

export function formatDateTimeHuman(dt) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${days[dt.getDay()]}, ${pad2(dt.getDate())} ${months[dt.getMonth()]} ${dt.getFullYear()}, ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}:${pad2(dt.getSeconds())}`;
}

export function parseGroupedRecords(problems) {
  const rawRecords = getAllRecords();
  const nameMap = {};
  for (const p of problems) {
    nameMap[String(p.statement ?? p.id)] = p.name;
  }

  const grouped = {};
  for (const rec of rawRecords) {
    const parts = rec.key.split('\t');
    const statementId = parts[0].trim();
    const timestamp = parts.length > 1 ? parts[1].trim() : '';
    const answers = parseStorageValueAnswers(rec.value);

    let accuracy = 0;
    const accMatch = rec.value.match(/Accuracy:\s*([\d.]+)%/);
    if (accMatch) {
      accuracy = parseFloat(accMatch[1]) || 0;
    } else if (answers.length > 0) {
      accuracy = (answers.filter((a) => a.isCorrect).length / answers.length) * 100;
    }

    if (!grouped[statementId]) grouped[statementId] = [];
    grouped[statementId].push({ timestamp, accuracy, answers });
  }

  return Object.keys(grouped)
    .sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0))
    .map((statementId) => {
      const attempts = grouped[statementId];
      const latest = attempts[attempts.length - 1];
      return {
        problemId: statementId,
        problemName: nameMap[statementId] || `Problem ${statementId}`,
        timestamp: latest.timestamp,
        accuracy: latest.accuracy,
        answers: latest.answers,
        totalAttempts: attempts.length
      };
    });
}

export function buildSubmissionData({ problems, studentId, studentName, courseName, now = new Date() }) {
  const uid = String(studentId || '').trim();
  const name = String(studentName || '').trim();
  const course =
    !courseName || !String(courseName).trim()
      ? DEFAULT_COURSE_NAME
      : String(courseName).trim();

  const records = getAllRecords();
  const sessionHash =
    records.length > 0 ? computeHash(`${uid}\t${records[0].key}`) : 'NO_ATTEMPT_HASH';

  const groupedAttempts = {};
  for (const rec of records) {
    const statementId = rec.key.split('\t')[0].trim();
    if (!groupedAttempts[statementId]) groupedAttempts[statementId] = [];
    groupedAttempts[statementId].push(rec);
  }

  const problemSummaries = [];
  let totalQuestionsAnswered = 0;
  let totalCorrectAnswers = 0;
  let problemsCompleted = 0;

  for (const problem of problems) {
    const stm = String(problem.statement ?? problem.id);
    const attempts = groupedAttempts[stm];
    if (!attempts || attempts.length === 0) continue;

    const latestRecord = attempts[attempts.length - 1];
    const keyParts = latestRecord.key.split('\t');
    const attemptTime = keyParts.length > 1 ? parseTimestamp(keyParts[1]) : now;
    const parsedAnswers = parseStorageValueAnswers(latestRecord.value);

    const questions = problem.questions || [];
    const inputs = problem.inputs || [];
    const questionTextByBlank = {};
    questions.forEach((q, qi) => {
      const bIdx = q.blank_index != null ? q.blank_index : qi + 1;
      questionTextByBlank[bIdx] = q.text;
    });

    const totalProblemQuestions = inputs.length > 0 ? inputs.length : questions.length;
    const items = [];
    let problemCorrect = 0;

    for (let i = 0; i < totalProblemQuestions; i++) {
      const inp = inputs[i];
      const qText =
        (inp && questionTextByBlank[inp.index]) ||
        (inp ? `Code Blank [${inp.placeholder}]` : (i < questions.length ? questions[i].text : `Question #${i + 1}`));
      const rawAns = i < parsedAnswers.length ? parsedAnswers[i].answer : '';
      const userAnswer = rawAns !== '' ? rawAns : '[Not Answered]';
      const isCorrect = i < parsedAnswers.length ? parsedAnswers[i].isCorrect : false;
      if (isCorrect) problemCorrect++;
      items.push({
        questionIndex: i + 1,
        questionText: qText,
        studentAnswer: userAnswer,
        isCorrect
      });
    }

    totalQuestionsAnswered += totalProblemQuestions;
    totalCorrectAnswers += problemCorrect;

    const accRate = totalProblemQuestions > 0 ? (problemCorrect / totalProblemQuestions) * 100.0 : 0.0;
    const isComp = problemCorrect === totalProblemQuestions && totalProblemQuestions > 0;
    if (isComp) problemsCompleted++;

    problemSummaries.push({
      problemId: problem.id,
      statementId: stm,
      problemName: problem.name,
      timestamp: attemptTime,
      totalQuestions: totalProblemQuestions,
      correctAnswers: problemCorrect,
      accuracyRate: accRate,
      isCompleted: isComp,
      attemptCount: attempts.length,
      items
    });
  }

  const overallAccuracyRate =
    totalQuestionsAnswered > 0 ? (totalCorrectAnswers / totalQuestionsAnswered) * 100.0 : 0.0;

  return {
    studentInfo: {
      studentId: uid,
      studentName: name || 'Student',
      courseName: course,
      submissionDate: now
    },
    totalProblemsAvailable: problems.length,
    problemsAttempted: problemSummaries.length,
    problemsCompleted,
    totalQuestionsAnswered,
    totalCorrectAnswers,
    overallAccuracyRate,
    finalGrade: calculateGrade(overallAccuracyRate),
    sessionHash,
    problemSummaries
  };
}

export function formatAsText(data) {
  const border = '='.repeat(80);
  const subBorder = '-'.repeat(80);
  const lines = [];

  lines.push(border);
  lines.push('                 MOBILE PLAS - VERILOG HDL SUBMISSION REPORT');
  lines.push(border);
  lines.push('');

  lines.push('1. STUDENT & COURSE INFORMATION');
  lines.push(subBorder);
  lines.push(`• Student ID        : ${data.studentInfo.studentId}`);
  lines.push(`• Student Name      : ${data.studentInfo.studentName}`);
  lines.push(`• Course Name       : ${data.studentInfo.courseName}`);
  lines.push('• Curriculum Chapter: Chapter 1 - Verilog Introduction (22 Problems)');
  lines.push(`• Submission Date   : ${formatDateTimeHuman(data.studentInfo.submissionDate)}`);
  lines.push('• Target Platform   : Mobile PLAS (React iOS Safari Web Edition)');
  lines.push('');

  lines.push('2. FINAL EVALUATION & GRADE SUMMARY');
  lines.push(subBorder);
  const completionPct =
    data.totalProblemsAvailable > 0
      ? ((data.problemsCompleted / data.totalProblemsAvailable) * 100.0).toFixed(1)
      : '0.0';
  lines.push(`• Total Problems in Chapter : ${data.totalProblemsAvailable} Problems`);
  lines.push(`• Problems Attempted        : ${data.problemsAttempted} / ${data.totalProblemsAvailable}`);
  lines.push(`• Problems Mastered (100%)  : ${data.problemsCompleted} / ${data.totalProblemsAvailable} (${completionPct}%)`);
  lines.push(`• Total Questions Answered  : ${data.totalQuestionsAnswered} Questions`);
  lines.push(`• Total Correct Answers     : ${data.totalCorrectAnswers} / ${data.totalQuestionsAnswered}`);
  lines.push(`• Overall Accuracy Score    : ${data.overallAccuracyRate.toFixed(2)}%`);
  lines.push(`• Final Academic Grade      : ${data.finalGrade}`);
  lines.push(`• Digital Verification Hash : ${data.sessionHash}`);
  lines.push('');

  lines.push('3. PROBLEM PERFORMANCE OVERVIEW');
  lines.push(subBorder);
  lines.push('ID   Problem Name               Score    Status       Accuracy  Timestamp');
  lines.push(subBorder);

  if (data.problemSummaries.length === 0) {
    lines.push('No problem attempts recorded yet.');
  } else {
    for (const p of data.problemSummaries) {
      const idStr = `#${String(p.problemId).padStart(2, '0')}`;
      const nameStr =
        p.problemName.length > 25 ? `${p.problemName.substring(0, 22)}...` : p.problemName.padEnd(25, ' ');
      const scoreStr = `${p.correctAnswers}/${p.totalQuestions}`.padEnd(8, ' ');
      const statusStr = p.isCompleted ? 'COMPLETED ' : 'TRIED     ';
      const accStr = `${p.accuracyRate.toFixed(1)}%`.padEnd(9, ' ');
      const timeStr = formatDateTimeStandard(p.timestamp);
      lines.push(`${idStr}  ${nameStr}  ${scoreStr} ${statusStr}  ${accStr} ${timeStr}`);
    }
  }
  lines.push(subBorder);
  lines.push('');

  lines.push('4. DETAILED QUESTIONS & ANSWERS BREAKDOWN');
  lines.push(subBorder);

  if (data.problemSummaries.length === 0) {
    lines.push('No detailed records available.');
  } else {
    for (const p of data.problemSummaries) {
      lines.push('');
      lines.push(subBorder);
      lines.push(`PROBLEM #${String(p.problemId).padStart(2, '0')}: ${p.problemName}`);
      lines.push(`• Latest Attempt  : ${formatDateTimeStandard(p.timestamp)}`);
      lines.push(`• Attempt Count   : ${p.attemptCount} attempt(s)`);
      lines.push(`• Problem Score   : ${p.correctAnswers} / ${p.totalQuestions} Correct (${p.accuracyRate.toFixed(2)}%)`);
      lines.push(`• Mastery Status  : ${p.isCompleted ? 'PASSED [COMPLETED]' : 'IN PROGRESS [TRIED]'}`);
      lines.push('Questions & Student Responses:');
      for (const item of p.items) {
        const mark = item.isCorrect ? '[✓] CORRECT' : '[✗] INCORRECT';
        lines.push(`  [Q${item.questionIndex}] ${item.questionText}`);
        lines.push(`       Student Answer : ${item.studentAnswer}`);
        lines.push(`       Evaluation     : ${mark}`);
      }
    }
  }

  lines.push('');
  lines.push(border);
  lines.push('                    END OF SUBMISSION REPORT - MOBILE PLAS');
  lines.push('         Generated via Okayama University PLAS Architecture for Verilog');
  lines.push(border);

  return lines.join('\n');
}

export function generateUniqueFilename(studentId, courseCode = 'VerilogHDL', now = new Date()) {
  const pad2 = (n) => String(n).padStart(2, '0');
  const safeId = String(studentId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'Student';
  const safeCourse = String(courseCode || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'Verilog';
  const datePart = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
  const timePart = `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
  return `Submission_${safeId}_${safeCourse}_${datePart}_${timePart}.txt`;
}

export function generatePlasFilename(studentId) {
  const safeId = String(studentId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'Student';
  return `V_CH1_${safeId}.txt`;
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 300);
}

export async function shareOrDownloadTextFile({ filename, content, title }) {
  const file = new File([content], filename, { type: 'text/plain' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ title: title || filename, files: [file] });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
    }
  }

  if (navigator.share) {
    try {
      await navigator.share({ title: title || filename, text: content });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
    }
  }

  downloadTextFile(filename, content);
  return 'downloaded';
}

export async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}
