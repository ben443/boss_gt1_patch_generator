import React, { useState } from 'react';
import {
  BLOCK_PARAMETER_DEFS,
  calculateVolumeNormalization,
  detectAssignConflicts,
  exportToTslJson,
  parseTslJson,
  type AIHistoryItem,
  type AIRequestMode,
  type AssignLedColor,
  type AssignRow,
  type BlockId,
  type GT1Patch,
  type LivesetCollection,
  type OutputSelectType,
} from '../utils/gt1Engine';

const LED_COLOR_HEX: Record<AssignLedColor, string> = {
  RED: '#ef4444',
  BLUE: '#3b82f6',
  'LIGHT BLUE': '#38bdf8',
  GREEN: '#22c55e',
  YELLOW: '#eab308',
  WHITE: '#f8fafc',
  PURPLE: '#a855f7',
};

/* ============================================================================
   1. AI TONE BUILDER, TWEAK, ANALYSIS & HOW TO USE MODAL
   ============================================================================ */
interface AIModalProps {
  isOpen: boolean;
  initialMode: AIRequestMode;
  patch: GT1Patch;
  credits: number;
  history: AIHistoryItem[];
  isLoading: boolean;
  onClose: () => void;
  onSubmitPrompt: (prompt: string, mode: AIRequestMode) => Promise<void>;
  onRevertLastChange: () => void;
}

