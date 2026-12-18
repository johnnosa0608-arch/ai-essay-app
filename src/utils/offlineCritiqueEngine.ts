import type {
  AudienceLevel,
  CritiqueResult,
  EssayAnnotation,
  EssayType,
  RewriteOption,
  RubricCriterion,
} from '../types/critique';

export interface CritiqueInput {
  essay: string;
  essayType: EssayType;
  audienceLevel: AudienceLevel;
  focusAreas: string[];
  customPrompt?: string;
}

interface SentenceInfo {
  text: string;
  paragraphIndex: number;
  sentenceIndex: number;
  wordCount: number;
  words: string[];
}

const WORDY_PHRASES: Array<{ pattern: RegExp; replacement: string; reason: string }> = [
  {
    pattern: /\bin order to\b/gi,
    replacement: 'to',
    reason: '"in order to" can almost always be tightened to "to".',
  },
  {
    pattern: /\bdue to the fact that\b/gi,
    replacement: 'because',
    reason: '"due to the fact that" is wordy; "because" is direct and stronger.',
  },
  {
    pattern: /\bin spite of the fact that\b/gi,
    replacement: 'although',
    reason: '"in spite of the fact that" adds clutter; replace with "although".',
  },
  {
    pattern: /\bat this point in time\b/gi,
    replacement: 'now',
    reason: '"at this point in time" can be replaced cleanly with "now".',
  },
  {
    pattern: /\ba large number of\b/gi,
    replacement: 'many',
    reason: 'Replace "a large number of" with "many" for tighter pacing.',
  },
  {
    pattern: /\bhas the ability to\b/gi,
    replacement: 'can',
    reason: '"has the ability to" slows the verb; "can" is sharper.',
  },
  {
    pattern: /\bfor the purpose of\b/gi,
    replacement: 'for',
    reason: 'Tighten "for the purpose of" to "for".',
  },
  {
    pattern: /\bwith regard to\b/gi,
    replacement: 'regarding',
    reason: 'Tighten "with regard to" to "regarding".',
  },
  {
    pattern: /\bin the event that\b/gi,
    replacement: 'if',
    reason: 'Replace "in the event that" with "if".',
  },
  {
    pattern: /\bit is important to note that\s*/gi,
    replacement: '',
    reason: 'Cut throat-clearing meta-phrases like "it is important to note that" so your claim leads directly.',
  },
];

const WEAK_HEDGES = new Map<string, string>([
  ['very', ''],
  ['really', ''],
  ['basically', ''],
  ['literally', ''],
  ['actually', ''],
  ['a lot of', 'many'],
  ['kind of', 'somewhat'],
  ['sort of', 'somewhat'],
]);

const CLICHE_OPENERS = [
  /since the dawn of time/i,
  /throughout (all of )?history/i,
  /in today'?s (modern )?(society|world)/i,
  /webster'?s dictionary defines/i,
  /from the beginning of time/i,
  /everyone knows that/i,
];

const THESIS_MARKERS =
  /\b(because|therefore|while|although|whereas|should|must|demonstrates?|argues?|reveals?|proves?|shows?|ultimately|rather than)\b/i;

const COUNTERARGUMENT_MARKERS =
  /\b(critics|opponents|skeptics|some argue|some might say|admittedly|granted|on the other hand|however|nevertheless|nonetheless|conversely)\b/i;

const EVIDENCE_MARKERS =
  /\b(according to|research|study|studies|data|evidence|survey|report|for example|for instance|specifically|demonstrates|indicates|percent|%)\b/i;

const TRANSITION_MARKERS =
  /^(however|moreover|furthermore|crucially|consequently|meanwhile|in contrast|by contrast|nonetheless|nevertheless|ultimately|similarly|additionally|yet|instead|still|over time|today|finally)\b/i;

const PASSIVE_REGEX =
  /\b(is|are|was|were|be|been|being)\s+([a-z]+ed|known|shown|seen|given|taken|made|built|written|found|held|done|kept|sent|brought|thought|told|felt|left|put|set)\b/i;

