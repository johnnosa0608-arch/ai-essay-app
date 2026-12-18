import { Trash2, X } from 'lucide-react';
import type { SavedDraft } from '../types/critique';

interface DraftsDrawerProps {
  isOpen: boolean;
  drafts: SavedDraft[];
  activeDraftId: string | null;
  onClose: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
}

export function DraftsDrawer({
  isOpen,
  drafts,
  activeDraftId,
  onClose,
  onLoadDraft,
  onDeleteDraft,
}: DraftsDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
        aria-label="Saved Drafts"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-slate-900">Saved Drafts</h2>
            <p className="text-xs text-slate-500">Stored locally in your browser</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved drafts"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {drafts.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <p className="text-sm font-medium text-slate-700">No saved drafts yet</p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Whenever you run a critique or click Save Draft, your manuscript and rubric notes
                appear here so you can compare revisions.
              </p>
            </div>
          ) : (
            drafts.map((draft) => {
              const isActive = draft.id === activeDraftId;
              const words = draft.essayText.trim().split(/\s+/).filter(Boolean).length;
              const formattedDate = new Date(draft.updatedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={draft.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    isActive
                      ? 'border-blue-600 bg-blue-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadDraft(draft);
                        onClose();
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {draft.title || 'Untitled Essay'}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>{draft.essayType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{draft.audienceLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{words} words</span>
                      </div>
                      <div className="mt-1.5 text-xs text-slate-400">
                        {formattedDate}
                        {draft.critique ? ' · Critiqued' : ' · Draft only'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteDraft(draft.id)}
                      aria-label={`Delete ${draft.title || 'Untitled Essay'}`}
                      className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
