import React, { useState, useEffect } from 'react';
import {
  generateRecordText,
  getCourseName,
  getStudentId,
  getStudentName,
  setCourseName,
  setStudentId,
  setStudentName
} from '../services/plasStorage.js';
import {
  copyText,
  generatePlasFilename,
  parseGroupedRecords,
  shareOrDownloadTextFile
} from '../services/txtSubmission.js';

export default function SubmissionTab({
  problems,
  recordVersion,
  onRecordsCleared,
  onOpenExportSheet,
  onNotify
}) {
  const [studentId, setUid] = useState(() => getStudentId());
  const [studentName, setName] = useState(() => getStudentName());
  const [courseName, setCourse] = useState(() => getCourseName());
  const [recordText, setRecordText] = useState('');
  const [parsedRecords, setParsedRecords] = useState([]);
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  useEffect(() => {
    setUid(getStudentId());
    setName(getStudentName());
    setCourse(getCourseName());
    if (recordVersion > 0 && recordText) {
      // Clear stale view when records were reset externally
      const fresh = generateRecordText(getStudentId());
      if (fresh.startsWith('No records found')) {
        setRecordText('');
        setParsedRecords([]);
        setExpandedIds(new Set());
      }
    }
  }, [recordVersion]);

  const persistInputs = (uidVal = studentId, nameVal = studentName, courseVal = courseName) => {
    setStudentId(uidVal);
    setStudentName(nameVal);
    if (courseVal && courseVal.trim()) setCourseName(courseVal);
  };

  const handleShowRecord = () => {
    persistInputs();
    const text = generateRecordText(studentId);
    setRecordText(text);

    if (
      text &&
      !text.startsWith('Fill in') &&
      !text.startsWith('No records') &&
      !text.startsWith('Records cleared')
    ) {
      setParsedRecords(parseGroupedRecords(problems));
    } else {
      setParsedRecords([]);
      setExpandedIds(new Set());
    }

    if (text.startsWith('Records cleared')) {
      onRecordsCleared();
      onNotify('Records cleared via r207clear', 'info');
    }
  };

  const handleToggleExpand = (pid) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(pid)) next.delete(pid);
      else next.add(pid);
      return next;
    });
  };

  const handleCopyRecord = async () => {
    const ok = await copyText(recordText);
    onNotify(ok ? 'Record copied to clipboard' : 'Could not copy text', ok ? 'success' : 'error');
  };

  const handleSavePlas = async () => {
    const uid = studentId.trim();
    persistInputs();
    if (!uid) {
      onNotify('Please enter your Student ID first', 'warn');
      document.getElementById('input-student-id')?.focus();
      return;
    }
    const text = generateRecordText(uid);
    if (text.startsWith('No records found')) {
      onNotify('No records found. Solve a problem first.', 'warn');
      return;
    }
    if (text.startsWith('Records cleared')) {
      setRecordText(text);
      setParsedRecords([]);
      onRecordsCleared();
      onNotify('Records cleared via r207clear', 'info');
      return;
    }
    const filename = generatePlasFilename(uid);
    const outcome = await shareOrDownloadTextFile({
      filename,
      content: text,
      title: `VerilogPLAS Record (${uid})`
    });
    if (outcome === 'shared') onNotify(`Shared ${filename}`, 'success');
    else if (outcome === 'downloaded') onNotify(`Downloaded ${filename}`, 'success');
  };

  const renderRecordsSection = () => {
    if (!recordText) {
      return (
        <div className="ios-notice-box neutral">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#AEAEB2', marginBottom: 4 }}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          <div>
            Your answer records will appear here after tapping <strong>Show Record</strong>.
          </div>
        </div>
      );
    }

    if (recordText === 'Fill in Student ID') {
      return (
        <div className="ios-notice-box warn">
          <strong>⚠</strong>
          <span>Please fill in your Student ID first.</span>
        </div>
      );
    }

    if (recordText.startsWith('No records found') || recordText.startsWith('Records cleared')) {
      return (
        <div className="ios-notice-box info">
          <strong>ℹ</strong>
          <span>{recordText}</span>
        </div>
      );
    }

    if (parsedRecords.length === 0) {
      return <div className="ios-notice-box neutral">{recordText}</div>;
    }

    return (
      <>
        <div className="record-summary-bar">
          <strong>
            {parsedRecords.length} Problem{parsedRecords.length === 1 ? '' : 's'} Recorded
          </strong>
          <div className="record-summary-actions">
            <span style={{ fontStyle: 'italic' }}>Tap row to expand</span>
            <button
              type="button"
              className="icon-copy-btn"
              id="btn-copy-raw"
              aria-label="Copy Record"
              onClick={handleCopyRecord}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
          </div>
        </div>

        {parsedRecords.map((item) => {
          const correctCount = item.answers.filter((a) => a.isCorrect).length;
          const isOpen = expandedIds.has(item.problemId);
          let accCls = 'high';
          if (item.accuracy < 60) accCls = 'low';
          else if (item.accuracy < 100) accCls = 'mid';

          const attemptText =
            item.totalAttempts === 1 ? '1 Attempt' : `${item.totalAttempts} Attempts`;

          return (
            <div
              key={item.problemId}
              className={`record-card ${isOpen ? 'open' : ''}`}
              data-rec-card={item.problemId}
            >
              <button
                type="button"
                className="record-card-header"
                data-toggle-rec={item.problemId}
                onClick={() => handleToggleExpand(item.problemId)}
              >
                <span className="record-id-pill">#{item.problemId}</span>
                <div className="record-main">
                  <div className="record-title">{item.problemName}</div>
                  <div className={`record-attempts ${item.totalAttempts > 1 ? 'multi' : ''}`}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{attemptText}</span>
                  </div>
                </div>
                <div className="record-right">
                  <span className="record-score">
                    {correctCount}/{item.answers.length}
                  </span>
                  <span className={`record-acc-badge ${accCls}`}>
                    {item.accuracy.toFixed(1)}%
                  </span>
                  <svg className="record-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </button>

              <div className="record-card-body">
                <div className="record-meta-row">
                  <span>{item.timestamp}</span>
                  <span>
                    {item.totalAttempts} {item.totalAttempts === 1 ? 'attempt' : 'attempts'}
                  </span>
                </div>
                <div className="answer-chips-wrap">
                  {item.answers.map((ans, idx) => (
                    <span key={idx} className={`ans-chip ${ans.isCorrect ? 'ok' : 'no'}`}>
                      {ans.isCorrect ? '✓' : '✗'} {ans.answer || '—'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </>
    );
  };

  return (
    <div className="view-tab-in">
      <div className="ios-large-title-wrap">
        <h1 className="ios-large-title">Submission</h1>
        <p className="ios-subtitle">Review your attempts and export your submission file</p>
      </div>

      <div className="ios-section-label">
        <span className="ios-step-badge">1</span>
        <span>Student Information</span>
      </div>
      <div className="ios-form-group">
        <div className="ios-form-row">
          <label className="ios-form-label" htmlFor="input-student-id">
            Student ID <span className="req">*</span>
          </label>
          <div className="ios-input-wrap">
            <input
              id="input-student-id"
              className="ios-input"
              type="text"
              value={studentId}
              placeholder="e.g. 1301204012"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              enterKeyHint="next"
              onChange={(e) => {
                setUid(e.target.value);
                setStudentId(e.target.value);
              }}
            />
            {studentId && (
              <button
                type="button"
                className="ios-input-clear"
                aria-label="Clear Student ID"
                onClick={() => {
                  setUid('');
                  setStudentId('');
                }}
              >
                &times;
              </button>
            )}
          </div>
        </div>

        <div className="ios-form-row">
          <label className="ios-form-label" htmlFor="input-student-name">
            Student Name
          </label>
          <div className="ios-input-wrap">
            <input
              id="input-student-name"
              className="ios-input"
              type="text"
              value={studentName}
              placeholder="e.g. Budi Santoso"
              autoComplete="name"
              enterKeyHint="next"
              onChange={(e) => {
                setName(e.target.value);
                setStudentName(e.target.value);
              }}
            />
            {studentName && (
              <button
                type="button"
                className="ios-input-clear"
                aria-label="Clear Student Name"
                onClick={() => {
                  setName('');
                  setStudentName('');
                }}
              >
                &times;
              </button>
            )}
          </div>
        </div>

        <div className="ios-form-row">
          <label className="ios-form-label" htmlFor="input-course-name">
            Course Name
          </label>
          <div className="ios-input-wrap">
            <input
              id="input-course-name"
              className="ios-input"
              type="text"
              value={courseName}
              placeholder="Hardware Description Language (Verilog HDL)"
              enterKeyHint="done"
              onChange={(e) => {
                setCourse(e.target.value);
                if (e.target.value.trim()) setCourseName(e.target.value);
              }}
            />
          </div>
        </div>
      </div>

      <div className="ios-section-label">
        <span className="ios-step-badge">2</span>
        <span>Answer Records</span>
      </div>
      <div style={{ marginBottom: 10 }}>
        <button
          type="button"
          className="ios-btn ios-btn-secondary"
          id="btn-show-record"
          onClick={handleShowRecord}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>Show Record</span>
        </button>
      </div>
      <div id="records-container">{renderRecordsSection()}</div>

      <div className="ios-section-label">
        <span className="ios-step-badge">3</span>
        <span>Save &amp; Export Record File</span>
      </div>
      <div className="ios-btn-stack">
        <button
          type="button"
          className="ios-btn ios-btn-primary"
          id="btn-open-txt-modal"
          onClick={() => {
            persistInputs();
            onOpenExportSheet();
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          <span>Generate TXT Submission</span>
        </button>

        <button
          type="button"
          className="ios-btn ios-btn-dark"
          id="btn-save-plas"
          onClick={handleSavePlas}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Save PLAS Format (.txt)</span>
        </button>
      </div>

      <div className="knowledge-callout" style={{ marginTop: 16 }}>
        <div className="knowledge-callout-title">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span>Instructions</span>
        </div>
        <p className="knowledge-callout-body">
          {`1. Enter your Student ID, Name, and Course Name.\n2. Tap "Show Record" to review your attempts per problem.\n3. Tap "Generate TXT Submission" to export or share via iOS Share Sheet (Files, Mail, AirDrop, Teams, WhatsApp), or tap "Save PLAS Format" for the raw V_CH1_<ID>.txt file.`}
        </p>
      </div>
    </div>
  );
}
