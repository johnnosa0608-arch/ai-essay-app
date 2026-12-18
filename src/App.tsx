import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, FileText, Upload, WifiOff } from 'lucide-react';
import { AnnotatedManuscript } from './components/AnnotatedManuscript';
import { CritiquePanel, type CritiqueTab } from './components/CritiquePanel';
import { DraftsDrawer } from './components/DraftsDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SAMPLE_ESSAYS } from './data/sampleEssays';
import { useOnlineStatus } from './hooks/usePWAInstall';
import type {
  AudienceLevel,
  CritiqueResult,
  EditorChatMessage,
  EssayType,
  SavedDraft,
} from './types/critique';
import {
  answerLocalEditorQuestion,
  critiqueEssayOnDevice,
} from './utils/offlineCritiqueEngine';

const ESSAY_TYPES: EssayType[] = [
  'Argumentative',
  'Literary Analysis',
  'College Admissions',
  'Research Paper',
  'Personal Narrative',
  'Op-Ed',
];

const AUDIENCE_LEVELS: AudienceLevel[] = [
  'High School',
  'Undergraduate',
  'Graduate',
  'Publication',
];

const FOCUS_OPTIONS = [
  'Thesis & Argument',
  'Evidence & Analysis',
  'Paragraph Flow',
  'Conciseness & Style',
  'Grammar & Mechanics',
];

const STORAGE_KEY = 'folio_critique_saved_drafts_v1';

