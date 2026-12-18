import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileWarning,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  AnnotationCategory,
  CritiqueResult,
  EditorChatMessage,
  EssayAnnotation,
  RewriteOption,
} from '../types/critique';
import { generateLocalRewrites } from '../utils/offlineCritiqueEngine';

export type CritiqueTab = 'overview' | 'notes' | 'ask';

interface CritiquePanelProps {
  critique: CritiqueResult | null;
  isLoading: boolean;
  error: string | null;
  activeTab: CritiqueTab;
  onTabChange: (tab: CritiqueTab) => void;
  selectedAnnotationId: string | null;
  onSelectAnnotation: (id: string) => void;
  appliedIds: Set<string>;
  onApplyRevision: (annotationId: string, originalQuote: string, revisedText: string) => void;
  essayText: string;
  onLoadSample: (sampleId: string) => void;
  chatMessages: EditorChatMessage[];
  onSendChatQuestion: (question: string) => Promise<void>;
  isChatLoading: boolean;
  onExportMarkdown: () => void;
}

const CATEGORY_META: Record<
  AnnotationCategory,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  strength: {
    label: 'Strength',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  logic: {
    label: 'Logic',
    colorClass: 'text-rose-700',
    Icon: FileWarning,
  },
  clarity: {
    label: 'Clarity',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  style: {
    label: 'Style',
    colorClass: 'text-blue-700',
    Icon: Wand2,
  },
  mechanics: {
    label: 'Mechanics',
    colorClass: 'text-violet-700',
    Icon: BookOpen,
  },
};

const REWRITE_GOALS = [
  'More Concise & Direct',
  'Stronger Analytical Precision',
  'More Vivid & Engaging',
  'Formal Academic Tone',
];

export function CritiquePanel({
  critique,
  isLoading,
  error,
  activeTab,
  onTabChange,
  selectedAnnotationId,
  onSelectAnnotation,
  appliedIds,
  onApplyRevision,
  onLoadSample,
  chatMessages,
  onSendChatQuestion,
  isChatLoading,
  onExportMarkdown,
}: CritiquePanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | AnnotationCategory>('all');
  const [rewriteTargetId, setRewriteTargetId] = useState<string | null>(null);
  const [rewriteGoal, setRewriteGoal] = useState<string>(REWRITE_GOALS[0]);
  const [rewriteOptions, setRewriteOptions] = useState<Record<string, RewriteOption[]>>({});
  const [rewriteLoadingId, setRewriteLoadingId] = useState<string | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleFetchRewrites = (ann: EssayAnnotation, goal: string) => {
    setRewriteTargetId(ann.id);
    setRewriteLoadingId(ann.id);
    setRewriteError(null);
    const passage = appliedIds.has(ann.id) ? ann.suggestedRevision : ann.quote;
    const options = generateLocalRewrites(passage, goal);
    setRewriteOptions((prev) => ({ ...prev, [ann.id]: options }));
    setRewriteLoadingId(null);
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isChatLoading) return;
    setChatInput('');
    await onSendChatQuestion(trimmed);
  };

  if (isLoading) {
    return (
      <div className="p-6 sm:p-8 flex flex-col justify-center min-h-[420px]">
        <div className="max-w-md space-y-4">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-blue-700">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Reading manuscript and preparing critique</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Evaluating thesis clarity, argument structure, evidence, prose rhythm, and line-level
            passages tailored to your selected genre and audience.
          </p>
          <div className="space-y-2.5 pt-2">
            <div className="h-3 bg-slate-200/70 rounded w-5/6 animate-pulse" />
            <div className="h-3 bg-slate-200/70 rounded w-full animate-pulse" />
            <div className="h-3 bg-slate-200/70 rounded w-2/3 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 sm:p-8">
        <div className="border border-rose-200 bg-rose-50/70 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Critique could not be completed</span>
          </div>
          <p className="text-sm text-rose-700 leading-relaxed">{error}</p>
        </div>
      </div>
    );
  }

  if (!critique) {
    return (
      <div className="p-6 sm:p-8 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-medium text-blue-700">On-Device Critique Rubric · Runs Offline</p>
          <h2 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Paste your draft on the left for instant, private, on-device feedback.
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
            Everything runs directly inside your browser with no account, no fees, and no internet
            required once loaded—covering five rubric dimensions, passive-voice and clarity
            checks, and one-click passage rewrites.
          </p>
        </div>

        <div className="border-t border-slate-200 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">01. Thesis & Argument</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Tests whether your central claim is specific, arguable, and sustained across paragraphs.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">02. Evidence & Analysis</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Checks how convincingly examples, quotes, or data are unpacked rather than dropped in.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">03. Structure & Flow</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Traces paragraph progression, transitions, opening hook, and conclusion payoff.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">04. Line-Level Craft</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Pinpoints exact sentences to tighten, clarify, or elevate with drop-in rewrites.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-6 space-y-3">
          <p className="text-xs font-medium text-slate-700">
            Want to see a critique in action? Load a sample draft:
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onLoadSample('quiet-cities')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Argumentative: Quieter Cities
            </button>
            <button
              type="button"
              onClick={() => onLoadSample('clockwork-garden')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admissions: Neighborhood Clock
            </button>
            <button
              type="button"
              onClick={() => onLoadSample('shelley-ambition')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Literary: Frankenstein
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredAnnotations =
    categoryFilter === 'all'
      ? critique.annotations
      : critique.annotations.filter((a) => a.category === categoryFilter);

  const averageScore =
    critique.rubric.length > 0
      ? (
          critique.rubric.reduce((sum, item) => sum + item.score, 0) / critique.rubric.length
        ).toFixed(1)
      : '—';

  return (
    <div className="flex flex-col h-full">
      {/* Sub-navigation tabs */}
      <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Overview & Rubric
          </button>
          <button
            type="button"
            onClick={() => onTabChange('notes')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'notes'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Line Notes ({critique.annotations.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('ask')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'ask'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ask Editor
          </button>
        </div>

        <button
          type="button"
          onClick={onExportMarkdown}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Export Notes
        </button>
      </div>

      {/* Scrollable Critique Content */}
      <div className="p-6 space-y-7 overflow-y-auto flex-1">
        {activeTab === 'overview' && (
          <>
            {/* Editorial Summary */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-blue-700">
                    {critique.overallAssessment.readinessLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{critique.overallAssessment.estimatedGradeBand}</span>
                </div>
                <div className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                  {averageScore} / 10 avg
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-800">
                {critique.overallAssessment.summary}
              </p>

              <div className="pt-2 border-t border-slate-200/80">
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Thesis Assessment</h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {critique.overallAssessment.thesisClarity}
                </p>
              </div>
            </section>

            {/* Strengths & Revision Priorities */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-slate-200">
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>What Works Well</span>
                </h3>
                <ul className="space-y-2">
                  {critique.overallAssessment.strengths.map((item, idx) => (
                    <li key={idx} className="text-xs text-slate-700 leading-relaxed flex gap-2">
                      <span className="font-mono text-slate-400 tabular-nums shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <ArrowRight className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Top Revision Priorities</span>
                </h3>
                <ul className="space-y-2">
                  {critique.overallAssessment.priorities.map((item, idx) => (
                    <li key={idx} className="text-xs text-slate-700 leading-relaxed flex gap-2">
                      <span className="font-mono text-blue-700 font-medium tabular-nums shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Rubric Matrix */}
            <section className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex items-baseline justify-between">
                <h3 className="font-editorial text-lg font-semibold text-slate-900">
                  Rubric Breakdown
                </h3>
                <span className="text-xs text-slate-500">Scored 1–10 per criterion</span>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
                {critique.rubric.map((row) => {
                  const pct = Math.max(0, Math.min(100, (row.score / row.maxScore) * 100));
                  const barColor =
                    row.score >= 8
                      ? 'bg-emerald-600'
                      : row.score >= 6
                        ? 'bg-blue-600'
                        : 'bg-amber-600';
                  return (
                    <div key={row.criterion} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {row.criterion}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                            {row.verdict}
                          </span>
                        </div>
                        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                          {row.score}/{row.maxScore}
                        </span>
                      </div>

                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">{row.feedback}</p>
                      <p className="text-xs text-blue-800 leading-relaxed">
                        <span className="font-semibold">Next step:</span> {row.actionableStep}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Opening & Conclusion */}
            <section className="pt-5 border-t border-slate-200 grid grid-cols-1 gap-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">
                  Opening & Hook Analysis
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {critique.openingHookCritique}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">
                  Conclusion & Resonance
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {critique.conclusionCritique}
                </p>
              </div>
            </section>
          </>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-4">
            {/* Category Filter */}
            <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-200">
              {(['all', 'logic', 'clarity', 'style', 'mechanics', 'strength'] as const).map(
                (cat) => {
                  const isActive = categoryFilter === cat;
                  const count =
                    cat === 'all'
                      ? critique.annotations.length
                      : critique.annotations.filter((a) => a.category === cat).length;
                  if (cat !== 'all' && count === 0) return null;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                    >
                      {cat === 'all' ? 'All' : CATEGORY_META[cat].label} ({count})
                    </button>
                  );
                }
              )}
            </div>

            {filteredAnnotations.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No annotations in this category.
              </p>
            ) : (
              <div className="space-y-4">
                {filteredAnnotations.map((ann) => {
                  const meta = CATEGORY_META[ann.category];
                  const Icon = meta.Icon;
                  const isSelected = ann.id === selectedAnnotationId;
                  const isApplied = appliedIds.has(ann.id);
                  const alts = rewriteOptions[ann.id];
                  const isShowingRewrites = rewriteTargetId === ann.id;

                  return (
                    <div
                      key={ann.id}
                      onClick={() => onSelectAnnotation(ann.id)}
                      className={`p-4 rounded-xl border bg-white transition-colors cursor-pointer space-y-3 ${
                        isSelected
                          ? 'border-blue-600 ring-1 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${meta.colorClass}`} />
                          <span className={`text-xs font-semibold ${meta.colorClass}`}>
                            {meta.label}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {ann.title}
                          </span>
                        </div>
                        {isApplied && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Applied
                          </span>
                        )}
                      </div>

                      <blockquote className="text-xs italic text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/80 leading-relaxed">
                        &ldquo;{ann.quote}&rdquo;
                      </blockquote>

                      <p className="text-xs text-slate-700 leading-relaxed">{ann.comment}</p>

                      {ann.suggestedRevision &&
                        ann.suggestedRevision.trim() !== ann.quote.trim() && (
                          <div className="pt-2 border-t border-slate-100 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-700">
                                Suggested Revision
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopyText(ann.id, ann.suggestedRevision);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-600 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  {copiedId === ann.id ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-700" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      Copy
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isApplied}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onApplyRevision(ann.id, ann.quote, ann.suggestedRevision);
                                  }}
                                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                                    isApplied
                                      ? 'bg-emerald-50 text-emerald-700 cursor-default'
                                      : 'bg-blue-700 text-white hover:bg-blue-800 cursor-pointer'
                                  }`}
                                >
                                  {isApplied ? 'Applied to Draft' : 'Apply Revision'}
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-slate-800 bg-blue-50/60 border border-blue-100 rounded-lg px-3 py-2 leading-relaxed">
                              {ann.suggestedRevision}
                            </p>
                          </div>
                        )}

                      {/* More Rewrite Options */}
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isShowingRewrites && alts) {
                              setRewriteTargetId(null);
                            } else {
                              handleFetchRewrites(ann, rewriteGoal);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {isShowingRewrites && alts
                              ? 'Hide alternative rewrites'
                              : 'Explore alternative rewrites'}
                          </span>
                        </button>
                      </div>

                      {isShowingRewrites && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="pt-3 border-t border-slate-200 space-y-3"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            {REWRITE_GOALS.map((goal) => (
                              <button
                                key={goal}
                                type="button"
                                onClick={() => {
                                  setRewriteGoal(goal);
                                  handleFetchRewrites(ann, goal);
                                }}
                                className={`px-2 py-1 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                  rewriteGoal === goal
                                    ? 'border-blue-600 bg-blue-50 text-blue-800 font-medium'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {goal}
                              </button>
                            ))}
                          </div>

                          {rewriteLoadingId === ann.id ? (
                            <p className="text-xs text-slate-500">Generating alternatives...</p>
                          ) : rewriteError ? (
                            <p className="text-xs text-rose-700">{rewriteError}</p>
                          ) : alts && alts.length > 0 ? (
                            <div className="space-y-2">
                              {alts.map((opt, idx) => (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-slate-800">
                                      {opt.label}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onApplyRevision(ann.id, ann.quote, opt.revisedText)
                                      }
                                      className="px-2 py-0.5 text-xs font-medium text-blue-700 hover:text-blue-900 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                      Use This
                                    </button>
                                  </div>
                                  <p className="text-xs text-slate-800 leading-relaxed">
                                    {opt.revisedText}
                                  </p>
                                  <p className="text-xs text-slate-500">{opt.rationale}</p>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'ask' && (
          <div className="flex flex-col h-full min-h-[420px] justify-between gap-4">
            <div className="space-y-4">
              <div>
                <h3 className="font-editorial text-lg font-semibold text-slate-900">
                  Ask Your Editor
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Ask follow-up questions about your thesis, paragraph transitions, counterarguments,
                  or tone.
                </p>
              </div>

              {chatMessages.length === 0 ? (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-medium text-slate-500">Suggested questions:</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'How can I make my thesis sharper?',
                      'Where does my argument lose momentum?',
                      'Suggest a stronger closing sentence.',
                    ].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onSendChatQuestion(q)}
                        className="px-3 py-1.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-slate-900 text-white ml-8'
                          : 'bg-white border border-slate-200 text-slate-800 mr-4'
                      }`}
                    >
                      <div className="text-xs font-semibold mb-1 opacity-75">
                        {msg.role === 'user' ? 'You' : 'Editor'}
                      </div>
                      <div className="whitespace-pre-wrap text-xs leading-relaxed">{msg.text}</div>
                    </div>
                  ))}
                  {isChatLoading && (
                    <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-500 mr-4 flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5 animate-pulse" />
                      <span>Drafting editorial response...</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleChatSubmit} className="pt-3 border-t border-slate-200 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about a specific paragraph, claim, or transition..."
                className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || isChatLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ask</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
