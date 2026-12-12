import React, { useState } from 'react';
import {
  INITIAL_PATCHES,
  applyLocalAIToneRequest,
  clonePatch,
  createDefaultBlocks,
  exportToTslJson,
  type AIChangeDiff,
  type AIHistoryItem,
  type AIRequestMode,
  type BlockId,
  type GT1Patch,
  type LivesetCollection,
} from './utils/gt1Engine';
import { GT1InteractiveEditor } from './components/GT1InteractiveEditor';

type FeatureTabId =
  | 'buttons'
  | 'stomping'
  | 'expression'
  | 'amps'
  | 'inspiration'
  | 'assign'
  | 'librarian'
  | 'level_volume';

export default function App() {
  const [patches, setPatches] = useState<GT1Patch[]>(() =>
    INITIAL_PATCHES.map((p) => clonePatch(p))
  );
  const [savedSnapshots, setSavedSnapshots] = useState<Record<string, GT1Patch>>(() => {
    const map: Record<string, GT1Patch> = {};
    for (const p of INITIAL_PATCHES) {
      map[p.id] = clonePatch(p);
    }
    return map;
  });

  const [activePatchId, setActivePatchId] = useState<string>(INITIAL_PATCHES[0].id);
  const [selectedBlockId, setSelectedBlockId] = useState<BlockId>('PREAMP');
  const [isFullscreenEditor, setIsFullscreenEditor] = useState<boolean>(false);
  const [credits, setCredits] = useState<number>(30);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(
    'Connected to BOSS GT-1 Engine · .TSL Ready'
  );

  const [lastAiCard, setLastAiCard] = useState<{
    prompt: string;
    mode: string;
    changes: AIChangeDiff[];
    summary: string;
  } | null>({
    prompt: 'less treble and a quieter delay',
    mode: 'TWEAK',
    changes: [
      { label: 'TREBLE', before: '60', after: '48' },
      { label: 'DELAY', before: '30', after: '18' },
    ],
    summary:
      'Lowered COSM Preamp Treble from 60 to 48 and reduced Digital Delay Effect Level from 30 to 18.',
  });

  const [aiHistory, setAiHistory] = useState<AIHistoryItem[]>([
    {
      id: 'hist-init-1',
      timestamp: 'Just now',
      patchId: 'U01',
      patchName: 'X-CRUNCH STUDIO',
      mode: 'tweak',
      prompt: 'less treble and a quieter delay',
      summary:
        'Adjusted PREAMP TREBLE (60→48) and DELAY EFFECT LEVEL (30→18) for a smoother rhythm blend.',
      changes: [
        { label: 'TREBLE', before: '60', after: '48' },
        { label: 'DELAY', before: '30', after: '18' },
      ],
    },
    {
      id: 'hist-init-2',
      timestamp: 'Today',
      patchId: 'U02',
      patchName: 'DIRE STRAITS WAH',
      mode: 'new',
      prompt: 'tone to play Money for Nothing by Dire Straits',
      summary:
        'Built parked Cry Wah at 40% position into BRIT STACK (Marshall 1959 Super Lead) with low Bass (24) and pushed Middle (78).',
      changes: [
        { label: 'PDL FX', before: 'OFF', after: 'CRY WAH @ 40%' },
        { label: 'PREAMP', before: 'X-CRUNCH', after: 'BRIT STACK' },
      ],
    },
  ]);

  const [livesets, setLivesets] = useState<LivesetCollection[]>([
    {
      id: 'ls-icons',
      name: 'GT-1 Classic Guitar Icons (.tsl)',
      description:
        'Curated BOSS GT-1 liveset with Dire Straits Parked Wah, SRV Tweed, Gilmour Pulse, and 90s Rectifier.',
      updatedAt: 'Nov 2026',
      patches: INITIAL_PATCHES.map((p) => clonePatch(p)),
    },
    {
      id: 'ls-studio',
      name: 'Direct USB Recording Rig (.tsl)',
      description:
        'Optimized for LINE/PHONES Output Select with 4x12 DYN57 speaker simulation and High-Cut EQ.',
      updatedAt: 'Nov 2026',
      patches: INITIAL_PATCHES.slice(0, 4).map((p) => clonePatch(p)),
    },
  ]);

  const [activeFeatureTab, setActiveFeatureTab] = useState<FeatureTabId>('buttons');
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  const activePatch = patches.find((p) => p.id === activePatchId) || patches[0];

  const handleUpdatePatch = (updated: GT1Patch) => {
    setPatches((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setStatusBanner(`Edited ${updated.number} ${updated.name} (unsaved changes — click WRITE)`);
  };

  const handleRevertPatch = () => {
    const saved = savedSnapshots[activePatch.id];
    if (!saved) return;
    setPatches((prev) =>
      prev.map((p) => (p.id === activePatch.id ? clonePatch(saved) : p))
    );
    setStatusBanner(`Reverted ${activePatch.number} ${activePatch.name} to last written state.`);
  };

  const handleWritePatch = () => {
    setSavedSnapshots((prev) => ({
      ...prev,
      [activePatch.id]: clonePatch(activePatch),
    }));
    setStatusBanner(
      `Wrote ${activePatch.number} ${activePatch.name} to BOSS GT-1 memory (automatic backup saved).`
    );
  };

  const handleClearPatch = () => {
    const cleared = clonePatch(activePatch);
    cleared.name = 'INIT PATCH GT-1';
    cleared.blocks = createDefaultBlocks();
    for (const key of Object.keys(cleared.blocks) as BlockId[]) {
      if (key !== 'PREAMP') {
        cleared.blocks[key].enabled = false;
      }
    }
    handleUpdatePatch(cleared);
    setStatusBanner(`Initialized ${cleared.number} from scratch.`);
  };

  const handleRunAIPrompt = async (prompt: string, mode: AIRequestMode) => {
    setIsAiLoading(true);
    setStatusBanner(`Generating your BOSS GT-1 tone with AI: “${prompt}”…`);
    try {
      const response = await fetch('/api/ai/tone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patch: activePatch,
          prompt,
          mode,
        }),
      });

      if (!response.ok) {
        throw new Error('Fallback to local GT-1 AI engine');
      }

      const data = await response.json();
      const updatedPatch: GT1Patch = data.updatedPatch;
      const resolvedMode: AIRequestMode = data.resolvedMode || mode;
      const changes: AIChangeDiff[] = data.changes || [];
      const summary: string = data.summary || '';

      setPatches((prev) =>
        prev.map((p) => (p.id === activePatch.id ? updatedPatch : p))
      );
      setCredits((c) => Math.max(0, c - 1));
      setLastAiCard({
        prompt,
        mode: resolvedMode.toUpperCase(),
        changes,
        summary,
      });
      setAiHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          timestamp: 'Just now',
          patchId: updatedPatch.id,
          patchName: updatedPatch.name,
          mode: resolvedMode,
          prompt,
          summary,
          changes,
          playingAdvice: data.playingAdvice,
        },
        ...prev,
      ]);
      setStatusBanner(`AI applied (${resolvedMode.toUpperCase()}): ${summary}`);
    } catch {
      const fallback = applyLocalAIToneRequest(activePatch, prompt, mode);
      setPatches((prev) =>
        prev.map((p) => (p.id === activePatch.id ? fallback.updatedPatch : p))
      );
      setCredits((c) => Math.max(0, c - 1));
      setLastAiCard({
        prompt,
        mode: fallback.resolvedMode.toUpperCase(),
        changes: fallback.changes,
        summary: fallback.summary,
      });
      setAiHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          timestamp: 'Just now',
          patchId: fallback.updatedPatch.id,
          patchName: fallback.updatedPatch.name,
          mode: fallback.resolvedMode,
          prompt,
          summary: fallback.summary,
          changes: fallback.changes,
          playingAdvice: fallback.playingAdvice,
        },
        ...prev,
      ]);
      setStatusBanner(`AI applied (${fallback.resolvedMode.toUpperCase()}): ${fallback.summary}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleImportTsl = (name: string, imported: GT1Patch[], openFirst: boolean) => {
    const newLiveset: LivesetCollection = {
      id: `ls-${Date.now()}`,
      name,
      description: `Imported BOSS GT-1 .tsl file (${imported.length} patches)`,
      updatedAt: 'Just now',
      patches: imported,
    };
    setLivesets((prev) => [newLiveset, ...prev]);
    if (openFirst && imported.length > 0) {
      setPatches((prev) => [imported[0], ...prev]);
      setActivePatchId(imported[0].id);
    }
    setStatusBanner(`Imported .TSL file "${name}" (${imported.length} GT-1 patches).`);
  };

  const handleCreateLiveset = (name: string) => {
    const newLs: LivesetCollection = {
      id: `ls-${Date.now()}`,
      name,
      description: `Saved snapshot of ${patches.length} BOSS GT-1 patches`,
      updatedAt: 'Just now',
      patches: patches.map((p) => clonePatch(p)),
    };
    setLivesets((prev) => [newLs, ...prev]);
    setStatusBanner(`Saved new GT-1 Liveset "${name}".`);
  };

  const handleSendLivesetToUnit = (livesetId: string) => {
    const found = livesets.find((l) => l.id === livesetId);
    if (!found || found.patches.length === 0) return;
    const cloned = found.patches.map((p) => clonePatch(p));
    setPatches(cloned);
    setActivePatchId(cloned[0].id);
    setStatusBanner(`Loaded Liveset "${found.name}" into BOSS GT-1 memory.`);
  };

  const handleDownloadAllTsl = () => {
    const json = exportToTslJson('Editor-GT1-AI-Liveset', patches);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'boss-gt1-ai-liveset.tsl';
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner('Exported BOSS Tone Studio compatible .tsl file.');
  };

  const featureShowcases: Record<
    FeatureTabId,
    {
      kicker: string;
      title: string;
      description: string;
      bullets: string[];
      ctaLabel: string;
      onTrigger: () => void;
    }
  > = {
    buttons: {
      kicker: 'Everyday workflow',
      title: 'Every button where your hand reaches for it',
      description:
        'At the top, the BOSS GT-1 LCD patch readout and everyday actions in the exact order you use them: LEVEL VOLUME, AI, HOW TO USE, CTL/EXP, CLEAR, REVERT, and WRITE.',
      bullets: [
        'AI and HOW TO USE right in the top bar with your remaining credits visible',
        'REVERT undoes everything you changed and returns to the last written state',
        'WRITE saves to memory with an automatic safety snapshot first',
      ],
      ctaLabel: 'Try REVERT on Active Patch',
      onTrigger: handleRevertPatch,
    },
    stomping: {
      kicker: 'Vector pedals',
      title: 'Click, stomp: the pedal reacts like the real one',
      description:
        'Turning a BOSS GT-1 effect block on and off on screen feels like stepping on a physical pedalboard. The hinged BOSS rubber pad sinks down and the red CHECK LED lights up.',
      bullets: [
        'All 10 BOSS GT-1 blocks drawn as crisp vector stompboxes and amps',
        'Toggle effects directly in the chain or from the large inspector panel below',
      ],
      ctaLabel: 'Stomp OD/DS Block On/Off in Editor',
      onTrigger: () => {
        const next = clonePatch(activePatch);
        next.blocks.OD_DS.enabled = !next.blocks.OD_DS.enabled;
        handleUpdatePatch(next);
        setSelectedBlockId('OD_DS');
      },
    },
    expression: {
      kicker: 'PDL FX · Wah & Foot Volume',
      title: 'The expression pedal moves up and down on screen',
      description:
        'On the GT-1 CRY WAH, VO WAH, FAT WAH, PEDAL BEND, and Foot Volume (FV), the vertical LED meter fills and empties with the pedal position. Drag the meter with your mouse to park the filter at the sweet spot.',
      bullets: [
        'Ideal for parking CRY WAH at 40% for the Dire Straits "Money for Nothing" tone',
        'PEDAL MIN and PEDAL MAX clearly explained as heel and toe limits',
      ],
      ctaLabel: 'Select PDL FX Wah in Editor',
      onTrigger: () => {
        setSelectedBlockId('PDL');
        document.getElementById('gt1-studio-anchor')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    amps: {
      kicker: 'COSM Preamp Panels',
      title: 'Every GT-1 amp with its own panel and knobs',
      description:
        'Pick the COSM Preamp TYPE and the faceplate transforms: gold British Plexi stack, cream American Tweed, British Orange crunch, silver JC-120, or diamond-plate Modern Rectifier.',
      bullets: [
        'Turn rotary knobs with your mouse or click the readout to type an exact number',
        'Includes T-COMP (tube compression sag), BRIGHT switch, and SOLO LEVEL boost',
      ],
      ctaLabel: 'Inspect COSM Preamp Panel',
      onTrigger: () => {
        setSelectedBlockId('PREAMP');
        document.getElementById('gt1-studio-anchor')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    inspiration: {
      kicker: 'Real-world gear history',
      title: 'Every pedal and amp tells you where it came from',
      description:
        'In the TYPE selector, each BOSS GT-1 model shows the classic hardware that inspired it—like the Ibanez TS-808, Marshall 1959 Super Lead, or Roland JC-120—plus the legendary guitarists who played it.',
      bullets: [
        'Real-world amp and stompbox inspiration displayed right beside the GT-1 model name',
        'Hover any knob for plain-English explanations from the BOSS GT-1 Parameter Guide',
      ],
      ctaLabel: 'Load SRV Texas Pride (TS-808 + Tweed)',
      onTrigger: () => {
        setActivePatchId('U03');
        setSelectedBlockId('OD_DS');
        document.getElementById('gt1-studio-anchor')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    assign: {
      kicker: 'CTL1 & EXP1 made simple',
      title: 'ASSIGN anyone can understand, with a live count badge',
      description:
        'The most confusing menu on the BOSS GT-1 becomes a clear visual table: see whether CTL1, EXP1, or EXP1 SW controls the parameter, its Min/Max range, LED color, and automatic conflict warnings.',
      bullets: [
        'Live badge on the CTL/EXP button shows how many Assigns are active in the open patch',
        'Right-click any rotary knob to assign it to CTL1 or EXP1 in two clicks',
      ],
      ctaLabel: 'Jump to Editor CTL/EXP Bar',
      onTrigger: () => {
        document.getElementById('gt1-studio-anchor')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    librarian: {
      kicker: '100% .TSL Compatible',
      title: 'LIBRARIAN: your BOSS GT-1 setlist & .tsl files organized',
      description:
        'Three columns side by side: your Livesets, the patches inside the open Liveset, and the 99 User slots (U01–U99) of the BOSS GT-1. Opens and saves genuine .tsl files compatible with BOSS Tone Studio for GT-1.',
      bullets: [
        'Drag and drop any .tsl file straight into the editor window to import',
        'Export single patches or full gig livesets as standard BOSS GT-1 .tsl JSON files',
      ],
      ctaLabel: 'Download Current Liveset (.TSL)',
      onTrigger: handleDownloadAllTsl,
    },
    level_volume: {
      kicker: 'Gig-ready consistency',
      title: 'LEVEL VOLUME: no patch blows up at the gig',
      description:
        'Pick a reference patch (such as your main rhythm crunch) and match the PATCH LEVEL of your clean, lead, and ambient GT-1 patches so your volume stays even across the entire setlist.',
      bullets: [
        'Calculates perceived LUFS difference and adjusts GT-1 PATCH LEVEL (0–200) automatically',
        'Saves hours of balancing patches by ear before rehearsal',
      ],
      ctaLabel: 'Jump to Editor Toolbar',
      onTrigger: () => {
        document.getElementById('gt1-studio-anchor')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
  };

  const faqItems = [
    {
      q: 'Is Editor GT1-AI built specifically for the BOSS GT-1 and its .tsl files?',
      a: 'Yes. Every signal chain block (PDL, FX1, OD/DS, PREAMP, NS, FV, EQ, FX2, DELAY, REVERB), COSM amp model, parameter range, CTL1/EXP1 assignment, and .tsl Liveset file structure is engineered specifically for the BOSS GT-1.',
    },
    {
      q: 'Does it open and export BOSS TONE STUDIO for GT-1 (.tsl) files?',
      a: 'Yes! You can drag and drop any BOSS GT-1 .tsl file directly onto the editor window or import/export .tsl files inside the 3-column LIBRARIAN. All patch parameters, CTL1/EXP1 assigns, and patch names remain compatible with BOSS Tone Studio.',
    },
    {
      q: 'How does the AI build or tweak tones on my BOSS GT-1?',
      a: 'Type what you want in plain English—like a song ("Money for Nothing by Dire Straits"), an artist ("David Gilmour Comfortably Numb solo"), or an adjustment ("less treble and a quieter delay"). The AI selects the exact GT-1 COSM preamp, overdrive, modulation, delay, and EQ parameters, verifies every range, and updates the open patch immediately.',
    },
    {
      q: 'Can the AI ruin my saved patches?',
      a: 'Never. Every AI tone or tweak loads into the temporary editor buffer first so you can inspect the before-and-after changes (like TREBLE 60→48) and play through it. Nothing overwrites your saved memory until you click WRITE, and clicking REVERT undoes the change in one click.',
    },
    {
      q: 'Can I use Editor GT1-AI without the physical pedalboard connected?',
      a: 'Yes. The entire visual chain editor, AI Tone Engineer, HOW TO USE bandmate guides, rotary amp panels, and .tsl Librarian work offline or without the pedal connected—perfect for building patches at home and exporting the .tsl file for your next rehearsal.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#07090e] text-[#f1f5f9] flex flex-col">
      {/* =====================================================================
          TOP NAVIGATION BAR (Strict 3-Zone Contract matching gt1000ai.com/en/)
          ===================================================================== */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-[#07090e]/90 backdrop-blur-md border-b border-slate-800/80">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#"
          className="text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          Editor GT1-AI
        </a>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300"
        >
          <a
            href="#gt1-studio-anchor"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Live Editor
          </a>
          <a
            href="#ia"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            AI Assistant
          </a>
          <a
            href="#tips"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            GT-1 Sound Tips
          </a>
          <a
            href="#recursos"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Features
          </a>
          <a
            href="#faq"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadAllTsl}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400 hover:from-cyan-300 hover:to-indigo-300 text-xs font-bold text-slate-950 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export .TSL Liveset
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* =====================================================================
            HERO SECTION + EMBEDDED LIVE BOSS GT-1 EDITOR (Matches ref-gt1000ai.png)
            ===================================================================== */}
        <section className="relative pt-14 pb-16 px-4 sm:px-6 overflow-hidden">
          {/* Atmospheric Radial Glow matching gt1000ai.com */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[920px] h-[440px] rounded-full opacity-35 blur-[130px]"
            style={{
              background:
                'radial-gradient(circle, rgba(34,211,238,0.45) 0%, rgba(99,102,241,0.35) 55%, transparent 100%)',
            }}
          />

          <div className="relative max-w-4xl mx-auto text-center space-y-6">
            <h1
              className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] text-white"
              style={{ textWrap: 'balance' }}
            >
              The new AI editor for the{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
                BOSS GT-1
              </span>
              .
            </h1>

            <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
              Your whole GT-1 signal chain on screen, with real vector pedals and COSM amps.
              Describe any guitar tone in plain English, optimize settings for your rig, organize
              your patches, and import or export genuine BOSS Tone Studio{' '}
              <code className="text-cyan-300 font-mono">.tsl</code> files.
            </p>

            {/* Hero Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  document
                    .getElementById('gt1-studio-anchor')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-3.5 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 hover:brightness-110 text-slate-950 font-extrabold text-sm shadow-[0_0_30px_rgba(56,189,248,0.35)] transition-all cursor-pointer whitespace-nowrap"
              >
                ↓ Try Live GT-1 AI Editor · v1.0
              </button>

              <button
                type="button"
                onClick={handleDownloadAllTsl}
                className="px-6 py-3.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Download .TSL Preset Pack
              </button>
            </div>

            {/* Clean Unboxed Compatibility Metadata */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400 pt-1">
              <span>Exclusively for BOSS GT-1 Hardware</span>
              <span aria-hidden="true">·</span>
              <span>100% Compatible with BOSS Tone Studio (.tsl)</span>
              <span aria-hidden="true">·</span>
              <span>10 Movable Signal Chain Blocks & 99 User Slots</span>
            </div>
          </div>

          {/* LIVE INTERACTIVE EDITOR GT1-AI STUDIO WINDOW */}
          <div id="gt1-studio-anchor" className="mt-10 scroll-mt-20">
            <GT1InteractiveEditor
              patches={patches}
              activePatchId={activePatchId}
              selectedBlockId={selectedBlockId}
              credits={credits}
              aiHistory={aiHistory}
              lastAiCard={lastAiCard}
              livesets={livesets}
              isFullscreen={isFullscreenEditor}
              onToggleFullscreen={() => setIsFullscreenEditor((p) => !p)}
              onSelectPatch={(id) => setActivePatchId(id)}
              onSelectBlock={(b) => setSelectedBlockId(b)}
              onUpdatePatch={handleUpdatePatch}
              onUpdateAllPatches={(list) => {
                setPatches(list);
                setStatusBanner('Normalized PATCH LEVEL across selected GT-1 patches.');
              }}
              onRevertPatch={handleRevertPatch}
              onWritePatch={handleWritePatch}
              onClearPatch={handleClearPatch}
              onRunAIPrompt={handleRunAIPrompt}
              onImportTsl={handleImportTsl}
              onCreateLiveset={handleCreateLiveset}
              onSendLivesetToUnit={handleSendLivesetToUnit}
              isAiLoading={isAiLoading}
              statusBanner={statusBanner}
            />
          </div>
        </section>

        {/* =====================================================================
            AI SHOWCASE SECTION ("Describe the sound. The AI builds the patch on your BOSS GT-1.")
            ===================================================================== */}
        <section
          id="ia"
          className="py-20 px-4 sm:px-6 border-t border-slate-900/90 bg-gradient-to-b from-[#07090e] via-[#0a0f1a] to-[#07090e]"
        >
          <div className="max-w-5xl mx-auto space-y-16">
            {/* Section Headline */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
                AI-Powered BOSS GT-1 Tone Assistant
              </div>
              <h2
                className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Describe the sound.{' '}
                <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
                  The AI builds the patch
                </span>{' '}
                on your BOSS GT-1.
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                A complete visual editor with an AI trained on the BOSS GT-1 Parameter Guide that
                creates, tweaks, diagnoses, and explains your patch in plain English—and exports
                directly to <code className="font-mono text-cyan-300">.tsl</code>.
              </p>
            </div>

            {/* 4-Step Workflow + Interactive AI Live Console */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 space-y-4 flex flex-col justify-between">
                {[
                  {
                    num: '01.',
                    title: 'You describe it in English',
                    desc: 'A style, a song, an artist, or a specific adjustment like “less treble and a quieter delay” or “tighter palm-muted low end”.',
                  },
                  {
                    num: '02.',
                    title: 'The AI builds and checks every GT-1 block',
                    desc: 'It selects the exact COSM Preamp, OD/DS boost, EQ High-Cut, Delay time, and CTL1/EXP1 assignments—verifying that every parameter is within valid GT-1 hardware bounds.',
                  },
                  {
                    num: '03.',
                    title: 'The patch arrives ready in the chain',
                    desc: 'It updates the visual pedalboard immediately with before-and-after badges and musician playing advice.',
                  },
                  {
                    num: '04.',
                    title: 'You decide whether to WRITE or export .TSL',
                    desc: 'Nothing overwrites your saved slot without your WRITE. Want to go back? Click REVERT to undo the last tweak.',
                  },
                ].map((step) => (
                  <div
                    key={step.num}
                    className="p-5 rounded-2xl bg-[#0d121d] border border-slate-800/90 space-y-1.5"
                  >
                    <h3 className="text-base font-bold text-white">
                      <span className="font-mono text-cyan-400 mr-2">{step.num}</span>
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>

              {/* Right Column: "A real request: the Dire Straits parked wah" Interactive Card */}
              <div className="lg:col-span-6 rounded-2xl bg-[#0d121d] border border-slate-800 p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono uppercase tracking-wider text-cyan-400">
                      Real GT-1 Request Example
                    </span>
                    <span className="font-mono">Patch U02 · DIRE STRAITS WAH</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-white">
                    A real request: the Dire Straits parked wah
                  </h3>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300">
                    “tone to play Money for Nothing by Dire Straits”
                  </div>
                </div>

                {/* Visual Diagram of Parked Cry Wah at 40% */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-slate-950/90 p-4 rounded-xl border border-slate-800/80">
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase text-amber-300">
                      PDL FX · CRY WAH ON
                    </div>
                    <div className="text-2xl font-black font-mono text-cyan-400 tabular-nums">
                      PEDAL POS: 40%
                    </div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      PEDAL MIN: 40% · PEDAL MAX: 40% (Locked mid-sweep filter)
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">PREAMP:</span>
                      <span className="text-white font-bold">BRIT STACK (1959)</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">GAIN / BASS / MID:</span>
                      <span className="text-amber-300 font-bold">64 / 24 / 78</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">OD/DS PEDAL:</span>
                      <span className="text-slate-400">OFF (Pure Amp Crunch)</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80">
                    <div className="font-bold text-white mb-1">Wah parked at 40%</div>
                    <p className="text-slate-400 leading-relaxed">
                      The song’s secret: the filter stays parked mid-travel without you touching the
                      GT-1 expression pedal.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80">
                    <div className="font-bold text-white mb-1">Crunch from the amp</div>
                    <p className="text-slate-400 leading-relaxed">
                      Medium gain, tight BASS (24), and pushed MIDDLE (78) on the Marshall 1959
                      model.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleRunAIPrompt('tone to play Money for Nothing by Dire Straits', 'new');
                    setSelectedBlockId('PDL');
                    document
                      .getElementById('gt1-studio-anchor')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-400 hover:brightness-110 text-slate-950 font-extrabold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Load This Dire Straits 40% Wah Patch into Editor ↑
                </button>
              </div>
            </div>

            {/* 5 Modes Row: What you can ask for */}
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h3 className="text-2xl font-extrabold text-white">What you can ask for</h3>
                  <p className="text-sm text-slate-400">
                    Five dedicated AI modes that operate directly on the open BOSS GT-1 patch.
                  </p>
                </div>
                <div className="text-xs text-slate-400">
                  Remembers preferences · History per patch · 1-click REVERT · Exports to .TSL
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {[
                  {
                    mode: 'Automatic',
                    prompt: '80s British arena rock crunch with slap delay',
                    reqMode: 'auto' as AIRequestMode,
                    desc: 'Just type. The AI works out whether to create a new GT-1 tone or tweak the open patch.',
                  },
                  {
                    mode: 'New tone',
                    prompt: 'David Gilmour Comfortably Numb solo with Muff Fuzz',
                    reqMode: 'new' as AIRequestMode,
                    desc: 'Describe a song, album, or artist. A complete GT-1 patch is built and checked.',
                  },
                  {
                    mode: 'Tweak',
                    prompt: 'less treble and a quieter delay',
                    reqMode: 'tweak' as AIRequestMode,
                    desc: 'Changes only what you asked for and shows the exact before-and-after values.',
                  },
                  {
                    mode: 'Analysis',
                    prompt: 'Why does it hiss when I stop playing?',
                    reqMode: 'analysis' as AIRequestMode,
                    desc: 'Diagnoses noise, muddiness, or gain staging without changing your settings.',
                  },
                  {
                    mode: 'HOW TO USE',
                    prompt: 'Explain how to use this patch live on the BOSS GT-1',
                    reqMode: 'how_to_use' as AIRequestMode,
                    desc: 'Explains what to step on in the chorus, how EXP1 works, and how to sit in the mix.',
                  },
                ].map((card) => (
                  <div
                    key={card.mode}
                    className="p-4 rounded-2xl bg-[#0d121d] border border-slate-800 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                        {card.mode}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{card.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleRunAIPrompt(card.prompt, card.reqMode);
                        document
                          .getElementById('gt1-studio-anchor')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-cyan-300 cursor-pointer"
                    >
                      Try {card.mode} →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            BOSS GT-1 SOUND DESIGN & HARDWARE OPTIMIZATION TIPS SECTION (#tips)
            ===================================================================== */}
        <section id="tips" className="py-20 px-4 sm:px-6 border-t border-slate-900/90">
          <div className="max-w-5xl mx-auto space-y-10">
            <div className="max-w-3xl space-y-3">
              <div className="text-xs font-mono uppercase tracking-widest text-amber-400">
                BOSS GT-1 Hardware Sound Design Guide
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Pro Sound Design Secrets for the BOSS GT-1
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Get studio-grade amp response out of the GT-1’s COSM engine. Click any recipe below
                to apply the optimization directly to your open patch in the editor.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Tip 1 */}
              <div className="p-6 rounded-2xl bg-[#0d121d] border border-slate-800 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-mono text-cyan-400">
                    01. OUTPUT SELECT & CABINET RESONANCE
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    Eliminate Digital Fizz on Headphones, USB & PA
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    The #1 cause of harsh high end on the BOSS GT-1 is leaving{' '}
                    <code className="text-amber-300">OUTPUT SELECT</code> set to Combo/Stack when
                    plugged into headphones, USB audio, or a PA mixer. Switching to{' '}
                    <code className="text-cyan-300">LINE/PHONES</code> with a{' '}
                    <code className="text-cyan-300">4x12"</code> cabinet and{' '}
                    <code className="text-cyan-300">DYN57</code> mic at <code className="text-cyan-300">3cm</code>{' '}
                    plus an EQ High-Cut at <code className="text-cyan-300">82</code> instantly warms
                    up distortion.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = clonePatch(activePatch);
                    next.outputSelect = 'LINE/PHONES';
                    next.speakerType = '4x12"';
                    next.micType = 'DYN57';
                    next.micPosition = '3cm';
                    next.blocks.EQ.enabled = true;
                    next.blocks.EQ.params.HIGH_CUT = 82;
                    handleUpdatePatch(next);
                    document
                      .getElementById('gt1-studio-anchor')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="self-start px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-xs font-bold text-cyan-300 cursor-pointer"
                >
                  Apply Studio Line/Phones + High-Cut Optimization →
                </button>
              </div>

              {/* Tip 2 */}
              <div className="p-6 rounded-2xl bg-[#0d121d] border border-slate-800 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-mono text-cyan-400">
                    02. COSM PREAMP SAG (T-COMP) & GAIN STAGING
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    Tube-Like Bloom with T-COMP & Clean Boost Overdrive
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Instead of maxing out the Preamp <code className="text-amber-300">GAIN</code>,
                    set your Preamp Gain to <code className="text-cyan-300">52–64</code>, raise{' '}
                    <code className="text-cyan-300">T-COMP</code> to <code className="text-cyan-300">+3</code>{' '}
                    for power-tube compression sag, and place <code className="text-cyan-300">T-SCREAM</code>{' '}
                    in front with low Drive (<code className="text-cyan-300">15</code>) and high
                    Effect Level (<code className="text-cyan-300">82</code>).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = clonePatch(activePatch);
                    next.blocks.OD_DS.enabled = true;
                    next.blocks.OD_DS.inChain = true;
                    next.blocks.OD_DS.selectedModel = 'T-SCREAM';
                    next.blocks.OD_DS.params = {
                      DRIVE: 15,
                      BOTTOM: 0,
                      TONE: 8,
                      LEVEL: 82,
                      SOLO_LVL: 60,
                    };
                    next.blocks.PREAMP.params.GAIN = 58;
                    next.blocks.PREAMP.params.T_COMP = 3;
                    handleUpdatePatch(next);
                    setSelectedBlockId('PREAMP');
                    document
                      .getElementById('gt1-studio-anchor')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="self-start px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-xs font-bold text-cyan-300 cursor-pointer"
                >
                  Apply Tube Sag + TS-808 Clean Boost Staging →
                </button>
              </div>

              {/* Tip 3 */}
              <div className="p-6 rounded-2xl bg-[#0d121d] border border-slate-800 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-mono text-cyan-400">
                    03. MULTI-ASSIGN ON ONE CTL1 FOOTSWITCH
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    Turn CTL1 into a Complete Rhythm-to-Solo Scene Switch
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    The BOSS GT-1 lets you stack up to 6 Assigns alongside the primary{' '}
                    <code className="text-amber-300">CTL1</code> function. With one stomp on CTL1,
                    you can simultaneously kick on <code className="text-cyan-300">OD/DS</code>,
                    boost <code className="text-cyan-300">PREAMP SOLO LEVEL</code>, and bring in{' '}
                    <code className="text-cyan-300">DELAY</code> for solos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = clonePatch(activePatch);
                    next.assigns = [
                      {
                        id: 'asg-scene-1',
                        enabled: true,
                        source: 'CTL1',
                        mode: 'TOGGLE',
                        targetBlock: 'OD_DS',
                        targetParam: 'ON/OFF',
                        min: 0,
                        max: 1,
                        ledColor: 'BLUE',
                      },
                      {
                        id: 'asg-scene-2',
                        enabled: true,
                        source: 'CTL1',
                        mode: 'TOGGLE',
                        targetBlock: 'DELAY',
                        targetParam: 'FX_LVL',
                        min: 12,
                        max: 42,
                        ledColor: 'BLUE',
                      },
                    ];
                    handleUpdatePatch(next);
                    document
                      .getElementById('gt1-studio-anchor')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="self-start px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-xs font-bold text-cyan-300 cursor-pointer"
                >
                  Configure Multi-Assign Rhythm/Lead Scene on CTL1 →
                </button>
              </div>

              {/* Tip 4 */}
              <div className="p-6 rounded-2xl bg-[#0d121d] border border-slate-800 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-mono text-cyan-400">
                    04. STUDIO DELAY & REVERB CLARITY
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    Keep Fast Picking Clear with Pre-Delay & Echo High-Cut
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    When Reverb washes out your picking attack, set Reverb{' '}
                    <code className="text-amber-300">PRE DELAY</code> to{' '}
                    <code className="text-cyan-300">25ms</code> and Delay{' '}
                    <code className="text-amber-300">HIGH CUT</code> to{' '}
                    <code className="text-cyan-300">60</code>. Your dry guitar stays upfront and
                    articulate while the ambient tail blooms behind your notes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = clonePatch(activePatch);
                    next.blocks.DELAY.enabled = true;
                    next.blocks.DELAY.params.HIGH_CUT = 60;
                    next.blocks.REVERB.enabled = true;
                    next.blocks.REVERB.params.PRE_DLY = 25;
                    next.blocks.REVERB.params.HIGH_CUT = 68;
                    handleUpdatePatch(next);
                    setSelectedBlockId('DELAY');
                    document
                      .getElementById('gt1-studio-anchor')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="self-start px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-xs font-bold text-cyan-300 cursor-pointer"
                >
                  Apply Studio Pre-Delay & Echo High-Cut →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            INTERACTIVE FEATURE EXPLORER ("Everything the GT-1 does, on a screen you'll enjoy using")
            ===================================================================== */}
        <section
          id="recursos"
          className="py-20 px-4 sm:px-6 border-t border-slate-900/90 bg-[#090d15]"
        >
          <div className="max-w-5xl mx-auto space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Everything the BOSS GT-1 does, on a screen you’ll enjoy using
              </h2>
              <p className="text-base text-slate-300">
                Every pedal looks like a pedal, every COSM amp has its own panel, and the whole
                GT-1 signal chain shows at once.
              </p>
            </div>

            {/* Interactive Feature Selector Bar */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  { id: 'buttons', label: 'Buttons' },
                  { id: 'stomping', label: 'Stomping' },
                  { id: 'expression', label: 'Expression' },
                  { id: 'amps', label: 'Amps' },
                  { id: 'inspiration', label: 'Inspiration' },
                  { id: 'assign', label: 'ASSIGN & Badge' },
                  { id: 'librarian', label: 'LIBRARIAN (.TSL)' },
                  { id: 'level_volume', label: 'LEVEL VOLUME' },
                ] as { id: FeatureTabId; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFeatureTab(tab.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeFeatureTab === tab.id
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)]'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Selected Feature Spotlight Card */}
            {(() => {
              const feat = featureShowcases[activeFeatureTab];
              return (
                <div className="p-8 rounded-2xl bg-[#0d121d] border border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                      {feat.kicker}
                    </div>
                    <h3 className="text-2xl font-extrabold text-white">{feat.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">{feat.description}</p>
                    <ul className="space-y-2 pt-1">
                      {feat.bullets.map((b, i) => (
                        <li
                          key={i}
                          className="text-xs sm:text-sm text-slate-300 flex items-start gap-2.5"
                        >
                          <span className="text-cyan-400 font-bold">✓</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-5 p-6 rounded-xl bg-slate-950 border border-slate-800/90 space-y-4 text-center">
                    <div className="text-xs font-mono text-slate-400">
                      LIVE INTERACTIVE DEMONSTRATION
                    </div>
                    <div className="text-sm font-semibold text-white">
                      Test this feature directly in the live BOSS GT-1 Editor above:
                    </div>
                    <button
                      type="button"
                      onClick={feat.onTrigger}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider cursor-pointer"
                    >
                      {feat.ctaLabel}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* =====================================================================
            FAQ ACCORDION SECTION (#faq)
            ===================================================================== */}
        <section id="faq" className="py-20 px-4 sm:px-6 border-t border-slate-900/90">
          <div className="max-w-3xl mx-auto space-y-8">
            <h2 className="text-3xl font-extrabold text-white text-center">
              Frequently asked questions
            </h2>

            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl bg-[#0d121d] border border-slate-800 overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 text-sm font-bold text-white hover:bg-slate-900/50 transition-colors cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <span className="font-mono text-lg text-cyan-400">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          CLEAN FOOTER (Matching gt1000ai.com/en/ Legal & Trademark Notice)
          ===================================================================== */}
      <footer className="border-t border-slate-900 bg-[#05070b] py-10 px-6 text-xs text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl leading-relaxed">
            <div className="font-bold text-slate-300">
              Editor GT1-AI · Visual Editor, AI Tone Engineer & .TSL Librarian for the BOSS GT-1
            </div>
            <p>
              Independent application, not affiliated with BOSS or Roland Corporation. BOSS, GT-1,
              COSM, and BOSS TONE STUDIO are trademarks of Roland Corporation. Manufacturer and
              product names mentioned (Marshall, Fender, VOX, MESA/Boogie, Orange, Ibanez, MXR,
              Dunlop, Electro-Harmonix) are trademarks of their respective owners and appear solely
              to describe the sound each BOSS GT-1 effect models.
            </p>
          </div>

          <div className="flex items-center gap-4 text-slate-400 shrink-0">
            <a href="#gt1-studio-anchor" className="hover:text-white transition-colors">
              Live Editor
            </a>
            <span aria-hidden="true">·</span>
            <a href="#ia" className="hover:text-white transition-colors">
              AI Assistant
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleDownloadAllTsl}
              className="text-cyan-400 hover:underline cursor-pointer"
            >
              Export .TSL
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