function loadSavedDrafts(): SavedDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [draftId, setDraftId] = useState<string>(() => crypto.randomUUID());
  const [title, setTitle] = useState('');
  const [essayText, setEssayText] = useState('');
  const [essayType, setEssayType] = useState<EssayType>('Argumentative');
  const [audienceLevel, setAudienceLevel] = useState<AudienceLevel>('Undergraduate');
  const [focusAreas, setFocusAreas] = useState<string[]>([
    'Thesis & Argument',
    'Evidence & Analysis',
    'Conciseness & Style',
  ]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [showPromptInput, setShowPromptInput] = useState(false);
  const [showSamplesBar, setShowSamplesBar] = useState(false);

  const [manuscriptMode, setManuscriptMode] = useState<'edit' | 'annotated'>('edit');
  const [critiqueTab, setCritiqueTab] = useState<CritiqueTab>('overview');

  const [critique, setCritique] = useState<CritiqueResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  const [chatMessages, setChatMessages] = useState<EditorChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(loadSavedDrafts);
  const [isDraftsOpen, setIsDraftsOpen] = useState(false);
  const [copiedEssay, setCopiedEssay] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedDrafts.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedDrafts]);

  const stats = useMemo(() => {
    const trimmed = essayText.trim();
    if (!trimmed) {
      return { words: 0, sentences: 0, paragraphs: 0, readMinutes: 0 };
    }
    const words = trimmed.split(/\s+/).filter(Boolean).length;
    const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
    const readMinutes = Math.max(1, Math.round(words / 225));
    return { words, sentences, paragraphs, readMinutes };
  }, [essayText]);

  const toggleFocusArea = (area: string) => {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((item) => item !== area) : [...prev, area]
    );
  };

  const upsertSavedDraft = (nextCritique: CritiqueResult | null, textOverride?: string) => {
    const content = textOverride ?? essayText;
    if (!content.trim()) return;
    const snapshot: SavedDraft = {
      id: draftId,
      title: title.trim() || 'Untitled Essay',
      essayType,
      audienceLevel,
      essayText: content,
      updatedAt: new Date().toISOString(),
      critique: nextCritique,
    };
    setSavedDrafts((prev) => {
      const filtered = prev.filter((d) => d.id !== draftId);
      return [snapshot, ...filtered].slice(0, 20);
    });
  };

  const handleCritique = () => {
    if (essayText.trim().length < 40) {
      setError('Please enter at least a short paragraph (40+ characters) before running a critique.');
      return;
    }

    setIsLoading(true);
    setError(null);

    const data = critiqueEssayOnDevice({
      essay: essayText,
      essayType,
      audienceLevel,
      focusAreas,
      customPrompt: customPrompt.trim() || undefined,
    });

    setCritique(data);
    setAppliedIds(new Set());
    setSelectedAnnotationId(data.annotations?.[0]?.id ?? null);
    setManuscriptMode('annotated');
    setCritiqueTab('overview');
    setChatMessages([]);
    upsertSavedDraft(data);
    setIsLoading(false);
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_ESSAYS.find((s) => s.id === sampleId);
    if (!sample) return;
    setDraftId(crypto.randomUUID());
    setTitle(sample.title);
    setEssayType(sample.essayType);
    setAudienceLevel(sample.audienceLevel);
    setEssayText(sample.text);
    setCritique(null);
    setError(null);
    setAppliedIds(new Set());
    setSelectedAnnotationId(null);
    setChatMessages([]);
    setManuscriptMode('edit');
    setShowSamplesBar(false);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setDraftId(crypto.randomUUID());
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
      setEssayText(text);
      setCritique(null);
      setError(null);
      setAppliedIds(new Set());
      setManuscriptMode('edit');
    } catch {
      setError('Could not read the selected file. Please upload a plain text or markdown file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSelectAnnotationFromManuscript = (id: string) => {
    setSelectedAnnotationId(id);
    setCritiqueTab('notes');
  };

  const handleSelectAnnotationFromPanel = (id: string) => {
    setSelectedAnnotationId(id);
    if (critique) {
      setManuscriptMode('annotated');
    }
  };

  const handleApplyRevision = (
    annotationId: string,
    originalQuote: string,
    revisedText: string
  ) => {
    if (!essayText.includes(originalQuote)) {
      return;
    }
    const updated = essayText.replace(originalQuote, revisedText);
    setEssayText(updated);
    setAppliedIds((prev) => {
      const next = new Set(prev);
      next.add(annotationId);
      return next;
    });
    if (critique) {
      setCritique({
        ...critique,
        annotations: critique.annotations.map((ann) =>
          ann.id === annotationId ? { ...ann, suggestedRevision: revisedText } : ann
        ),
      });
    }
    upsertSavedDraft(critique, updated);
  };

  const handleSendChatQuestion = async (question: string) => {
    const userMsg: EditorChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: question,
    };
    setIsChatLoading(true);
    const reply = answerLocalEditorQuestion(question, essayText, critique);
    setChatMessages([
      ...chatMessages,
      userMsg,
      {
        id: crypto.randomUUID(),
        role: 'editor',
        text: reply,
      },
    ]);
    setIsChatLoading(false);
  };

  const handleCopyEssay = async () => {
    if (!essayText.trim()) return;
    try {
      await navigator.clipboard.writeText(essayText);
      setCopiedEssay(true);
      setTimeout(() => setCopiedEssay(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleManualSave = () => {
    upsertSavedDraft(critique);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleExportMarkdown = () => {
    if (!critique) return;
    const lines = [
      `# Essay Critique: ${title.trim() || 'Untitled Essay'}`,
      `Genre: ${essayType} · Level: ${audienceLevel}`,
      `Readiness: ${critique.overallAssessment.readinessLabel} (${critique.overallAssessment.estimatedGradeBand})`,
      '',
      '## Editorial Summary',
      critique.overallAssessment.summary,
      '',
      '## Thesis Assessment',
      critique.overallAssessment.thesisClarity,
      '',
      '## Top Revision Priorities',
      ...critique.overallAssessment.priorities.map((p, i) => `${i + 1}. ${p}`),
      '',
      '## Rubric Breakdown',
      ...critique.rubric.map(
        (r) => `- **${r.criterion}** (${r.score}/${r.maxScore} — ${r.verdict}): ${r.feedback} Next step: ${r.actionableStep}`
      ),
      '',
      '## Line Notes',
      ...critique.annotations.map(
        (a) =>
          `### [${a.category.toUpperCase()}] ${a.title}\n> "${a.quote}"\n\n${a.comment}\n\nSuggested revision: ${a.suggestedRevision}\n`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title.trim() || 'essay-critique').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadDraft = (draft: SavedDraft) => {
    setDraftId(draft.id);
    setTitle(draft.title === 'Untitled Essay' ? '' : draft.title);
    setEssayType(draft.essayType);
    setAudienceLevel(draft.audienceLevel);
    setEssayText(draft.essayText);
    setCritique(draft.critique);
    setAppliedIds(new Set());
    setSelectedAnnotationId(draft.critique?.annotations?.[0]?.id ?? null);
    setManuscriptMode(draft.critique ? 'annotated' : 'edit');
    setCritiqueTab('overview');
    setError(null);
    setChatMessages([]);
  };

  const handleDeleteDraft = (id: string) => {
    setSavedDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 px-6 py-3.5">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setManuscriptMode('edit');
              textareaRef.current?.focus();
            }}
            className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Folio Critique
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => {
                setManuscriptMode('edit');
                textareaRef.current?.focus();
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Workbench
            </button>
            <button
              type="button"
              onClick={() => setShowSamplesBar((prev) => !prev)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sample Essays
            </button>
            <button
              type="button"
              onClick={() => setCritiqueTab('overview')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rubric
            </button>
            <button
              type="button"
              onClick={() => setIsDraftsOpen(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Saved Drafts ({savedDrafts.length})
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCritique}
              disabled={isLoading}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? 'Analyzing...' : critique ? 'Re-Evaluate Draft' : 'Critique Essay'}
            </button>
          </div>
        </div>
      </header>

      {/* Optional Sample Essays Strip */}
      {showSamplesBar && (
        <div className="bg-white border-b border-slate-200 px-6 py-3">
          <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 mr-1">Load a sample draft:</span>
              {SAMPLE_ESSAYS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLoadSample(sample.id)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {sample.essayType}: {sample.title}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowSamplesBar(false)}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Editorial Configuration Strip */}
      <div className="border-b border-slate-200 bg-white/70 px-6 py-3">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-700 whitespace-nowrap">Genre</span>
              <select
                value={essayType}
                onChange={(e) => setEssayType(e.target.value as EssayType)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {ESSAY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-700 whitespace-nowrap">Level</span>
              <select
                value={audienceLevel}
                onChange={(e) => setAudienceLevel(e.target.value as AudienceLevel)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {AUDIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setShowPromptInput((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showPromptInput || customPrompt.trim()
                  ? 'border-blue-600/40 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {customPrompt.trim() ? 'Prompt Added' : '+ Assignment Prompt'}
            </button>

            <PWAInstallButton />

            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline Mode Active</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
              Focus:
            </span>
            {FOCUS_OPTIONS.map((area) => {
              const active = focusAreas.includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => toggleFocusArea(area)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  {area}
                </button>
              );
            })}
          </div>
        </div>

        {showPromptInput && (
          <div className="max-w-[1400px] mx-auto mt-3 pt-3 border-t border-slate-200/80">
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Optional: Paste your essay prompt, grading criteria, or specific concerns (e.g., 'Check if my counterargument in paragraph 4 feels rushed')..."
              className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        )}
      </div>

      {/* Main Split-Screen Workbench */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[680px]">
          {/* Left Pane: Essay Manuscript */}
          <section
            aria-label="Essay Manuscript"
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
          >
            {/* Manuscript Toolbar */}
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setManuscriptMode('edit')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    manuscriptMode === 'edit'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Write / Edit
                </button>
                <button
                  type="button"
                  disabled={!critique}
                  onClick={() => setManuscriptMode('annotated')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    !critique
                      ? 'text-slate-400 cursor-not-allowed'
                      : manuscriptMode === 'annotated'
                        ? 'bg-white text-slate-900 shadow-sm cursor-pointer'
                        : 'text-slate-600 hover:text-slate-900 cursor-pointer'
                  }`}
                >
                  Annotated Review
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.markdown"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import</span>
                </button>
                <button
                  type="button"
                  disabled={!essayText.trim()}
                  onClick={handleCopyEssay}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedEssay ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={!essayText.trim()}
                  onClick={handleManualSave}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{savedFeedback ? 'Saved' : 'Save Draft'}</span>
                </button>
              </div>
            </div>

            {/* Manuscript Body */}
            <div className="flex-1 flex flex-col overflow-y-auto">
              {manuscriptMode === 'annotated' && critique ? (
                <AnnotatedManuscript
                  title={title}
                  essayText={essayText}
                  annotations={critique.annotations}
                  selectedAnnotationId={selectedAnnotationId}
                  appliedIds={appliedIds}
                  onSelectAnnotation={handleSelectAnnotationFromManuscript}
                />
              ) : (
                <div className="flex-1 flex flex-col px-6 py-5 sm:px-8 sm:py-6">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Essay title (optional)"
                    className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 placeholder:text-slate-300 bg-transparent border-none focus:outline-none mb-4"
                  />
                  <textarea
                    ref={textareaRef}
                    value={essayText}
                    onChange={(e) => setEssayText(e.target.value)}
                    placeholder="Paste or type your essay here. Separate paragraphs with a blank line for clearest structure and line-note analysis..."
                    className="flex-1 min-h-[460px] w-full resize-none bg-transparent text-[15.5px] leading-[1.75] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Unboxed Metadata Footer */}
            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                <span>{stats.words} words</span>
                <span aria-hidden="true">·</span>
                <span>{stats.sentences} sentences</span>
                <span aria-hidden="true">·</span>
                <span>{stats.paragraphs} paragraphs</span>
                <span aria-hidden="true">·</span>
                <span>{stats.readMinutes} min read</span>
              </div>

              {essayText.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setEssayText('');
                    setTitle('');
                    setCritique(null);
                    setError(null);
                    setAppliedIds(new Set());
                    setChatMessages([]);
                    setManuscriptMode('edit');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Clear Draft
                </button>
              )}
            </div>
          </section>

          {/* Right Pane: Critique & Rubric Deck */}
          <section
            aria-label="Critique and Rubric Deck"
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
          >
            <CritiquePanel
              critique={critique}
              isLoading={isLoading}
              error={error}
              activeTab={critiqueTab}
              onTabChange={setCritiqueTab}
              selectedAnnotationId={selectedAnnotationId}
              onSelectAnnotation={handleSelectAnnotationFromPanel}
              appliedIds={appliedIds}
              onApplyRevision={handleApplyRevision}
              essayText={essayText}
              onLoadSample={handleLoadSample}
              chatMessages={chatMessages}
              onSendChatQuestion={handleSendChatQuestion}
              isChatLoading={isChatLoading}
              onExportMarkdown={handleExportMarkdown}
            />
          </section>
        </div>
      </main>

      <DraftsDrawer
        isOpen={isDraftsOpen}
        drafts={savedDrafts}
        activeDraftId={draftId}
        onClose={() => setIsDraftsOpen(false)}
        onLoadDraft={handleLoadDraft}
        onDeleteDraft={handleDeleteDraft}
      />
    </div>
  );
}
