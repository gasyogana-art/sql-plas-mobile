import React, { useState, useEffect } from 'react';
import {
  getAllRecords,
  getCourseName,
  getStudentId,
  getStudentName,
  setCourseName,
  setStudentId,
  setStudentName
} from '../services/plasStorage.js';
import {
  buildSubmissionData,
  copyText,
  downloadTextFile,
  formatAsText,
  generateUniqueFilename,
  shareOrDownloadTextFile
} from '../services/txtSubmission.js';

export default function ExportModalSheet({ open, problems, onClose, onNotify, onProfileUpdated }) {
  const [studentId, setUid] = useState('');
  const [studentName, setName] = useState('');
  const [courseName, setCourse] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [preview, setPreview] = useState(null);

  const generatePreview = (uidVal, nameVal, courseVal) => {
    const uid = String(uidVal || '').trim();
    const name = String(nameVal || '').trim();
    const course = String(courseVal || '').trim();

    setErrorMsg('');
    setInfoMsg('');

    if (!uid) {
      setErrorMsg('Please enter your Student ID first.');
      setPreview(null);
      return;
    }

    setStudentId(uid);
    if (name) setStudentName(name);
    if (course) setCourseName(course);
    if (onProfileUpdated) onProfileUpdated();

    const records = getAllRecords();
    if (records.length === 0) {
      setInfoMsg('No attempts recorded yet. Solve at least one problem first.');
      setPreview(null);
      return;
    }

    const data = buildSubmissionData({
      problems,
      studentId: uid,
      studentName: name,
      courseName: course,
      now: new Date()
    });
    const txtContent = formatAsText(data);
    const filename = generateUniqueFilename(uid);
    setPreview({ data, txtContent, filename });
  };

  useEffect(() => {
    if (open) {
      const savedId = getStudentId();
      const savedName = getStudentName();
      const savedCourse = getCourseName();
      setUid(savedId);
      setName(savedName);
      setCourse(savedCourse);
      if (savedId) {
        generatePreview(savedId, savedName, savedCourse);
      } else {
        setPreview(null);
        setErrorMsg('');
        setInfoMsg('');
      }
    }
  }, [open, problems]);

  const handleShare = async () => {
    if (!preview) return;
    const res = await shareOrDownloadTextFile({
      filename: preview.filename,
      content: preview.txtContent,
      title: `VerilogPLAS Submission — ${studentId.trim()}`
    });
    if (res === 'shared') onNotify('Shared successfully', 'success');
    else if (res === 'downloaded') onNotify(`Saved ${preview.filename}`, 'success');
  };

  const handleDownload = () => {
    if (!preview) return;
    downloadTextFile(preview.filename, preview.txtContent);
    onNotify(`Downloaded ${preview.filename}`, 'success');
  };

  const handleCopy = async () => {
    if (!preview) return;
    const ok = await copyText(preview.txtContent);
    onNotify(ok ? 'Submission text copied!' : 'Copy failed', ok ? 'success' : 'error');
  };

  return (
    <div
      className={`ios-backdrop ${open ? 'open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ios-sheet" role="dialog" aria-modal="true" aria-labelledby="export-sheet-title">
        <div className="ios-sheet-grabber" />
        <div className="ios-sheet-header">
          <h2 className="ios-sheet-title" id="export-sheet-title">
            TXT Submission Export
          </h2>
          <button
            type="button"
            className="ios-sheet-close"
            id="ios-sheet-close"
            aria-label="Close"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <div className="ios-sheet-body">
          <div className="ios-form-group">
            <div className="ios-form-row">
              <label className="ios-form-label" htmlFor="sheet-student-id">
                Student ID <span className="req">*</span>
              </label>
              <input
                id="sheet-student-id"
                className="ios-input"
                type="text"
                value={studentId}
                placeholder="e.g. 1301204012"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                onChange={(e) => setUid(e.target.value)}
              />
            </div>
            <div className="ios-form-row">
              <label className="ios-form-label" htmlFor="sheet-student-name">
                Student Name
              </label>
              <input
                id="sheet-student-name"
                className="ios-input"
                type="text"
                value={studentName}
                placeholder="e.g. Budi Santoso"
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="ios-form-row">
              <label className="ios-form-label" htmlFor="sheet-course-name">
                Course Name
              </label>
              <input
                id="sheet-course-name"
                className="ios-input"
                type="text"
                value={courseName}
                onChange={(e) => setCourse(e.target.value)}
              />
            </div>
          </div>

          <button
            type="button"
            className="ios-btn ios-btn-primary"
            style={{ marginBottom: 14 }}
            onClick={() => generatePreview(studentId, studentName, courseName)}
          >
            <span>Generate Preview</span>
          </button>

          {errorMsg && (
            <div className="ios-notice-box warn">
              <strong>⚠</strong>
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="ios-notice-box info">
              <strong>ℹ</strong>
              <span>{infoMsg}</span>
            </div>
          )}

          {preview && (
            <>
              <div className="export-summary-grid">
                <div className="export-stat-tile">
                  <div className="export-stat-label">Attempted</div>
                  <div className="export-stat-val">
                    {preview.data.problemsAttempted} / {preview.data.totalProblemsAvailable}
                  </div>
                </div>
                <div className="export-stat-tile">
                  <div className="export-stat-label">Mastered (100%)</div>
                  <div className="export-stat-val" style={{ color: 'var(--ios-tint)' }}>
                    {preview.data.problemsCompleted}
                  </div>
                </div>
                <div className="export-stat-tile">
                  <div className="export-stat-label">Accuracy</div>
                  <div className="export-stat-val">
                    {preview.data.overallAccuracyRate.toFixed(1)}%
                  </div>
                </div>
                <div className="export-stat-tile">
                  <div className="export-stat-label">Grade</div>
                  <div className="export-stat-val" style={{ fontSize: 14 }}>
                    {preview.data.finalGrade}
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: 6 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ios-label)', marginBottom: 2 }}>
                  TXT File Preview
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--ios-label-secondary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {preview.filename}
                </div>
              </div>

              <pre className="export-preview-pre">{preview.txtContent}</pre>

              <div className="ios-btn-stack">
                <button type="button" className="ios-btn ios-btn-blue" onClick={handleShare}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                  <span>Share via iOS (Files / Mail / Teams)</span>
                </button>
                <button type="button" className="ios-btn ios-btn-dark" onClick={handleDownload}>
                  <span>Download .TXT File</span>
                </button>
                <button type="button" className="ios-btn ios-btn-secondary" onClick={handleCopy}>
                  <span>Copy Report Text</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