export const AIToneModal: React.FC<AIModalProps> = ({
  isOpen,
  initialMode,
  patch,
  credits,
  history,
  isLoading,
  onClose,
  onSubmitPrompt,
  onRevertLastChange,
}) => {
  const [mode, setMode] = useState<AIRequestMode>(initialMode);
  const [prompt, setPrompt] = useState('');
  const [filterCurrentPatch, setFilterCurrentPatch] = useState(false);

  if (!isOpen) return null;

  const quickPrompts: { label: string; prompt: string; mode: AIRequestMode }[] = [
    {
      label: 'Dire Straits Parked Wah (40%)',
      prompt: 'tone to play Money for Nothing by Dire Straits',
      mode: 'new',
    },
    {
      label: 'Tweak: Less treble & quieter delay',
      prompt: 'less treble and a quieter delay',
      mode: 'tweak',
    },
    {
      label: 'David Gilmour Comfortably Numb Lead',
      prompt: 'David Gilmour Comfortably Numb solo with Muff Fuzz and 480ms delay',
      mode: 'new',
    },
    {
      label: '90s Metallica Dual Rectifier Rhythm',
      prompt: 'Tight 90s Metallica heavy rhythm chug with Tube Screamer boost',
      mode: 'new',
    },
    {
      label: 'Diagnose: Why does my patch hiss?',
      prompt: 'Why does it hiss when I stop playing?',
      mode: 'analysis',
    },
    {
      label: 'HOW TO USE: Band Mix & Footswitches',
      prompt: 'Explain how to use this patch live on the BOSS GT-1',
      mode: 'how_to_use',
    },
  ];

  const filteredHistory = filterCurrentPatch
    ? history.filter((h) => h.patchId === patch.id)
    : history;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    await onSubmitPrompt(prompt.trim(), mode);
    setPrompt('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BOSS GT-1 AI Tone Assistant"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-[#0e131f] border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#141b2d] border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-md bg-gradient-to-r from-cyan-500 to-indigo-500 text-xs font-extrabold text-slate-950 uppercase tracking-wider">
              GT-1 AI
            </span>
            <div>
              <h2 className="text-base font-bold text-white">
                AI Tone Engineer · Working on {patch.number} ({patch.name})
              </h2>
              <p className="text-xs text-slate-400">
                Describe any tone, ask for parameter tweaks, diagnose noise, or get gig notes for your BOSS GT-1.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-md">
              ♛ {credits} credits remaining
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Assistant"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              Close
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* 5 AI Request Mode Selector Buttons */}
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-2">
              Select AI Mode (1 credit per request · Reopening HOW TO USE is free):
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { id: 'auto', title: 'Automatic', desc: 'Detects new tone vs tweak' },
                  { id: 'new', title: 'New tone', desc: 'Builds & checks full patch' },
                  { id: 'tweak', title: 'Tweak', desc: 'Before/after parameter diffs' },
                  { id: 'analysis', title: 'Analysis', desc: 'Diagnoses without changing' },
                  { id: 'how_to_use', title: 'HOW TO USE', desc: 'Bandmate guide & mix tips' },
                ] as { id: AIRequestMode; title: string; desc: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    mode === m.id
                      ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-[0_0_15px_rgba(34,211,238,0.18)]'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold text-cyan-300">{m.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Input Form */}
          <form onSubmit={handleFormSubmit} className="space-y-3">
            <label htmlFor="gt1-ai-prompt" className="block text-xs font-semibold text-slate-300">
              Describe your sound, song, artist, or adjustment in plain English:
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="gt1-ai-prompt"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder='e.g. "tone to play Money for Nothing by Dire Straits" or "less treble and a quieter delay"'
                className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={isLoading || !prompt.trim()}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-400 hover:from-cyan-300 hover:to-indigo-300 disabled:opacity-50 text-slate-950 font-bold text-sm whitespace-nowrap cursor-pointer transition-all"
              >
                {isLoading ? 'Generating with AI…' : 'Ask GT-1 AI'}
              </button>
            </div>
          </form>

          {/* 1-Click Quick Request Chips */}
          <div>
            <div className="text-[11px] font-semibold text-slate-400 mb-2">
              Try a real BOSS GT-1 request:
            </div>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => {
                    setMode(qp.mode);
                    onSubmitPrompt(qp.prompt, qp.mode);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-200 transition-colors cursor-pointer"
                >
                  “{qp.label}”
                </button>
              ))}
            </div>
          </div>

          {/* HOW TO USE Bandmate Guide Box for Current Patch */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                HOW TO USE · {patch.number} {patch.name}
              </span>
              <button
                type="button"
                onClick={onRevertLastChange}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer"
              >
                Undo last AI tweak (REVERT)
              </button>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{patch.howToUse.summary}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {patch.howToUse.sections.map((sec) => (
                <div
                  key={sec.title}
                  className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/80"
                >
                  <div className="text-xs font-bold text-white mb-1">{sec.title}</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{sec.detail}</p>
                </div>
              ))}
            </div>
            <div className="text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-500/20 px-3 py-2 rounded-lg">
              <strong>Band Mix & GT-1 Output Tip:</strong> {patch.howToUse.mixTip} (Current Output Select:{' '}
              <span className="font-mono">{patch.outputSelect}</span>)
            </div>
          </div>

          {/* Saved AI History List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                AI Request History ({filteredHistory.length})
              </h3>
              <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterCurrentPatch}
                  onChange={(e) => setFilterCurrentPatch(e.target.checked)}
                  className="rounded accent-cyan-400"
                />
                <span>Filter to open patch ({patch.number})</span>
              </label>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-cyan-400">{item.patchName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase font-semibold text-amber-300">{item.mode}</span>
                    </div>
                    <span className="font-mono text-slate-500">{item.timestamp}</span>
                  </div>
                  <div className="text-xs font-semibold text-white">You asked: “{item.prompt}”</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.summary}</p>
                  {item.changes.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.changes.map((c, i) => (
                        <span
                          key={i}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        >
                          {c.label} {c.before}→{c.after}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. THREE-COLUMN BOSS TONE STUDIO (.TSL) LIBRARIAN MODAL
   ============================================================================ */
interface LibrarianModalProps {
  isOpen: boolean;
  livesets: LivesetCollection[];
  unitPatches: GT1Patch[];
  activePatchId: string;
  onClose: () => void;
  onSelectPatchInEditor: (patchId: string) => void;
  onImportTslPatches: (name: string, patches: GT1Patch[], openDirectly: boolean) => void;
  onCreateLivesetFromUnit: (name: string) => void;
  onSendLivesetToUnit: (livesetId: string) => void;
}

export const LibrarianModal: React.FC<LibrarianModalProps> = ({
  isOpen,
  livesets,
  unitPatches,
  activePatchId,
  onClose,
  onSelectPatchInEditor,
  onImportTslPatches,
  onCreateLivesetFromUnit,
  onSendLivesetToUnit,
}) => {
  const [selectedLivesetId, setSelectedLivesetId] = useState<string>(livesets[0]?.id || '');
  const [newLivesetName, setNewLivesetName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeLiveset =
    livesets.find((l) => l.id === selectedLivesetId) || livesets[0];

  const handleExportTsl = (name: string, patches: GT1Patch[]) => {
    const json = exportToTslJson(name, patches);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-gt1.tsl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportSuccess(null);
    try {
      const text = await file.text();
      const parsed = parseTslJson(text);
      onImportTslPatches(parsed.name, parsed.patches, false);
      setImportSuccess(
        `Imported "${parsed.name}" (${parsed.patches.length} BOSS GT-1 patches) into LIBRARIAN.`
      );
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Invalid BOSS GT-1 .tsl file.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BOSS GT-1 Three-Column Librarian"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-5xl rounded-2xl bg-[#0e131f] border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 bg-[#141b2d] border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white">
              LIBRARIAN · BOSS GT-1 Livesets & .TSL File Manager
            </h2>
            <p className="text-xs text-slate-400">
              100% compatible with BOSS Tone Studio for GT-1 (.tsl format). Keeps CTL1/EXP1 assigns and memos intact.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <label className="px-3.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-xs font-bold text-cyan-300 cursor-pointer">
              Import .TSL File
              <input
                type="file"
                accept=".tsl,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => handleExportTsl('BOSS-GT1-Full-Backup', unitPatches)}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-xs font-bold text-emerald-300 cursor-pointer"
            >
              Export All GT-1 Memory (.TSL)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              Close
            </button>
          </div>
        </div>

        {(importError || importSuccess) && (
          <div
            className={`px-6 py-2.5 text-xs font-medium ${
              importError
                ? 'bg-rose-950/80 text-rose-200 border-b border-rose-500/40'
                : 'bg-emerald-950/80 text-emerald-200 border-b border-emerald-500/40'
            }`}
          >
            {importError || importSuccess}
          </div>
        )}

        {/* 3-Column Layout: Livesets | Patches in Liveset | GT-1 Memory U01-U99 */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800 flex-1 overflow-hidden">
          {/* Column 1: Livesets */}
          <div className="p-4 flex flex-col justify-between overflow-y-auto space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Your Livesets ({livesets.length})
              </div>
              {livesets.map((ls) => (
                <button
                  key={ls.id}
                  type="button"
                  onClick={() => setSelectedLivesetId(ls.id)}
                  className={`w-full p-3 rounded-xl border text-left transition-all ${
                    activeLiveset?.id === ls.id
                      ? 'bg-cyan-500/15 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{ls.name}</span>
                    <span className="text-[11px] font-mono text-cyan-300">
                      {ls.patches.length} patches
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{ls.description}</p>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <label htmlFor="new-liveset-input" className="block text-[11px] font-semibold text-slate-400">
                Snapshot GT-1 memory into new Liveset:
              </label>
              <div className="flex gap-2">
                <input
                  id="new-liveset-input"
                  type="text"
                  value={newLivesetName}
                  onChange={(e) => setNewLivesetName(e.target.value)}
                  placeholder="e.g. Friday Night Setlist"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newLivesetName.trim()) return;
                    onCreateLivesetFromUnit(newLivesetName.trim());
                    setNewLivesetName('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold"
                >
                  Save
                </button>
              </div>
            </div>
          </div>

          {/* Column 2: Patches inside open Liveset */}
          <div className="p-4 flex flex-col justify-between overflow-y-auto space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  2. {activeLiveset?.name || 'Liveset'} Patches
                </span>
                {activeLiveset && (
                  <button
                    type="button"
                    onClick={() => handleExportTsl(activeLiveset.name, activeLiveset.patches)}
                    className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 underline"
                  >
                    Export .tsl
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {activeLiveset?.patches.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono text-slate-400 mr-2">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-bold text-slate-100">{p.name}</span>
                      <span className="ml-2 text-[10px] font-mono text-amber-300">
                        {p.blocks.PREAMP.selectedModel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {activeLiveset && (
              <button
                type="button"
                onClick={() => onSendLivesetToUnit(activeLiveset.id)}
                className="w-full py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-xs font-bold text-cyan-200"
              >
                Send Whole Liveset to GT-1 Memory →
              </button>
            )}
          </div>

          {/* Column 3: Pedalboard Memory (U01 - U99) */}
          <div className="p-4 overflow-y-auto space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              3. BOSS GT-1 Memory (U01–U99)
            </div>
            <div className="space-y-1.5">
              {unitPatches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectPatchInEditor(p.id);
                    onClose();
                  }}
                  className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between text-xs transition-colors ${
                    p.id === activePatchId
                      ? 'bg-cyan-500/15 border-cyan-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-cyan-400">{p.number}</span>
                    <span className="font-semibold">{p.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Open in Editor</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. CTL1 / EXP1 ASSIGN TABLE & KNOB SETTING MODAL
   ============================================================================ */
interface AssignModalProps {
  isOpen: boolean;
  patch: GT1Patch;
  onClose: () => void;
  onUpdateAssigns: (assigns: AssignRow[]) => void;
}

export const AssignTableModal: React.FC<AssignModalProps> = ({
  isOpen,
  patch,
  onClose,
  onUpdateAssigns,
}) => {
  if (!isOpen) return null;

  const conflicts = detectAssignConflicts(patch.assigns);

  const toggleRow = (id: string) => {
    onUpdateAssigns(
      patch.assigns.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const deleteRow = (id: string) => {
    onUpdateAssigns(patch.assigns.filter((a) => a.id !== id));
  };

  const duplicateRow = (row: AssignRow) => {
    onUpdateAssigns([
      ...patch.assigns,
      { ...row, id: `asg-${Date.now()}` },
    ]);
  };

  const addAssignRow = () => {
    const newRow: AssignRow = {
      id: `asg-${Date.now()}`,
      enabled: true,
      source: 'CTL1',
      mode: 'TOGGLE',
      targetBlock: 'DELAY',
      targetParam: 'ON/OFF',
      min: 0,
      max: 1,
      ledColor: 'GREEN',
    };
    onUpdateAssigns([...patch.assigns, newRow]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CTL/EXP Assign Table and Knob Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-[#0e131f] border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        <div className="flex items-center justify-between px-6 py-4 bg-[#141b2d] border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white">
              CTL/EXP ASSIGN & KNOB SETTING · {patch.number} {patch.name}
            </h2>
            <p className="text-xs text-slate-400">
              Who controls it, what changes, from what to what, LED color, and physical GT-1 Knobs 1–3.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addAssignRow}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
            >
              + New ASSIGN Row
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              Close
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {conflicts.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-500/50 text-xs text-amber-200 space-y-1">
              <div className="font-bold">⚠ ASSIGN Conflict Warning:</div>
              {conflicts.map((c, idx) => (
                <div key={idx}>{c}</div>
              ))}
            </div>
          )}

          {/* Assign Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">ON</th>
                  <th className="py-2.5 px-3">SOURCE</th>
                  <th className="py-2.5 px-3">MODE</th>
                  <th className="py-2.5 px-3">TARGET BLOCK</th>
                  <th className="py-2.5 px-3">PARAMETER</th>
                  <th className="py-2.5 px-3">MIN → MAX</th>
                  <th className="py-2.5 px-3">LED COLOR</th>
                  <th className="py-2.5 px-3 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-950">
                {patch.assigns.map((row) => (
                  <tr key={row.id} className={row.enabled ? 'text-slate-100' : 'text-slate-500'}>
                    <td className="py-2.5 px-3">
                      <input
                        type="checkbox"
                        aria-label={`Enable assign ${row.id}`}
                        checked={row.enabled}
                        onChange={() => toggleRow(row.id)}
                        className="accent-cyan-400"
                      />
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-cyan-300">{row.source}</td>
                    <td className="py-2.5 px-3 font-mono">{row.mode}</td>
                    <td className="py-2.5 px-3 font-semibold">{row.targetBlock}</td>
                    <td className="py-2.5 px-3 font-mono">{row.targetParam}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums">
                      {row.min} → {row.max}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: LED_COLOR_HEX[row.ledColor] }}
                        />
                        {row.ledColor}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => duplicateRow(row)}
                        className="text-cyan-400 hover:underline"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRow(row.id)}
                        className="text-rose-400 hover:underline"
                      >
                        Clear
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Physical GT-1 Play Screen 3-Knob Assignment Display */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              BOSS GT-1 Hardware Play Screen · Physical Knobs [1] [2] [3]
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { idx: 'KNOB 1', item: patch.knobSetting.knob1 },
                { idx: 'KNOB 2', item: patch.knobSetting.knob2 },
                { idx: 'KNOB 3', item: patch.knobSetting.knob3 },
              ].map((k) => (
                <div
                  key={k.idx}
                  className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="text-[10px] font-mono text-slate-400">{k.idx}</div>
                    <div className="text-xs font-bold text-white mt-0.5">{k.item.label}</div>
                  </div>
                  <span className="text-xs font-mono text-cyan-300">
                    {patch.blocks[k.item.block]?.params[k.item.param] ?? 50}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. LEVEL VOLUME NORMALIZER MODAL
   ============================================================================ */
interface LevelVolumeModalProps {
  isOpen: boolean;
  patches: GT1Patch[];
  activePatchId: string;
  onClose: () => void;
  onApplyNormalizedLevels: (
    updates: { patchId: string; afterLevel: number; afterLufs: number }[]
  ) => void;
}

export const LevelVolumeModal: React.FC<LevelVolumeModalProps> = ({
  isOpen,
  patches,
  activePatchId,
  onClose,
  onApplyNormalizedLevels,
}) => {
  const [refPatchId, setRefPatchId] = useState(activePatchId);
  const [selectedIds, setSelectedIds] = useState<string[]>(patches.map((p) => p.id));

  if (!isOpen) return null;

  const normResult = calculateVolumeNormalization(patches, refPatchId, selectedIds);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="LEVEL VOLUME Patch Normalizer"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#0e131f] border border-slate-700 shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 bg-[#141b2d] border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white">
              LEVEL VOLUME · No Patch Blows Up at the Gig
            </h2>
            <p className="text-xs text-slate-400">
              Measures perceived loudness over USB Audio and matches PATCH LEVEL of selected patches to your reference patch.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            Close
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label htmlFor="ref-patch-select" className="text-xs font-semibold text-slate-300">
                Reference Patch:
              </label>
              <select
                id="ref-patch-select"
                value={refPatchId}
                onChange={(e) => setRefPatchId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-cyan-500/50 text-xs font-bold text-white"
              >
                {patches.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.number} {p.name} ({p.measuredLufs} LUFS · Level {p.patchLevel})
                  </option>
                ))}
              </select>
            </div>
            <span className="text-xs font-mono text-cyan-300">
              Target Loudness: {normResult.referenceLufs} LUFS
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="py-2.5 px-3">PATCH</th>
                  <th className="py-2.5 px-3">MEASURED LUFS</th>
                  <th className="py-2.5 px-3">CURRENT LEVEL</th>
                  <th className="py-2.5 px-3">MATCHED LEVEL</th>
                  <th className="py-2.5 px-3">ADJUSTMENT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-950 font-mono">
                {normResult.adjustments.map((adj) => (
                  <tr key={adj.patchId}>
                    <td className="py-2.5 px-3 font-sans font-bold text-white">
                      <span className="font-mono text-cyan-400 mr-2">{adj.patchNumber}</span>
                      {adj.patchName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 tabular-nums">
                      {adj.beforeLufs} → {adj.afterLufs} LUFS
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 tabular-nums">{adj.beforeLevel}</td>
                    <td className="py-2.5 px-3 text-emerald-400 font-bold tabular-nums">
                      {adj.afterLevel}
                    </td>
                    <td className="py-2.5 px-3 text-amber-300 tabular-nums">
                      {adj.deltaLevel >= 0 ? `+${adj.deltaLevel}` : adj.deltaLevel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                onApplyNormalizedLevels(
                  normResult.adjustments.map((a) => ({
                    patchId: a.patchId,
                    afterLevel: a.afterLevel,
                    afterLufs: a.afterLufs,
                  }))
                );
                onClose();
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Apply & Write Matched Levels
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. TUNER & GT-1 SPEAKER SIMULATOR / OUTPUT SELECT MODAL
   ============================================================================ */
interface TunerOutputModalProps {
  isOpen: boolean;
  patch: GT1Patch;
  onClose: () => void;
  onUpdateOutputSettings: (updates: Partial<GT1Patch>) => void;
}

export const TunerAndOutputModal: React.FC<TunerOutputModalProps> = ({
  isOpen,
  patch,
  onClose,
  onUpdateOutputSettings,
}) => {
  const [selectedNote, setSelectedNote] = useState<'E2' | 'A2' | 'D3' | 'G3' | 'B3' | 'E4'>('E2');
  const [centsOffset, setCentsOffset] = useState<number>(0);

  if (!isOpen) return null;

  const outputs: { id: OutputSelectType; title: string; desc: string }[] = [
    {
      id: 'LINE/PHONES',
      title: 'LINE / PHONES (USB / PA / FRFR)',
      desc: 'Enables full BOSS GT-1 speaker cabinet & microphone simulation for direct recording, headphones, or PA mixer.',
    },
    {
      id: 'JC-120 RETURN',
      title: 'JC-120 Power Amp Return',
      desc: 'Optimized for plugging into the stereo effect return of a Roland JC-120.',
    },
    {
      id: 'COMBO AMP',
      title: 'Combo Amp Input',
      desc: 'Compensates high-end when plugging straight into the front input of an open-back combo amp.',
    },
    {
      id: 'STACK AMP',
      title: '4x12 Stack Input',
      desc: 'Tailored for plugging into the front of a closed-back British stack.',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tuner and Speaker Simulator"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-[#0e131f] border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 bg-[#141b2d] border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white">
              BOSS GT-1 Arc Tuner · Output Select & Speaker Simulator
            </h2>
            <p className="text-xs text-slate-400">
              Configure where your GT-1 output is connected, cabinet size, mic model, and precision 440Hz tuner.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            Close
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Modern Arc Tuner */}
          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-between space-y-4">
            <div className="w-full flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold uppercase text-cyan-300">Arc Chromatic Tuner</span>
              <span className="font-mono">PITCH: 440 Hz · OUTPUT: MUTE</span>
            </div>

            <div className="relative w-56 h-32 flex flex-col items-center justify-end overflow-hidden">
              <div className="w-52 h-52 rounded-full border-8 border-slate-800 border-t-emerald-400 flex items-start justify-center pt-4" />
              <div className="absolute bottom-2 text-center">
                <div className="text-4xl font-black text-white tracking-tight">{selectedNote}</div>
                <div
                  className={`text-xs font-mono font-bold ${
                    centsOffset === 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {centsOffset === 0 ? '● IN TUNE (0 cents)' : `${centsOffset > 0 ? '+' : ''}${centsOffset} cents`}
                </div>
              </div>
            </div>

            <div className="flex gap-1.5">
              {(['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setSelectedNote(n);
                    setCentsOffset(0);
                  }}
                  className={`px-2.5 py-1 rounded font-mono text-xs font-bold ${
                    selectedNote === n
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-slate-800'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* OUTPUT SELECT & SPEAKER SIMULATOR */}
          <div className="space-y-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                Where is your BOSS GT-1 connected? (OUTPUT SELECT)
              </div>
              <div className="space-y-2">
                {outputs.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onUpdateOutputSettings({ outputSelect: o.id })}
                    className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                      patch.outputSelect === o.id
                        ? 'bg-cyan-500/15 border-cyan-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-cyan-300">{o.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{o.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  CABINET SPEAKER TYPE
                </label>
                <select
                  value={patch.speakerType}
                  onChange={(e) =>
                    onUpdateOutputSettings({
                      speakerType: e.target.value as GT1Patch['speakerType'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                >
                  {(['ORIG', '1x8"', '1x10"', '1x12"', '2x12"', '4x10"', '4x12"', '8x12"'] as const).map(
                    (sp) => (
                      <option key={sp} value={sp}>
                        {sp} Cabinet
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  MIC MODEL & POSITION
                </label>
                <select
                  value={patch.micType}
                  onChange={(e) =>
                    onUpdateOutputSettings({
                      micType: e.target.value as GT1Patch['micType'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                >
                  <option value="DYN57">DYN57 (Shure SM57)</option>
                  <option value="DYN421">DYN421 (Sennheiser MD421)</option>
                  <option value="CND451">CND451 (AKG C451B)</option>
                  <option value="CND87">CND87 (Neumann U87)</option>
                  <option value="FLAT">FLAT (Full Range)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
