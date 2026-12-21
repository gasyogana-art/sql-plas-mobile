import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ProblemStatus,
  clearRecords,
  evaluateProblem,
  getProblemsStatus,
  saveAttempt
} from './services/plasStorage.js';
import NavBar from './components/NavBar.jsx';
import DrawerMenu from './components/DrawerMenu.jsx';
import TabBar from './components/TabBar.jsx';
import ProblemsTab from './components/ProblemsTab.jsx';
import ProblemDetail from './components/ProblemDetail.jsx';
import SubmissionTab from './components/SubmissionTab.jsx';
import EndTab from './components/EndTab.jsx';
import ExportModalSheet from './components/ExportModalSheet.jsx';
import BlankPickerSheet from './components/BlankPickerSheet.jsx';
import DiagramLightbox from './components/DiagramLightbox.jsx';
import IosAlertDialog from './components/IosAlertDialog.jsx';
import IosToast from './components/IosToast.jsx';

export default function App() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activeTab, setActiveTab] = useState('problems');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentProblemId, setCurrentProblemId] = useState(null);
  const [userAnswers, setUserAnswers] = useState({});
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const [recordVersion, setRecordVersion] = useState(0);

  // Overlays
  const [exportSheetOpen, setExportSheetOpen] = useState(false);
  const [pickerBlank, setPickerBlank] = useState(null);
  const [lightbox, setLightbox] = useState({ open: false, src: '', title: '' });
  const [resetAlertOpen, setResetAlertOpen] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'info', duration = 2600) => {
    setToast({ visible: true, message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, duration);
  }, []);

  // Load 22 Verilog problems dataset
  useEffect(() => {
    let cancelled = false;
    fetch('./assets/data/problems.json')
      .then((resp) => {
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        return resp.json();
      })
      .then((data) => {
        if (!cancelled) {
          setProblems(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err.message || 'Unknown error');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Body class sync for detail mode & modal scroll locking
  useEffect(() => {
    document.body.classList.toggle('detail-mode', currentProblemId !== null);
  }, [currentProblemId]);

  useEffect(() => {
    const anyOverlay =
      drawerOpen || exportSheetOpen || Boolean(pickerBlank) || lightbox.open || resetAlertOpen;
    document.body.style.overflow = anyOverlay ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen, exportSheetOpen, pickerBlank, lightbox.open, resetAlertOpen]);

  // iOS Safari virtual keyboard handling via visualViewport
  useEffect(() => {
    const baseHeight = window.innerHeight;
    const handleResize = () => {
      if (!window.visualViewport) return;
      const isKbOpen = baseHeight - window.visualViewport.height > 140;
      document.body.classList.toggle('keyboard-open', isKbOpen);
    };
    const handleFocusIn = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
        document.body.classList.add('keyboard-open');
        setTimeout(() => {
          try {
            e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } catch {
            // ignore
          }
        }, 250);
      }
    };
    const handleFocusOut = () => {
      setTimeout(() => {
        const active = document.activeElement;
        if (!active || (active.tagName !== 'INPUT' && active.tagName !== 'TEXTAREA')) {
          document.body.classList.remove('keyboard-open');
        }
      }, 120);
    };

    window.visualViewport?.addEventListener('resize', handleResize);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      window.visualViewport?.removeEventListener('resize', handleResize);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  // Native iOS left-edge swipe back gesture
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    const onTouchStart = (e) => {
      if (currentProblemId === null || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX <= 26) {
        startX = t.clientX;
        startY = t.clientY;
        tracking = true;
      }
    };
    const onTouchEnd = (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      if (t.clientX - startX > 75 && Math.abs(t.clientY - startY) < 70) {
        setCurrentProblemId(null);
        window.scrollTo(0, 0);
      }
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchend', onTouchEnd);
    };
  }, [currentProblemId]);

  const statusMap = useMemo(() => {
    void recordVersion;
    return getProblemsStatus();
  }, [recordVersion, problems]);

  const stats = useMemo(() => {
    const total = problems.length;
    let completed = 0;
    let tried = 0;
    for (const p of problems) {
      const s = statusMap[String(p.statement ?? p.id)] || ProblemStatus.NOT_ATTEMPTED;
      if (s === ProblemStatus.COMPLETED) completed++;
      else if (s === ProblemStatus.TRIED) tried++;
    }
    const pending = Math.max(0, total - completed - tried);
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, tried, pending, pct };
  }, [problems, statusMap]);

  const currentProblem = useMemo(
    () => (currentProblemId !== null ? problems.find((p) => p.id === currentProblemId) || null : null),
    [problems, currentProblemId]
  );

  const handleSelectTab = (tab) => {
    setCurrentProblemId(null);
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  const handleOpenProblem = (id) => {
    setCurrentProblemId(id);
    setUserAnswers({});
    setLastEvaluation(null);
    window.scrollTo(0, 0);
  };

  const handleSelectAnswer = (blankIndex, value) => {
    setUserAnswers((prev) => ({ ...prev, [blankIndex]: value }));
  };

  const handleClearAnswers = () => {
    setUserAnswers({});
    setLastEvaluation(null);
    showToast('Answers cleared', 'info', 1400);
  };

  const handleSubmitAnswer = () => {
    if (!currentProblem) return;
    const result = evaluateProblem(currentProblem, userAnswers, new Date());
    saveAttempt(result);
    setLastEvaluation(result);
    setRecordVersion((v) => v + 1);

    if (result.isAllCorrect) {
      showToast(`Perfect! ${result.correctAnswers}/${result.totalQuestions} (100%)`, 'success', 3000);
    } else {
      showToast(
        `Score: ${result.correctAnswers}/${result.totalQuestions} (${result.accuracyRateString})`,
        result.accuracyRate >= 60 ? 'warn' : 'error',
        3000
      );
    }
  };

  const handleConfirmReset = () => {
    clearRecords();
    setResetAlertOpen(false);
    setRecordVersion((v) => v + 1);
    showToast('All records cleared successfully.', 'info');
  };

  return (
    <>
      <NavBar
        currentProblem={currentProblem}
        onOpenDrawer={() => setDrawerOpen(true)}
        onBack={() => {
          setCurrentProblemId(null);
          window.scrollTo(0, 0);
        }}
        onTop={() => {
          if (activeTab !== 'problems') {
            handleSelectTab('problems');
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onClearAnswers={handleClearAnswers}
      />

      <DrawerMenu
        open={drawerOpen}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onClose={() => setDrawerOpen(false)}
      />

      <main className="ios-main" role="main">
        {loading ? (
          <div className="ios-loader">
            <div className="ios-spinner" />
            <div>Loading Verilog CH1 Problems...</div>
          </div>
        ) : loadError ? (
          <div className="ios-notice-box warn" style={{ marginTop: 20 }}>
            <strong>⚠</strong>
            <div>
              <strong>Failed to load problem dataset.</strong>
              <br />
              Open via an HTTP/HTTPS web server. ({loadError})
            </div>
          </div>
        ) : currentProblem ? (
          <ProblemDetail
            key={currentProblem.id}
            problem={currentProblem}
            totalProblems={problems.length}
            userAnswers={userAnswers}
            lastEvaluation={lastEvaluation}
            onSelectAnswer={handleSelectAnswer}
            onSubmitAnswer={handleSubmitAnswer}
            onOpenDiagram={(src, title) => setLightbox({ open: true, src, title })}
            onOpenBlankPicker={(blank) => setPickerBlank(blank)}
            onNavigateProblem={handleOpenProblem}
          />
        ) : activeTab === 'problems' ? (
          <ProblemsTab
            problems={problems}
            statusMap={statusMap}
            stats={stats}
            onOpenProblem={handleOpenProblem}
          />
        ) : activeTab === 'submission' ? (
          <SubmissionTab
            problems={problems}
            recordVersion={recordVersion}
            onRecordsCleared={() => setRecordVersion((v) => v + 1)}
            onOpenExportSheet={() => setExportSheetOpen(true)}
            onNotify={showToast}
          />
        ) : (
          <EndTab
            stats={stats}
            onOpenExportSheet={() => setExportSheetOpen(true)}
            onContinue={() => handleSelectTab('problems')}
            onRequestReset={() => setResetAlertOpen(true)}
          />
        )}
      </main>

      <TabBar activeTab={activeTab} onSelectTab={handleSelectTab} />

      <ExportModalSheet
        open={exportSheetOpen}
        problems={problems}
        onClose={() => setExportSheetOpen(false)}
        onNotify={showToast}
        onProfileUpdated={() => setRecordVersion((v) => v + 1)}
      />

      <BlankPickerSheet
        blank={pickerBlank}
        currentValue={pickerBlank ? userAnswers[pickerBlank.index] || '' : ''}
        onSelect={handleSelectAnswer}
        onClose={() => setPickerBlank(null)}
      />

      <DiagramLightbox
        open={lightbox.open}
        src={lightbox.src}
        title={lightbox.title}
        onClose={() => setLightbox({ open: false, src: '', title: '' })}
      />

      <IosAlertDialog
        open={resetAlertOpen}
        title="Reset All Records?"
        message="This will permanently delete all your stored attempt records and reset problem statuses."
        confirmLabel="Reset"
        onCancel={() => setResetAlertOpen(false)}
        onConfirm={handleConfirmReset}
      />

      <IosToast visible={toast.visible} message={toast.message} type={toast.type} />
    </>
  );
}