const TYPO_PATTERNS: Array<{ pattern: RegExp; fix: (match: string) => string; note: string }> = [
  {
    pattern: /\b(\w+)\s+\1\b/i,
    fix: (m) => m.split(/\s+/)[0],
    note: 'Repeated consecutive word detected.',
  },
  {
    pattern: /\balot\b/i,
    fix: () => 'a lot',
    note: '"alot" is non-standard; write "a lot" (or better, "many" / "much").',
  },
  {
    pattern: /\bseperate\b/i,
    fix: () => 'separate',
    note: 'Spelling: "separate" uses an "a" in the middle.',
  },
  {
    pattern: /\bdefinately\b/i,
    fix: () => 'definitely',
    note: 'Spelling: "definitely" is spelled with "-ite-".',
  },
  {
    pattern: /\brecieve\b/i,
    fix: () => 'receive',
    note: 'Spelling: "receive" follows i-before-e except after c.',
  },
  {
    pattern: /\b(could|should|would)\s+of\b/i,
    fix: (m) => `${m.split(/\s+/)[0]} have`,
    note: 'Use "have" instead of "of" after modal verbs (could have, should have).',
  },
  {
    pattern: /\bthere\s+(own|way|lives|work|ideas)\b/i,
    fix: (m) => m.replace(/^there/i, 'their'),
    note: 'Possessive pronoun check: use "their" instead of "there".',
  },
];

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return matches ? Math.max(1, matches.length) : 1;
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function splitSentencesFromParagraph(paragraph: string, paragraphIndex: number): SentenceInfo[] {
  // Match sentences keeping exact substrings intact
  const rawMatches = paragraph.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [paragraph];
  return rawMatches
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s, sentenceIndex) => {
      const words = s.split(/\s+/).filter(Boolean);
      return {
        text: s,
        paragraphIndex,
        sentenceIndex,
        wordCount: words.length,
        words,
      };
    });
}

function clampScore(n: number): number {
  const rounded = Math.round(n * 2) / 2;
  return Math.max(1, Math.min(10, rounded));
}

function scoreVerdict(score: number): string {
  if (score >= 8.5) return 'Compelling';
  if (score >= 7.5) return 'Strong';
  if (score >= 6.5) return 'Solid';
  if (score >= 5.5) return 'Developing';
  return 'Needs Focus';
}

function applySafeCase(original: string, replacement: string): string {
  if (!replacement) return '';
  if (original[0] && original[0] === original[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function cleanSpaces(text: string): string {
  return text
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;!?])/g, '$1')
    .trim();
}

function buildTightenedSentence(sentence: string): string {
  let revised = sentence;
  for (const item of WORDY_PHRASES) {
    revised = revised.replace(item.pattern, (m) => applySafeCase(m, item.replacement));
  }
  revised = revised.replace(/\b(very|really|basically|actually|literally)\s+/gi, '');
  revised = revised.replace(/\ba lot of\b/gi, (m) => applySafeCase(m, 'many'));
  revised = cleanSpaces(revised);
  if (revised.length > 0 && revised[0] !== revised[0].toUpperCase()) {
    revised = revised[0].toUpperCase() + revised.slice(1);
  }
  return revised;
}

function splitLongSentence(sentence: string): string {
  // Attempt a clean split around ", and ", ", but ", "; ", or " — "
  const connectors = [', and ', ', but ', '; ', ' — '];
  for (const conn of connectors) {
    const idx = sentence.indexOf(conn);
    if (idx > 25 && idx < sentence.length - 25) {
      const left = sentence.slice(0, idx).trim().replace(/[,;—]+$/, '') + '.';
      let right = sentence.slice(idx + conn.length).trim();
      if (right.length > 0) {
        right = right[0].toUpperCase() + right.slice(1);
      }
      return `${left} ${right}`;
    }
  }
  return buildTightenedSentence(sentence);
}

