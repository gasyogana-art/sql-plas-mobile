import React from 'react';
import VerilogCodeView from './VerilogCodeView.jsx';

export default function ProblemDetail({
  problem,
  totalProblems,
  userAnswers,
  lastEvaluation,
  onSelectAnswer,
  onSubmitAnswer,
  onOpenDiagram,
  onOpenBlankPicker,
  onNavigateProblem
}) {
  const findActiveEval = (blankIndex, currentVal) => {
    if (!lastEvaluation) return null;
    const ev = lastEvaluation.blankResults.find((r) => r.index === blankIndex) || null;
    if (!ev) return null;
    // Only keep green/red evaluation badge if the user hasn't changed their selection since last submit
    return String(ev.userAnswer || '').trim() === String(currentVal || '').trim() ? ev : null;
  };

  const codeBlanks = (problem.inputs || []).filter(
    (inp) =>
      inp.options &&
      inp.options.length > 0 &&
      (problem.code_template || '').includes(`[[BLANK_${inp.placeholder}]]`)
  );

  const questions = problem.questions || [];
  const totalInputs = problem.total_inputs || (problem.inputs ? problem.inputs.length : 0);

  let accCls = '';
  if (lastEvaluation) {
    if (lastEvaluation.accuracyRate >= 100) accCls = 'acc-perfect';
    else if (lastEvaluation.accuracyRate >= 60) accCls = 'acc-mid';
    else accCls = 'acc-low';
  }

  const hasPrev = problem.id > 1;
  const hasNext = problem.id < totalProblems;

  return (
    <div className="view-push-in">
      {/* Circuit Diagrams Card */}
      {problem.images && problem.images.length > 0 && (
        <section className="ios-card ios-card-padded">
          <div className="ios-card-header">
            <div className="ios-card-header-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>Circuit Diagrams / Waveforms ({problem.images.length})</span>
            </div>
            <span className="ios-card-header-hint">Tap to zoom</span>
          </div>

          {problem.images.map((imgPath) => {
            const fname = imgPath.split('/').pop();
            const resolvedSrc = `./${imgPath}`;
            return (
              <div
                key={imgPath}
                className="diagram-card"
                onClick={() => onOpenDiagram(resolvedSrc, fname)}
              >
                <div className="diagram-img-wrap">
                  <img src={resolvedSrc} alt={fname} loading="lazy" />
                </div>
                <div className="diagram-caption">
                  <span>{fname}</span>
                  <span style={{ color: 'var(--ios-tint)', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                    Tap to zoom
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Knowledge Point Callout */}
      {problem.knowledge_point && problem.knowledge_point.trim() && (
        <section className="knowledge-callout">
          <div className="knowledge-callout-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18h6" />
              <path d="M10 22h4" />
              <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" />
            </svg>
            <span>Knowledge Point</span>
          </div>
          <p className="knowledge-callout-body">{problem.knowledge_point}</p>
        </section>
      )}

      {/* Verilog HDL Code View */}
      <VerilogCodeView
        problem={problem}
        userAnswers={userAnswers}
        lastEvaluation={lastEvaluation}
        onAnswerChange={onSelectAnswer}
        onOpenBlankPicker={onOpenBlankPicker}
      />

      {/* Code Blanks Multiple Choice Card (100% Uniform Full Width) */}
      {codeBlanks.length > 0 && (
        <section className="ios-card ios-card-padded">
          <div className="ios-card-header">
            <div className="ios-card-header-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 11 12 14 22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
              <span>Multiple Choice: Code Blanks</span>
            </div>
          </div>
          <div className="question-list">
            {codeBlanks.map((blank) => {
              const val = (userAnswers[blank.index] || '').trim();
              const ev = findActiveEval(blank.index, val);
              const evCls = ev ? (ev.isCorrect ? 'correct' : 'incorrect') : '';
              return (
                <div key={blank.index} className="question-box" data-blank-box={blank.index}>
                  <div className="question-box-top">
                    <div className="question-badges">
                      <span className="q-badge">Blank [{blank.placeholder}]</span>
                    </div>
                    {val ? (
                      <span className={`selected-status-chip ${evCls}`}>
                        <span>{val}</span>
                        {ev && <span>{ev.isCorrect ? '✓' : '✗'}</span>}
                      </span>
                    ) : (
                      <span style={{ fontSize: 12, fontStyle: 'italic', color: 'var(--ios-label-tertiary)' }}>
                        Choose an option below
                      </span>
                    )}
                  </div>
                  <div className="options-wrap">
                    {blank.options.map((opt, optIdx) => {
                      const letter = String.fromCharCode(65 + optIdx);
                      const selected = val === opt;
                      let evalCls = '';
                      if (selected && ev) evalCls = ev.isCorrect ? 'eval-correct' : 'eval-incorrect';
                      return (
                        <button
                          key={opt + optIdx}
                          type="button"
                          className={`option-chip ${selected ? 'selected' : ''} ${evalCls}`}
                          onClick={() => onSelectAnswer(blank.index, opt)}
                        >
                          <span className="option-chip-letter">{letter}.</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Questions Section (100% Uniform Full Width Boxes) */}
      {questions.length > 0 && (
        <section className="ios-card ios-card-padded">
          <div className="ios-card-header">
            <div className="ios-card-header-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>Questions ({questions.length})</span>
            </div>
          </div>

          <div className="question-list">
            {questions.map((q, idx) => {
              const blankIndex = q.blank_index != null ? q.blank_index : idx + 1;
              const val = (userAnswers[blankIndex] || '').trim();
              const ev = findActiveEval(blankIndex, val);
              const evCls = ev ? (ev.isCorrect ? 'correct' : 'incorrect') : '';

              return (
                <div key={idx} className="question-box" data-question-box={idx + 1}>
                  <div className="question-box-top">
                    <div className="question-badges">
                      <span className="q-badge">
                        Q{idx + 1} of {questions.length}
                      </span>
                      <span className="blank-badge">Blank [{q.placeholder}]</span>
                    </div>
                    {val && (
                      <span className={`selected-status-chip ${evCls}`}>
                        <span>{val}</span>
                        {ev && <span>{ev.isCorrect ? '✓' : '✗'}</span>}
                      </span>
                    )}
                  </div>

                  <p className="question-text">{q.text}</p>

                  {q.options && q.options.length > 0 && (
                    <div className="options-wrap">
                      {q.options.map((opt, optIdx) => {
                        const letter = String.fromCharCode(65 + optIdx);
                        const selected = val === opt;
                        let evalCls = '';
                        if (selected && ev) evalCls = ev.isCorrect ? 'eval-correct' : 'eval-incorrect';
                        return (
                          <button
                            key={opt + optIdx}
                            type="button"
                            className={`option-chip ${selected ? 'selected' : ''} ${evalCls}`}
                            onClick={() => onSelectAnswer(blankIndex, opt)}
                          >
                            <span className="option-chip-letter">{letter}.</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Statistical Data Card */}
      <section className="ios-card ios-card-padded" id="stat-card">
        <div className="ios-card-header">
          <div className="ios-card-header-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            <span>Statistical Data</span>
          </div>
        </div>
        <div className="stat-row">
          <span>Total number of questions</span>
          <span className="stat-value">{totalInputs}</span>
        </div>
        <div className="stat-row">
          <span>Number of correct answers</span>
          <span className={`stat-value ${accCls}`}>
            {lastEvaluation ? lastEvaluation.correctAnswers : '-'}
          </span>
        </div>
        <div className="stat-row">
          <span>Accuracy rate</span>
          <span className={`stat-value ${accCls}`}>
            {lastEvaluation ? lastEvaluation.accuracyRateString : '-'}
          </span>
        </div>
      </section>

      {/* Primary Answer Button */}
      <button
        type="button"
        className="ios-btn ios-btn-primary"
        id="btn-submit-answer"
        onClick={onSubmitAnswer}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        <span>Answer</span>
      </button>

      {/* Previous & Next Navigation Row */}
      <div className="ios-nav-row">
        <button
          type="button"
          className="ios-btn ios-btn-secondary"
          id="btn-prev-prob"
          disabled={!hasPrev}
          onClick={() => hasPrev && onNavigateProblem(problem.id - 1)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span>Previous</span>
        </button>
        <button
          type="button"
          className="ios-btn ios-btn-dark"
          id="btn-next-prob"
          disabled={!hasNext}
          onClick={() => hasNext && onNavigateProblem(problem.id + 1)}
        >
          <span>Next</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
