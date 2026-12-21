import React from 'react';

const VERILOG_KEYWORDS = new Set([
  'module', 'endmodule', 'input', 'output', 'inout', 'wire', 'reg',
  'assign', 'always', 'begin', 'end', 'posedge', 'negedge',
  'and', 'or', 'not', 'xor', 'nand', 'nor', 'xnor', 'if', 'else', 'case', 'endcase'
]);

function renderHighlightedSegment(segment, keyPrefix) {
  const regex = /(\/\/.*$|\b[a-zA-Z_]\w*\b|\b\d+(?:'[bhdBHD][0-9a-fA-FxXzZ_]+)?\b|[();,=]|[^\s]+)/gm;
  const parts = [];
  let last = 0;
  let m;
  let i = 0;

  while ((m = regex.exec(segment)) !== null) {
    if (m.index > last) {
      parts.push(segment.slice(last, m.index));
    }
    const tok = m[0];
    if (tok.startsWith('//')) {
      parts.push(<span key={`${keyPrefix}_${i++}`} className="tok-cmt">{tok}</span>);
    } else if (VERILOG_KEYWORDS.has(tok)) {
      parts.push(<span key={`${keyPrefix}_${i++}`} className="tok-kw">{tok}</span>);
    } else if (/^\d/.test(tok)) {
      parts.push(<span key={`${keyPrefix}_${i++}`} className="tok-num">{tok}</span>);
    } else if ('();,='.includes(tok) && tok.length === 1) {
      parts.push(<span key={`${keyPrefix}_${i++}`} className="tok-punc">{tok}</span>);
    } else {
      parts.push(tok);
    }
    last = regex.lastIndex;
  }

  if (last < segment.length) {
    parts.push(segment.slice(last));
  }
  return parts;
}

export default function VerilogCodeView({
  problem,
  userAnswers,
  lastEvaluation,
  onAnswerChange,
  onOpenBlankPicker
}) {
  if (!problem.code_template || !problem.code_template.trim()) return null;

  const lines = problem.code_template.split('\n');
  const findActiveEval = (blankIndex, currentVal) => {
    if (!lastEvaluation) return null;
    const ev = lastEvaluation.blankResults.find((r) => r.index === blankIndex) || null;
    if (!ev) return null;
    return String(ev.userAnswer || '').trim() === String(currentVal || '').trim() ? ev : null;
  };

  return (
    <section className="code-editor-card" aria-label="Verilog HDL Code">
      <div className="code-editor-bar">
        <div className="code-dots">
          <span className="code-dot r" />
          <span className="code-dot y" />
          <span className="code-dot g" />
        </div>
        <span className="code-bar-title">Verilog HDL Code</span>
      </div>
      <div className="code-scroll-area">
        {lines.map((line, lineIdx) => {
          const blankRegex = /\[\[BLANK_([^\]]+)\]\]/g;
          const nodes = [];
          let lastIndex = 0;
          let match;
          let segIdx = 0;

          while ((match = blankRegex.exec(line)) !== null) {
            if (match.index > lastIndex) {
              nodes.push(
                ...renderHighlightedSegment(
                  line.slice(lastIndex, match.index),
                  `l${lineIdx}_s${segIdx++}`
                )
              );
            }
            const placeholder = match[1];
            const blank = (problem.inputs || []).find(
              (b) => String(b.placeholder) === placeholder
            ) || {
              index: Number(placeholder) || 1,
              placeholder,
              options: []
            };
            const val = (userAnswers[blank.index] || '').trim();
            const ev = findActiveEval(blank.index, val);
            let cls = val ? 'filled' : '';
            if (ev) cls = ev.isCorrect ? 'correct' : 'incorrect';

            if (blank.options && blank.options.length > 0) {
              const label = val || `[${placeholder}]`;
              const mark = ev ? (ev.isCorrect ? ' ✓' : ' ✗') : '';
              nodes.push(
                <button
                  key={`b_${lineIdx}_${blank.index}_${segIdx++}`}
                  type="button"
                  className={`code-blank-btn ${cls}`}
                  onClick={() => onOpenBlankPicker(blank)}
                >
                  {label}
                  {mark}
                </button>
              );
            } else {
              nodes.push(
                <input
                  key={`i_${lineIdx}_${blank.index}_${segIdx++}`}
                  type="text"
                  className={`code-blank-input ${cls}`}
                  value={userAnswers[blank.index] || ''}
                  placeholder={`[${placeholder}]`}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  onChange={(e) => onAnswerChange(blank.index, e.target.value)}
                />
              );
            }
            lastIndex = blankRegex.lastIndex;
          }

          if (lastIndex < line.length) {
            nodes.push(
              ...renderHighlightedSegment(line.slice(lastIndex), `l${lineIdx}_end`)
            );
          }

          return (
            <div key={lineIdx} className="code-line">
              <span className="code-ln">{lineIdx + 1}</span>
              <span>{nodes}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