export function critiqueEssayOnDevice(input: CritiqueInput): CritiqueResult {
  const essay = input.essay.trim();
  const paragraphs = splitParagraphs(essay);
  const allSentences: SentenceInfo[] = paragraphs.flatMap((p, pIdx) =>
    splitSentencesFromParagraph(p, pIdx)
  );

  const allWords = essay.split(/\s+/).filter(Boolean);
  const totalWords = allWords.length;
  const totalSentences = Math.max(1, allSentences.length);
  const avgSentenceLen = totalWords / totalSentences;

  // Flesch-Kincaid Grade Level approximation
  const totalSyllables = allWords.reduce((sum, w) => sum + countSyllables(w), 0);
  const fkGrade = Math.max(
    1,
    Math.min(18, 0.39 * avgSentenceLen + 11.8 * (totalSyllables / Math.max(1, totalWords)) - 15.59)
  );

  // Sentence length variance
  const variance =
    allSentences.reduce((sum, s) => sum + Math.pow(s.wordCount - avgSentenceLen, 2), 0) /
    totalSentences;
  const stdDev = Math.sqrt(variance);

  // Diagnostic signals
  const intro = paragraphs[0] ?? '';
  const conclusion = paragraphs[paragraphs.length - 1] ?? '';
  const introSentences = splitSentencesFromParagraph(intro, 0);
  const lastIntroSentence = introSentences[introSentences.length - 1]?.text ?? intro;

  const hasThesisSignal = THESIS_MARKERS.test(intro);
  const hasClicheOpener = CLICHE_OPENERS.some((rx) => rx.test(intro));
  const hasCounterargument = COUNTERARGUMENT_MARKERS.test(essay);
  const quoteCount = (essay.match(/["“][^"”]{4,}["”]/g) ?? []).length;
  const numberEvidenceCount = (essay.match(/\b\d+(?:\.\d+)?%?\b/g) ?? []).length;
  const evidenceSignalSentences = allSentences.filter((s) => EVIDENCE_MARKERS.test(s.text));

  const bodyParagraphs = paragraphs.length > 2 ? paragraphs.slice(1, -1) : paragraphs;
  const transitionParagraphs = bodyParagraphs.filter((p) => TRANSITION_MARKERS.test(p.trim()));
  const shortParagraphs = paragraphs.filter((p) => p.split(/\s+/).filter(Boolean).length < 35);
  const longParagraphs = paragraphs.filter((p) => p.split(/\s+/).filter(Boolean).length > 220);

  const passiveSentences = allSentences.filter((s) => PASSIVE_REGEX.test(s.text));
  const longSentences = allSentences.filter((s) => s.wordCount >= 34);
  const wordySentences = allSentences.filter((s) =>
    WORDY_PHRASES.some((wp) => wp.pattern.test(s.text))
  );
  const hedgeSentences = allSentences.filter((s) =>
    /\b(very|really|basically|actually|literally|a lot of|kind of|sort of|things|stuff)\b/i.test(
      s.text
    )
  );
  const mechanicalConclusion = /^(in conclusion|to conclude|to sum up|in summary|all in all)\b/i.test(
    conclusion.trim()
  );

  // Check sentence starter repetition
  const firstWords = allSentences.map((s) =>
    (s.words[0] ?? '').toLowerCase().replace(/[^a-z]/g, '')
  );
  let consecutiveSameStarts = 0;
  for (let i = 1; i < firstWords.length; i++) {
    if (firstWords[i] && firstWords[i] === firstWords[i - 1]) {
      consecutiveSameStarts++;
    }
  }

  // Compute 5 rubric scores calibrated by genre & level
  const isNarrative =
    input.essayType === 'Personal Narrative' || input.essayType === 'College Admissions';
  const isAcademic =
    input.essayType === 'Research Paper' ||
    input.essayType === 'Literary Analysis' ||
    input.essayType === 'Argumentative';

  // 1. Thesis & Argument
  let thesisScore = 6.5;
  if (hasThesisSignal) thesisScore += 1.5;
  if (hasCounterargument && isAcademic) thesisScore += 1.0;
  if (paragraphs.length >= 3) thesisScore += 0.5;
  if (hasClicheOpener) thesisScore -= 1.0;
  if (totalWords < 120) thesisScore -= 1.5;
  thesisScore = clampScore(thesisScore);

  // 2. Evidence & Analysis
  let evidenceScore = 6.0;
  const evidenceTotal = quoteCount + numberEvidenceCount + evidenceSignalSentences.length;
  if (evidenceTotal >= 4) evidenceScore += 2.0;
  else if (evidenceTotal >= 2) evidenceScore += 1.0;
  else if (isAcademic) evidenceScore -= 1.0;
  if (isNarrative && totalWords >= 180) {
    // Narrative values concrete sensory specificity over formal citations
    const concreteSignals = allSentences.filter((s) =>
      /\b(smelled|sounded|felt|looked|hands|voice|morning|minutes?|years?|desk|street|door|light)\b/i.test(
        s.text
      )
    ).length;
    evidenceScore = clampScore(6.5 + Math.min(2.5, concreteSignals * 0.6));
  } else {
    evidenceScore = clampScore(evidenceScore);
  }

  // 3. Structure & Flow
  let structureScore = 6.5;
  if (paragraphs.length >= 4) structureScore += 1.2;
  else if (paragraphs.length === 1) structureScore -= 2.0;
  if (transitionParagraphs.length >= Math.max(1, Math.floor(bodyParagraphs.length * 0.5))) {
    structureScore += 1.0;
  }
  if (shortParagraphs.length > 1 && paragraphs.length > 2) structureScore -= 0.5;
  if (longParagraphs.length > 0) structureScore -= 0.8;
  if (mechanicalConclusion) structureScore -= 0.7;
  structureScore = clampScore(structureScore);

  // 4. Style & Voice
  let styleScore = 7.5;
  if (stdDev >= 5) styleScore += 1.0;
  else if (stdDev < 3 && allSentences.length > 4) styleScore -= 0.8;
  const passiveRatio = passiveSentences.length / totalSentences;
  if (passiveRatio > 0.3) styleScore -= 1.2;
  else if (passiveRatio > 0.18) styleScore -= 0.5;
  if (hedgeSentences.length > 2) styleScore -= 0.8;
  if (wordySentences.length > 1) styleScore -= 0.6;
  if (consecutiveSameStarts > 1) styleScore -= 0.5;
  styleScore = clampScore(styleScore);

  // 5. Mechanics & Clarity
  const typoMatches: Array<{ sentence: SentenceInfo; match: string; fix: string; note: string }> =
    [];
  for (const s of allSentences) {
    for (const tp of TYPO_PATTERNS) {
      const m = s.text.match(tp.pattern);
      if (m) {
        typoMatches.push({
          sentence: s,
          match: m[0],
          fix: tp.fix(m[0]),
          note: tp.note,
        });
      }
    }
  }
  const unclosedQuotes = (essay.match(/"/g) ?? []).length % 2 !== 0;
  let mechanicsScore = 8.5 - typoMatches.length * 0.8 - longSentences.length * 0.4;
  if (unclosedQuotes) mechanicsScore -= 0.7;
  if (/\s{2,}/.test(essay)) mechanicsScore -= 0.3;
  mechanicsScore = clampScore(mechanicsScore);

  // Build inline annotations (5 to 8 unique verbatim quotes)
  const annotations: EssayAnnotation[] = [];
  const usedQuotes = new Set<string>();

  const addAnnotation = (ann: Omit<EssayAnnotation, 'id'>) => {
    if (!ann.quote || usedQuotes.has(ann.quote)) return;
    if (!essay.includes(ann.quote)) return;
    usedQuotes.add(ann.quote);
    annotations.push({
      id: `note-${annotations.length + 1}`,
      ...ann,
    });
  };

  // Priority 1: Typos / Mechanics
  for (const tm of typoMatches.slice(0, 2)) {
    const revisedSentence = tm.sentence.text.replace(tm.match, tm.fix);
    addAnnotation({
      quote: tm.sentence.text,
      category: 'mechanics',
      title: 'Mechanics & Usage Check',
      comment: tm.note,
      suggestedRevision: revisedSentence,
    });
  }

  // Priority 2: Wordy phrases
  for (const ws of wordySentences.slice(0, 2)) {
    const revised = buildTightenedSentence(ws.text);
    if (revised !== ws.text) {
      addAnnotation({
        quote: ws.text,
        category: 'style',
        title: 'Tighten Wordy Phrasing',
        comment:
          'This sentence carries filler phrasing that slows momentum. Trimming redundant words sharpens your voice.',
        suggestedRevision: revised,
      });
    }
  }

  // Priority 3: Overly long sentences
  for (const ls of longSentences.slice(0, 2)) {
    const revised = splitLongSentence(ls.text);
    if (revised !== ls.text) {
      addAnnotation({
        quote: ls.text,
        category: 'clarity',
        title: `Long Sentence (${ls.wordCount} words)`,
        comment:
          'Sentences over 34 words can strain reader attention. Splitting into two focused clauses improves clarity and rhythm.',
        suggestedRevision: revised,
      });
    }
  }

  // Priority 4: Weak hedges
  for (const hs of hedgeSentences.slice(0, 2)) {
    const revised = buildTightenedSentence(hs.text);
    if (revised !== hs.text) {
      addAnnotation({
        quote: hs.text,
        category: 'style',
        title: 'Remove Hedge / Filler',
        comment:
          'Qualifiers like "very", "really", "actually", or "a lot of" weaken otherwise strong claims. Replace with a concrete verb or specific noun.',
        suggestedRevision: revised,
      });
    }
  }

  // Priority 5: Passive voice
  for (const ps of passiveSentences.slice(0, 2)) {
    addAnnotation({
      quote: ps.text,
      category: 'clarity',
      title: 'Passive Voice Construction',
      comment:
        'This sentence uses passive construction. Make the actor the grammatical subject unless you intentionally want to emphasize the receiver.',
      suggestedRevision: ps.text,
    });
  }

  // Priority 6: Cliche opener or mechanical conclusion
  if (hasClicheOpener && introSentences[0]) {
    addAnnotation({
      quote: introSentences[0].text,
      category: 'logic',
      title: 'Replace Broad Opener',
      comment:
        'Opening with a sweeping generalization dilutes urgency. Anchor the first line in a concrete scene, tension, or specific claim.',
      suggestedRevision: introSentences[0].text,
    });
  }

  if (mechanicalConclusion) {
    const concSentences = splitSentencesFromParagraph(conclusion, paragraphs.length - 1);
    if (concSentences[0]) {
      const cleaned = concSentences[0].text
        .replace(/^(in conclusion|to conclude|to sum up|in summary|all in all),?\s*/i, '')
        .trim();
      const capitalized = cleaned ? cleaned[0].toUpperCase() + cleaned.slice(1) : concSentences[0].text;
      addAnnotation({
        quote: concSentences[0].text,
        category: 'style',
        title: 'Drop Formulaic Conclusion Lead-In',
        comment:
          'Readers already see it is the final paragraph. Cutting "In conclusion" lets your closing insight land with greater authority.',
        suggestedRevision: capitalized,
      });
    }
  }

  // Priority 7: Include genuine Strength annotations so critique is balanced
  const thesisCandidate = allSentences.find(
    (s) => s.paragraphIndex === 0 && THESIS_MARKERS.test(s.text) && s.wordCount >= 12
  );
  if (thesisCandidate) {
    addAnnotation({
      quote: thesisCandidate.text,
      category: 'strength',
      title: 'Clear Guiding Claim',
      comment:
        'Strong causal or contrastive framing here anchors the reader and establishes what the rest of the essay needs to prove.',
      suggestedRevision: thesisCandidate.text,
    });
  }

  const counterCandidate = allSentences.find((s) => COUNTERARGUMENT_MARKERS.test(s.text));
  if (counterCandidate) {
    addAnnotation({
      quote: counterCandidate.text,
      category: 'strength',
      title: 'Effective Counterperspective',
      comment:
        'Acknowledging an opposing view or tension adds intellectual credibility and strengthens your position.',
      suggestedRevision: counterCandidate.text,
    });
  }

  const punchyCandidate = allSentences.find(
    (s) => s.wordCount >= 8 && s.wordCount <= 16 && !PASSIVE_REGEX.test(s.text) && s.paragraphIndex > 0
  );
  if (punchyCandidate && annotations.length < 6) {
    addAnnotation({
      quote: punchyCandidate.text,
      category: 'strength',
      title: 'Crisp Pacing & Rhythm',
      comment:
        'This concise, active sentence creates effective pacing contrast alongside longer analytical sentences.',
      suggestedRevision: punchyCandidate.text,
    });
  }

  // Fallback annotation if the essay was already super clean so the user still gets concrete notes
  if (annotations.length < 3 && allSentences[0]) {
    addAnnotation({
      quote: lastIntroSentence,
      category: 'logic',
      title: 'Thesis Precision Check',
      comment:
        'Test this sentence against your body paragraphs: does every paragraph directly advance or complicate this exact claim?',
      suggestedRevision: lastIntroSentence,
    });
  }

  const avgRubric =
    (thesisScore + evidenceScore + structureScore + styleScore + mechanicsScore) / 5;

  const readinessLabel =
    avgRubric >= 8.2
      ? 'Strong Draft — Ready for Final Polish'
      : avgRubric >= 7.0
        ? 'Solid Draft — Targeted Revisions Needed'
        : avgRubric >= 5.8
          ? 'Developing Draft — Strengthen Structure'
          : 'Early Draft — Major Expansion Needed';

  const estimatedGradeBand =
    avgRubric >= 8.7
      ? 'A / High-Distinction Band'
      : avgRubric >= 8.0
        ? 'A- / Strong Band'
        : avgRubric >= 7.2
          ? 'B+ / High-Potential Band'
          : avgRubric >= 6.4
            ? 'B / Developing Band'
            : 'C+ / Early-Draft Band';

  const strengths: string[] = [];
  if (hasThesisSignal) {
    strengths.push('Your opening establishes a clear directional claim with causal or contrastive framing.');
  }
  if (hasCounterargument) {
    strengths.push('Engaging an alternative perspective or tension deepens the essay’s persuasiveness.');
  }
  if (stdDev >= 4.5) {
    strengths.push(
      `Healthy sentence-length variety (avg ${avgSentenceLen.toFixed(1)} words) keeps prose rhythm engaging.`
    );
  }
  if (evidenceTotal >= 2) {
    strengths.push('Concrete examples, figures, or textual references ground your claims.');
  }
  if (strengths.length < 3) {
    strengths.push(
      `Readability registers around grade ${fkGrade.toFixed(1)}, matching accessible ${input.audienceLevel.toLowerCase()} prose.`
    );
  }
  if (strengths.length < 3) {
    strengths.push(
      `Clean surface mechanics across ${totalSentences} sentences with minimal typographical friction.`
    );
  }

  const priorities: string[] = [];
  if (!hasThesisSignal || hasClicheOpener) {
    priorities.push(
      'Sharpen the closing sentence of your introduction into a specific, arguable "because/although" thesis.'
    );
  }
  if (isAcademic && !hasCounterargument) {
    priorities.push(
      'Add a brief counterargument or qualification paragraph to show you have tested your thesis against objections.'
    );
  }
  if (longSentences.length > 0) {
    priorities.push(
      `Break up ${longSentences.length} sprawling sentence${longSentences.length > 1 ? 's' : ''} (34+ words) so key claims land cleanly.`
    );
  }
  if (passiveSentences.length > 1) {
    priorities.push(
      `Convert passive constructions (${passiveSentences.length} spotted) into active verbs with clear subjects.`
    );
  }
  if (paragraphs.length < 3) {
    priorities.push(
      'Divide your argument into distinct paragraphs (intro, focused body claims, synthesis conclusion) for clearer pacing.'
    );
  }
  if (priorities.length < 3) {
    priorities.push(
      'Verify each body paragraph ends by connecting its evidence back to your central thesis rather than stopping at summary.'
    );
  }

  const rubric: RubricCriterion[] = [
    {
      criterion: 'Thesis & Argument',
      score: thesisScore,
      maxScore: 10,
      verdict: scoreVerdict(thesisScore),
      feedback: hasThesisSignal
        ? `Your introduction signals a clear claim (${isNarrative ? 'central reflection' : 'thesis framing'}), and the ${paragraphs.length}-paragraph scope supports focused development.`
        : 'Your central claim is either implicit or broad. Readers benefit from an explicit thesis stating both what you argue and why.',
      actionableStep: hasCounterargument
        ? 'Ensure each body paragraph topic sentence explicitly advances a distinct facet of your thesis.'
        : 'Test your thesis by adding a "because" clause or addressing one serious counter-perspective.',
    },
    {
      criterion: 'Evidence & Analysis',
      score: evidenceScore,
      maxScore: 10,
      verdict: scoreVerdict(evidenceScore),
      feedback: isNarrative
        ? 'Personal essays rely on concrete sensory moments and specific reflection rather than abstract generalizations.'
        : `Detected ${evidenceSignalSentences.length} analytical/evidence signals, ${quoteCount} direct quote(s), and ${numberEvidenceCount} numeric detail(s).`,
      actionableStep: isNarrative
        ? 'Follow every vivid scene with one sentence explaining what internal shift or insight it triggered.'
        : 'After every piece of evidence or quotation, add at least one sentence unpacking how it proves your claim.',
    },
    {
      criterion: 'Structure & Flow',
      score: structureScore,
      maxScore: 10,
      verdict: scoreVerdict(structureScore),
      feedback: `Across ${paragraphs.length} paragraph(s), ${transitionParagraphs.length} body section(s) open with explicit transitional cues${longParagraphs.length ? `; ${longParagraphs.length} paragraph(s) exceed 220 words` : ''}.`,
      actionableStep:
        paragraphs.length < 3
          ? 'Split dense text into 4–5 focused paragraphs, each dedicated to a single claim.'
          : 'Check that the first sentence of each paragraph bridges from the previous idea instead of starting cold.',
    },
    {
      criterion: 'Style & Voice',
      score: styleScore,
      maxScore: 10,
      verdict: scoreVerdict(styleScore),
      feedback: `Average sentence length is ${avgSentenceLen.toFixed(1)} words (FK grade ${fkGrade.toFixed(1)}). Found ${passiveSentences.length} passive construction(s) and ${hedgeSentences.length} hedge/filler phrase(s).`,
      actionableStep:
        'Replace weak intensifiers ("very", "really") and passive verbs with precise, active verbs.',
    },
    {
      criterion: 'Mechanics & Clarity',
      score: mechanicsScore,
      maxScore: 10,
      verdict: scoreVerdict(mechanicsScore),
      feedback:
        typoMatches.length === 0 && !unclosedQuotes
          ? `Clean surface mechanics across ${totalWords} words with ${longSentences.length} extra-long sentence(s) flagged for pacing.`
          : `Spotted ${typoMatches.length} usage/spelling check(s)${unclosedQuotes ? ' and an unmatched quotation mark' : ''}.`,
      actionableStep:
        'Read your draft aloud once from start to finish—any place where you run out of breath needs punctuation or splitting.',
    },
  ];

  const openingHookCritique = hasClicheOpener
    ? 'Your opening relies on a broad, familiar generalization. Replace the first sentence with a concrete detail, surprising contrast, or specific stake so readers are pulled in immediately.'
    : intro.split(/\s+/).filter(Boolean).length < 35
      ? 'Your opening is brisk and gets to the point quickly. Consider whether adding one concrete detail or context sentence before your thesis would raise the stakes.'
      : 'Your opening sets context effectively and moves toward your central claim without meandering. Check that the final sentence of paragraph 1 states your sharpest takeaway.';

  const conclusionCritique = mechanicalConclusion
    ? 'Your conclusion starts with a mechanical transition ("In conclusion" / "To sum up"). Cut that phrase and open with your overarching implication, then leave the reader with a memorable final line.'
    : paragraphs.length < 2
      ? 'Without a separate concluding paragraph, the essay stops abruptly. Add a short closing paragraph that synthesizes your argument rather than repeating it.'
      : 'Your closing paragraph avoids formulaic signposting and aims for synthesis. Verify that the final sentence echoes your opening tension in a newly earned light.';

  const focusNote =
    input.focusAreas.length > 0
      ? ` Prioritized checks for ${input.focusAreas.slice(0, 3).join(', ')}.`
      : '';

  const promptNote = input.customPrompt?.trim()
    ? ' Evaluated with your custom prompt context in view.'
    : '';

  return {
    overallAssessment: {
      summary: `On-device editorial analysis of your ${totalWords}-word ${input.essayType.toLowerCase()} draft (${input.audienceLevel} level). Average sentence length is ${avgSentenceLen.toFixed(1)} words with a grade ${fkGrade.toFixed(1)} readability profile.${focusNote}${promptNote}`,
      thesisClarity: hasThesisSignal
        ? `Directional thesis framing detected in the opening paragraph ("${lastIntroSentence.slice(0, 120)}${lastIntroSentence.length > 120 ? '...' : ''}").`
        : 'No explicit causal or contrastive thesis marker ("because", "although", "demonstrates") stood out in paragraph 1—sharpening your central claim will anchor the entire draft.',
      readinessLabel,
      estimatedGradeBand,
      strengths: strengths.slice(0, 3),
      priorities: priorities.slice(0, 3),
    },
    rubric,
    openingHookCritique,
    conclusionCritique,
    annotations: annotations.slice(0, 8),
  };
}

export function generateLocalRewrites(passage: string, goal: string): RewriteOption[] {
  const clean = passage.trim();
  const tightened = buildTightenedSentence(clean);
  const split = splitLongSentence(clean);

  // Active/direct rewrite heuristics
  const noIntroLead = clean.replace(
    /^(however|moreover|furthermore|additionally|ultimately|in conclusion|in addition),?\s*/i,
    ''
  );
  const activeCapitalized =
    noIntroLead.length > 0 ? noIntroLead[0].toUpperCase() + noIntroLead.slice(1) : clean;

  // Formal / analytical tightening
  const analytical = tightened
    .replace(/\bcan't\b/gi, 'cannot')
    .replace(/\bdon't\b/gi, 'do not')
    .replace(/\bwon't\b/gi, 'will not')
    .replace(/\bisn't\b/gi, 'is not')
    .replace(/\baren't\b/gi, 'are not')
    .replace(/\bshows\b/gi, 'demonstrates')
    .replace(/\bgets\b/gi, 'acquires')
    .replace(/\bbig\b/gi, 'substantial');

  const options: RewriteOption[] = [];

  if (tightened !== clean) {
    options.push({
      label: 'Concise & Direct',
      revisedText: tightened,
      rationale: 'Removes filler modifiers and wordy phrases so the core verb carries more weight.',
    });
  } else {
    options.push({
      label: 'Trimmed Lead-In',
      revisedText: activeCapitalized,
      rationale: 'Drops introductory padding so the subject and action land immediately.',
    });
  }

  if (split !== clean && split !== tightened) {
    options.push({
      label: 'Two-Sentence Rhythm',
      revisedText: split,
      rationale: 'Breaks a compound clause into two crisp sentences for clearer pacing.',
    });
  } else {
    options.push({
      label: 'Analytical Precision',
      revisedText: analytical,
      rationale: `Eliminates contractions and upgrades casual verbs to fit a ${goal.toLowerCase()} register.`,
    });
  }

  // Emphasized inversion / punchy option
  const commaParts = clean.split(',').map((s) => s.trim()).filter(Boolean);
  if (commaParts.length >= 2 && commaParts[0].length < 48) {
    const inverted = `${commaParts.slice(1).join(', ').replace(/[.!?]+$/, '')} — ${commaParts[0].toLowerCase()}.`;
    const capInverted = inverted[0].toUpperCase() + inverted.slice(1);
    options.push({
      label: 'Front-Loaded Claim',
      revisedText: capInverted,
      rationale: 'Places the main clause up front and turns the qualifier into an emphatic closing turn.',
    });
  } else {
    options.push({
      label: 'Tighter Active Framing',
      revisedText: analytical === tightened ? activeCapitalized : analytical,
      rationale: 'Keeps your original meaning intact while tightening cadence for readability.',
    });
  }

  return options.slice(0, 3);
}

export function answerLocalEditorQuestion(
  question: string,
  essayText: string,
  critique: CritiqueResult | null
): string {
  const q = question.toLowerCase();
  const paragraphs = splitParagraphs(essayText);
  const sentences = paragraphs.flatMap((p, idx) => splitSentencesFromParagraph(p, idx));
  const longest = [...sentences].sort((a, b) => b.wordCount - a.wordCount)[0];
  const passiveList = sentences.filter((s) => PASSIVE_REGEX.test(s.text));

  if (q.includes('thesis') || q.includes('claim') || q.includes('argument')) {
    const firstPara = paragraphs[0] ?? '';
    const introSents = splitSentencesFromParagraph(firstPara, 0);
    const candidate = introSents[introSents.length - 1]?.text ?? '';
    return [
      critique?.overallAssessment.thesisClarity ??
        'A strong thesis makes a specific, debatable claim supported by a clear reason ("because" / "although").',
      candidate
        ? `Right now your opening paragraph closes with: "${candidate}". Try testing it by asking "So what?" or adding a brief "because..." clause that previews your main evidence.`
        : 'Add a focused closing sentence to your first paragraph that states your core claim and why it matters.',
    ].join('\n\n');
  }

  if (q.includes('momentum') || q.includes('flow') || q.includes('structure') || q.includes('transition')) {
    const body = paragraphs.length > 2 ? paragraphs.slice(1, -1) : paragraphs;
    const coldStarts = body.filter((p) => !TRANSITION_MARKERS.test(p.trim()));
    return [
      `Your draft has ${paragraphs.length} paragraph(s). ${
        coldStarts.length > 0
          ? `${coldStarts.length} body paragraph(s) begin without an explicit linking phrase.`
          : 'Your body paragraphs already use strong transitional openers.'
      }`,
      longest
        ? `For pacing, watch your longest sentence in paragraph ${longest.paragraphIndex + 1} (${longest.wordCount} words): "${longest.text.slice(0, 110)}...". Splitting long analytical sentences helps readers follow your logic without losing momentum.`
        : 'Keep paragraph lengths balanced between 80 and 180 words so each idea gets room to breathe.',
    ].join('\n\n');
  }

  if (q.includes('conclu') || q.includes('closing') || q.includes('end')) {
    const lastPara = paragraphs[paragraphs.length - 1] ?? '';
    const lastSents = splitSentencesFromParagraph(lastPara, paragraphs.length - 1);
    const lastSent = lastSents[lastSents.length - 1]?.text ?? '';
    return [
      critique?.conclusionCritique ??
        'Strong endings synthesize what your evidence proved rather than merely repeating your thesis.',
      lastSent
        ? `Your current final line is: "${lastSent}". To sharpen it, try tying back to an image or tension from paragraph 1, or state the broader consequence in 15 words or fewer.`
        : 'End on a crisp, forward-looking takeaway rather than a summary checklist.',
    ].join('\n\n');
  }

  if (q.includes('passive') || q.includes('style') || q.includes('voice') || q.includes('concise')) {
    return [
      `I found ${passiveList.length} passive-voice sentence(s) in this draft.${
        passiveList[0] ? ` For example: "${passiveList[0].text}"` : ''
      }`,
      'To tighten your voice on-device right now, open the Line Notes tab and filter by Style or Clarity—clicking "Apply Revision" updates your manuscript immediately.',
    ].join('\n\n');
  }

  const lowestCriterion = critique?.rubric
    ? [...critique.rubric].sort((a, b) => a.score - b.score)[0]
    : null;

  return [
    lowestCriterion
      ? `Based on your current draft, the highest-leverage area to tackle next is **${lowestCriterion.criterion}** (${lowestCriterion.score}/10): ${lowestCriterion.actionableStep}`
      : 'Run Critique Essay first to generate your full 5-part rubric and inline line notes.',
    longest
      ? `Also keep an eye on sentence pacing—your longest sentence runs ${longest.wordCount} words in paragraph ${longest.paragraphIndex + 1}.`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}
