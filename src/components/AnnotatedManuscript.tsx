import { useMemo } from 'react';
import type { AnnotationCategory, EssayAnnotation } from '../types/critique';

interface AnnotatedManuscriptProps {
  title: string;
  essayText: string;
  annotations: EssayAnnotation[];
  selectedAnnotationId: string | null;
  appliedIds: Set<string>;
  onSelectAnnotation: (id: string) => void;
}

interface TextSegment {
  text: string;
  annotation?: EssayAnnotation;
}

const CATEGORY_HIGHLIGHT_STYLES: Record<
  AnnotationCategory,
  { idle: string; active: string; tag: string }
> = {
  strength: {
    idle: 'bg-emerald-50/90 border-b-2 border-emerald-600/60 text-slate-900 hover:bg-emerald-100/80',
    active: 'bg-emerald-100 border-b-2 border-emerald-700 text-slate-950 ring-2 ring-emerald-500/30',
    tag: 'Strength',
  },
  logic: {
    idle: 'bg-rose-50/90 border-b-2 border-rose-600/60 text-slate-900 hover:bg-rose-100/80',
    active: 'bg-rose-100 border-b-2 border-rose-700 text-slate-950 ring-2 ring-rose-500/30',
    tag: 'Logic',
  },
  clarity: {
    idle: 'bg-amber-50/90 border-b-2 border-amber-600/60 text-slate-900 hover:bg-amber-100/80',
    active: 'bg-amber-100 border-b-2 border-amber-700 text-slate-950 ring-2 ring-amber-500/30',
    tag: 'Clarity',
  },
  style: {
    idle: 'bg-blue-50/90 border-b-2 border-blue-600/60 text-slate-900 hover:bg-blue-100/80',
    active: 'bg-blue-100 border-b-2 border-blue-700 text-slate-950 ring-2 ring-blue-500/30',
    tag: 'Style',
  },
  mechanics: {
    idle: 'bg-violet-50/90 border-b-2 border-violet-600/60 text-slate-900 hover:bg-violet-100/80',
    active: 'bg-violet-100 border-b-2 border-violet-700 text-slate-950 ring-2 ring-violet-500/30',
    tag: 'Mechanics',
  },
};

function segmentParagraph(
  paragraph: string,
  annotations: EssayAnnotation[],
  appliedIds: Set<string>
): TextSegment[] {
  const matches: Array<{ start: number; end: number; annotation: EssayAnnotation }> = [];

  for (const ann of annotations) {
    if (!ann.quote) continue;
    const needle = appliedIds.has(ann.id) ? ann.suggestedRevision : ann.quote;
    if (!needle) continue;
    const idx = paragraph.indexOf(needle);
    if (idx !== -1) {
      matches.push({ start: idx, end: idx + needle.length, annotation: ann });
    }
  }

  matches.sort((a, b) => a.start - b.start || b.end - a.end);

  const nonOverlapping: typeof matches = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start >= cursor) {
      nonOverlapping.push(m);
      cursor = m.end;
    }
  }

  if (nonOverlapping.length === 0) {
    return [{ text: paragraph }];
  }

  const segments: TextSegment[] = [];
  let pos = 0;
  for (const m of nonOverlapping) {
    if (m.start > pos) {
      segments.push({ text: paragraph.slice(pos, m.start) });
    }
    segments.push({
      text: paragraph.slice(m.start, m.end),
      annotation: m.annotation,
    });
    pos = m.end;
  }
  if (pos < paragraph.length) {
    segments.push({ text: paragraph.slice(pos) });
  }

  return segments;
}

export function AnnotatedManuscript({
  title,
  essayText,
  annotations,
  selectedAnnotationId,
  appliedIds,
  onSelectAnnotation,
}: AnnotatedManuscriptProps) {
  const paragraphs = useMemo(() => {
    return essayText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [essayText]);

  return (
    <div className="px-6 py-6 sm:px-8 sm:py-7">
      {title.trim() ? (
        <h2 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 mb-5 text-balance">
          {title}
        </h2>
      ) : null}

      <div className="space-y-5 text-[16px] leading-[1.78] text-slate-800 max-w-[68ch]">
        {paragraphs.map((paragraph, pIdx) => {
          const segments = segmentParagraph(paragraph, annotations, appliedIds);
          return (
            <p key={pIdx} className="whitespace-pre-wrap">
              {segments.map((seg, sIdx) => {
                if (!seg.annotation) {
                  return <span key={sIdx}>{seg.text}</span>;
                }
                const isSelected = seg.annotation.id === selectedAnnotationId;
                const styles = CATEGORY_HIGHLIGHT_STYLES[seg.annotation.category];
                return (
                  <button
                    key={`${seg.annotation.id}-${sIdx}`}
                    type="button"
                    onClick={() => onSelectAnnotation(seg.annotation!.id)}
                    title={`${styles.tag}: ${seg.annotation.title}`}
                    className={`inline text-left rounded-[3px] px-0.5 py-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                      isSelected ? styles.active : styles.idle
                    }`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </p>
          );
        })}
      </div>

      <div className="mt-8 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        <span className="font-medium text-slate-700">Highlight key:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-1 bg-emerald-600 inline-block" aria-hidden="true" />
          Strength
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-1 bg-rose-600 inline-block" aria-hidden="true" />
          Logic
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-1 bg-amber-600 inline-block" aria-hidden="true" />
          Clarity
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-1 bg-blue-600 inline-block" aria-hidden="true" />
          Style
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-1 bg-violet-600 inline-block" aria-hidden="true" />
          Mechanics
        </span>
      </div>
    </div>
  );
}
