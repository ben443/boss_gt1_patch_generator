import React, { useState } from 'react';
import {
  BLOCK_MODELS,
  clonePatch,
  createDefaultBlocks,
  exportToTslJson,
  parseTslJson,
  type AIChangeDiff,
  type AIHistoryItem,
  type AIRequestMode,
  type AssignRow,
  type BlockId,
  type GT1Patch,
  type LivesetCollection,
  type ParameterDef,
} from '../utils/gt1Engine';
import { BottomInspectorPanel, VectorPedalNode } from './VectorPedalAndAmp';
import {
  AIToneModal,
  AssignTableModal,
  LevelVolumeModal,
  LibrarianModal,
  TunerAndOutputModal,
} from './EditorModals';

type ChainPalette = 'petrol' | 'amethyst' | 'emerald' | 'ember' | 'graphite';
type CableColor = '#f97316' | '#38bdf8' | '#ef4444' | '#22c55e' | '#a855f7';
type GuitarType = 'strat' | 'lp' | 'tele';

const PALETTE_BG: Record<ChainPalette, string> = {
  petrol: 'radial-gradient(circle at 50% 25%, #132a3a 0%, #0b131e 65%, #070b12 100%)',
  amethyst: 'radial-gradient(circle at 50% 25%, #2a183d 0%, #110c1d 65%, #08060e 100%)',
  emerald: 'radial-gradient(circle at 50% 25%, #0f2e26 0%, #091715 65%, #050c0b 100%)',
  ember: 'radial-gradient(circle at 50% 25%, #381914 0%, #180c0a 65%, #0b0605 100%)',
  graphite: 'radial-gradient(circle at 50% 25%, #1e2430 0%, #0f131a 65%, #080a0f 100%)',
};

interface GT1InteractiveEditorProps {
  patches: GT1Patch[];
  activePatchId: string;
  selectedBlockId: BlockId;
  credits: number;
  aiHistory: AIHistoryItem[];
  lastAiCard: {
    prompt: string;
    mode: string;
    changes: AIChangeDiff[];
    summary: string;
  } | null;
  livesets: LivesetCollection[];
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSelectPatch: (id: string) => void;
  onSelectBlock: (blockId: BlockId) => void;
  onUpdatePatch: (updated: GT1Patch) => void;
  onUpdateAllPatches: (updatedList: GT1Patch[]) => void;
  onRevertPatch: () => void;
  onWritePatch: () => void;
  onClearPatch: () => void;
  onRunAIPrompt: (prompt: string, mode: AIRequestMode) => Promise<void>;
  onImportTsl: (name: string, imported: GT1Patch[], openFirst: boolean) => void;
  onCreateLiveset: (name: string) => void;
  onSendLivesetToUnit: (livesetId: string) => void;
  isAiLoading: boolean;
  statusBanner: string | null;
}

export const GT1InteractiveEditor: React.FC<GT1InteractiveEditorProps> = ({
  patches,
  activePatchId,
  selectedBlockId,
  credits,
  aiHistory,
  lastAiCard,
  livesets,
  isFullscreen,
  onToggleFullscreen,
  onSelectPatch,
  onSelectBlock,
  onUpdatePatch,
  onUpdateAllPatches,
  onRevertPatch,
  onWritePatch,
  onClearPatch,
  onRunAIPrompt,
  onImportTsl,
  onCreateLiveset,
  onSendLivesetToUnit,
  isAiLoading,
  statusBanner,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [palette, setPalette] = useState<ChainPalette>('petrol');
  const [cableColor, setCableColor] = useState<CableColor>('#f97316');
  const [guitarType, setGuitarType] = useState<GuitarType>('strat');
  const [customizerOpen, setCustomizerOpen] = useState(false);

  // Active modals
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiInitialMode, setAiInitialMode] = useState<AIRequestMode>('auto');
  const [librarianOpen, setLibrarianOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [levelVolumeOpen, setLevelVolumeOpen] = useState(false);
  const [tunerModalOpen, setTunerModalOpen] = useState(false);

  // Quick inline AI input bar inside the editor
  const [inlinePrompt, setInlinePrompt] = useState('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const patch = patches.find((p) => p.id === activePatchId) || patches[0];
  const activeAssignCount = patch.assigns.filter((a) => a.enabled).length;

  const chainBlocks = patch.chainOrder
    .map((id) => patch.blocks[id])
    .filter((b) => b.inChain);
  const availableBlocks = Object.values(patch.blocks).filter((b) => !b.inChain);

  const handleToggleBlock = (blockId: BlockId) => {
    const next = clonePatch(patch);
    next.blocks[blockId].enabled = !next.blocks[blockId].enabled;
    onUpdatePatch(next);
  };

  const handleChangeModel = (blockId: BlockId, modelId: string) => {
    const next = clonePatch(patch);
    next.blocks[blockId].selectedModel = modelId;
    next.blocks[blockId].enabled = true;
    onUpdatePatch(next);
  };

  const handleChangeParam = (blockId: BlockId, key: string, value: number) => {
    const next = clonePatch(patch);
    next.blocks[blockId].params[key] = value;
    onUpdatePatch(next);
  };

  const handleMoveToAvailable = (blockId: BlockId) => {
    if (blockId === 'PREAMP') return; // Keep COSM Preamp in chain
    const next = clonePatch(patch);
    next.blocks[blockId].inChain = false;
    next.blocks[blockId].enabled = false;
    onUpdatePatch(next);
  };

  const handleRestoreFromAvailable = (blockId: BlockId) => {
    const next = clonePatch(patch);
    next.blocks[blockId].inChain = true;
    next.blocks[blockId].enabled = true;
    onUpdatePatch(next);
    onSelectBlock(blockId);
    setInspectorOpen(true);
  };

  const handleCopyBlockFromPatch = (sourcePatchId: string, blockId: BlockId) => {
    const source = patches.find((p) => p.id === sourcePatchId);
    if (!source) return;
    const next = clonePatch(patch);
    next.blocks[blockId] = JSON.parse(JSON.stringify(source.blocks[blockId]));
    next.blocks[blockId].inChain = true;
    onUpdatePatch(next);
  };

  const handleQuickAssignParam = (blockId: BlockId, param: ParameterDef) => {
    const next = clonePatch(patch);
    next.assigns.push({
      id: `asg-${Date.now()}`,
      enabled: true,
      source: 'CTL1',
      mode: 'TOGGLE',
      targetBlock: blockId,
      targetParam: param.key,
      min: param.min,
      max: param.max,
      ledColor: 'LIGHT BLUE',
    });
    onUpdatePatch(next);
    setAssignModalOpen(true);
  };

  const handleExportCurrentTsl = () => {
    const json = exportToTslJson(`${patch.number}-${patch.name}`, [patch]);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${patch.number.toLowerCase()}-${patch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.tsl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDropFile = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseTslJson(text);
      onImportTsl(parsed.name, parsed.patches, true);
    } catch {
      // handled via librarian if malformed
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDropFile}
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-40 rounded-none'
          : 'relative w-full max-w-[1280px] mx-auto rounded-2xl shadow-[0_25px_80px_rgba(0,0,0,0.85)]'
      } bg-[#0b0f17] border border-slate-700/80 overflow-hidden flex flex-col transition-all`}
    >
      {/* Drag & Drop .TSL Overlay */}
      {isDraggingFile && (
        <div className="absolute inset-0 z-50 bg-cyan-950/85 backdrop-blur-sm border-2 border-dashed border-cyan-400 flex flex-col items-center justify-center p-6 text-center">
          <div className="text-xl font-extrabold text-white mb-1">
            Drop BOSS Tone Studio (.tsl) File Here
          </div>
          <p className="text-xs text-cyan-200">
            Imports single or multi-patch BOSS GT-1 livesets directly into Editor GT1-AI
          </p>
        </div>
      )}

      {/* TOP HARDWARE & EDITOR ACTION BAR (Single-line on desktop) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#121723] border-b border-slate-800">
        {/* Left: Unit Connection Badge + Active Patch Display */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            title="Toggle Patch Drawer"
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono font-bold text-cyan-300 flex items-center gap-1 cursor-pointer"
          >
            <span>☰</span>
            <span>{patch.number}</span>
          </button>

          <div className="px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-500/40 flex items-center gap-1.5">
            <span className="text-[9px] font-mono text-cyan-400 font-bold">GT-1</span>
            <input
              type="text"
              aria-label="Current Patch Name"
              maxLength={16}
              value={patch.name}
              onChange={(e) => {
                const next = clonePatch(patch);
                next.name = e.target.value.toUpperCase();
                onUpdatePatch(next);
              }}
              className="bg-transparent text-[11px] font-mono font-bold text-white tracking-wider w-32 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setLibrarianOpen(true)}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 uppercase tracking-wider whitespace-nowrap cursor-pointer"
          >
            LIBRARIAN (.TSL)
          </button>

          <button
            type="button"
            onClick={() => setTunerModalOpen(true)}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 uppercase tracking-wider whitespace-nowrap cursor-pointer"
          >
            TUNER / OUTPUT
          </button>
        </div>

        {/* Right: Signature Action Buttons (LEVEL VOLUME, AI, HOW TO USE, CTL/EXP, CLEAR, REVERT, WRITE) */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setLevelVolumeOpen(true)}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-emerald-300 uppercase tracking-wider whitespace-nowrap cursor-pointer"
          >
            LEVEL VOLUME
          </button>

          <button
            type="button"
            onClick={() => {
              setAiInitialMode('auto');
              setAiModalOpen(true);
            }}
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 hover:from-cyan-500/35 hover:to-indigo-500/35 border border-cyan-400/60 text-[10px] font-extrabold text-cyan-200 uppercase tracking-wider flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>✦ AI</span>
            <span className="px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 font-mono text-[9px]">
              ♛ {credits}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAiInitialMode('how_to_use');
              setAiModalOpen(true);
            }}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-amber-200 uppercase tracking-wider whitespace-nowrap cursor-pointer"
          >
            HOW TO USE
          </button>

          <button
            type="button"
            onClick={() => setAssignModalOpen(true)}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>CTL/EXP</span>
            <span
              title={`${activeAssignCount} active ASSIGNs in this patch`}
              className="px-1.5 py-0.2 rounded-full bg-cyan-500 text-slate-950 font-mono text-[9px] font-black"
            >
              {activeAssignCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onClearPatch}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 uppercase tracking-wider whitespace-nowrap cursor-pointer"
          >
            CLEAR
          </button>

          <button
            type="button"
            onClick={onRevertPatch}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-amber-300 uppercase tracking-wider whitespace-nowrap cursor-pointer"
          >
            REVERT
          </button>

          <button
            type="button"
            onClick={onWritePatch}
            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-[10px] font-extrabold text-white uppercase tracking-wider shadow-[0_0_12px_rgba(225,29,72,0.4)] whitespace-nowrap cursor-pointer"
          >
            WRITE
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen Studio' : 'Expand Fullscreen Studio'}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-cyan-300 whitespace-nowrap cursor-pointer"
          >
            {isFullscreen ? 'Exit' : '⤢ Full'}
          </button>
        </div>
      </div>

      {/* Inline AI Prompt Bar for Immediate 1-Sentence Tone Requests */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!inlinePrompt.trim() || isAiLoading) return;
          onRunAIPrompt(inlinePrompt.trim(), 'auto');
          setInlinePrompt('');
        }}
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#0e1420] border-b border-slate-800/80"
      >
        <div className="flex items-center gap-2 flex-1 min-w-[260px]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 whitespace-nowrap">
            Ask GT-1 AI:
          </span>
          <input
            type="text"
            value={inlinePrompt}
            onChange={(e) => setInlinePrompt(e.target.value)}
            placeholder='Describe a tone or tweak (e.g. "Money for Nothing Dire Straits", "less treble and a quieter delay", "why does it hiss?")'
            className="flex-1 bg-slate-950/90 border border-slate-700/80 rounded-lg px-3 py-1 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={isAiLoading || !inlinePrompt.trim()}
            className="px-3.5 py-1 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
          >
            {isAiLoading ? 'Building…' : 'Apply AI'}
          </button>
        </div>

        {/* Quick 1-click preset pills */}
        <div className="hidden xl:flex items-center gap-1.5 text-[11px]">
          <span className="text-slate-500">Try:</span>
          <button
            type="button"
            onClick={() => onRunAIPrompt('less treble and a quieter delay', 'tweak')}
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
          >
            “less treble and a quieter delay”
          </button>
          <button
            type="button"
            onClick={() =>
              onRunAIPrompt('tone to play Money for Nothing by Dire Straits', 'new')
            }
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
          >
            “Money for Nothing parked wah”
          </button>
        </div>
      </form>

      {/* Main Middle Area: Left Patch List + Right Interactive Signal Chain */}
      <div className="flex flex-1 min-h-[320px] overflow-hidden">
        {/* Left User Patch List Sidebar */}
        {sidebarOpen && (
          <aside className="w-52 bg-[#0d111a] border-r border-slate-800 flex flex-col justify-between shrink-0">
            <div className="p-2 space-y-1 overflow-y-auto max-h-[360px]">
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>GT-1 USER PATCHES</span>
                <span>U01–U99</span>
              </div>
              {patches.map((p) => {
                const isCurrent = p.id === patch.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPatch(p.id)}
                    className={`w-full px-2 py-1.5 rounded-lg text-left flex items-center gap-2 text-xs transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-cyan-500/15 border border-cyan-400/60 text-white shadow-sm'
                        : 'hover:bg-slate-900 text-slate-300 border border-transparent'
                    }`}
                  >
                    <span className="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono text-[10px] font-bold border border-cyan-500/30">
                      {p.number}
                    </span>
                    <span className="font-bold tracking-wide truncate text-[11px]">{p.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Bottom IMPORT / EXPORT .TSL Buttons */}
            <div className="p-2 border-t border-slate-800 bg-[#090d14] space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setLibrarianOpen(true)}
                  className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 uppercase tracking-wider cursor-pointer"
                >
                  ↓ IMPORT .TSL
                </button>
                <button
                  type="button"
                  onClick={handleExportCurrentTsl}
                  className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-cyan-300 uppercase tracking-wider cursor-pointer"
                >
                  ↑ EXPORT .TSL
                </button>
              </div>
              <div className="text-[10px] font-mono text-slate-400 truncate px-1">
                {statusBanner || `Patch ready on BOSS GT-1 (${patch.outputSelect})`}
              </div>
            </div>
          </aside>
        )}

        {/* Center Signal Chain Canvas */}
        <div
          onClick={() => {
            if (customizerOpen) setCustomizerOpen(false);
          }}
          className="relative flex-1 flex flex-col justify-between p-4 overflow-x-auto"
          style={{ background: PALETTE_BG[palette] }}
        >
          {/* Top Bar Inside Signal Chain: Chain Status + PATCH LEVEL + BPM + Zoom + Customizer */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 bg-black/40 px-2.5 py-1 rounded-md border border-white/10">
                BOSS GT-1 SIGNAL CHAIN · {chainBlocks.length} ACTIVE BLOCKS
              </span>
              <button
                type="button"
                onClick={() => setInspectorOpen((prev) => !prev)}
                className="text-[11px] font-mono text-cyan-300 hover:underline px-1.5 py-0.5"
              >
                {inspectorOpen ? 'Hide Panel ▼' : 'Show Panel ▲'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* PATCH LEVEL & BPM */}
              <div className="flex items-center gap-2 bg-slate-950/85 border border-slate-700/80 rounded-full px-3 py-1 shadow-lg">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  🔊 PATCH LEVEL
                </span>
                <input
                  type="range"
                  aria-label="Master Patch Level"
                  min={0}
                  max={200}
                  value={patch.patchLevel}
                  onChange={(e) => {
                    const next = clonePatch(patch);
                    next.patchLevel = Number(e.target.value);
                    onUpdatePatch(next);
                  }}
                  className="w-20 accent-cyan-400 cursor-pointer"
                />
                <span className="text-xs font-mono font-bold text-white tabular-nums w-7">
                  {patch.patchLevel}
                </span>

                <span className="text-slate-700">|</span>

                <button
                  type="button"
                  onClick={() => {
                    const next = clonePatch(patch);
                    next.bpm = patch.bpm >= 180 ? 86 : patch.bpm + 8;
                    onUpdatePatch(next);
                  }}
                  title="Click to Tap Tempo"
                  className="flex items-center gap-1 text-xs font-mono text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span className="tabular-nums font-bold">{patch.bpm}</span>
                  <span className="text-[10px] text-slate-400">BPM</span>
                </button>
              </div>

              {/* Zoom & Customizer Pill */}
              <div className="flex items-center gap-1 bg-slate-950/85 border border-slate-700/80 rounded-full px-2.5 py-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(80, z - 5))}
                  aria-label="Zoom Out Signal Chain"
                  className="px-1.5 text-xs font-bold text-slate-300 hover:text-white"
                >
                  −
                </button>
                <span className="text-[10px] font-mono text-slate-400 tabular-nums">{zoom}%</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(115, z + 5))}
                  aria-label="Zoom In Signal Chain"
                  className="px-1.5 text-xs font-bold text-slate-300 hover:text-white"
                >
                  +
                </button>
                <span className="text-slate-700">|</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCustomizerOpen((p) => !p);
                  }}
                  aria-label="Customize Chain Appearance"
                  className="px-1.5 text-[10px] font-bold text-cyan-300 hover:text-cyan-200 whitespace-nowrap cursor-pointer"
                >
                  🎸 Theme
                </button>
              </div>
            </div>
          </div>

          {/* Customizer Popover ("Your way: cable, wave, background and instrument") */}
          {customizerOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-4 top-14 z-30 w-64 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-3.5 space-y-3 text-xs"
            >
              <div className="font-bold text-white uppercase tracking-wider text-[11px]">
                Your Way · Customizer
              </div>
              <div>
                <div className="text-[11px] text-slate-400 mb-1">Chain Background Palette:</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['petrol', 'amethyst', 'emerald', 'ember', 'graphite'] as ChainPalette[]).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPalette(p)}
                        className={`px-2 py-1 rounded capitalize text-[11px] border ${
                          palette === p
                            ? 'border-cyan-400 bg-cyan-500/20 text-white font-bold'
                            : 'border-slate-700 bg-slate-950 text-slate-300'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 mb-1">Audio Cable & Wave Color:</div>
                <div className="flex gap-2">
                  {(
                    [
                      '#f97316',
                      '#38bdf8',
                      '#ef4444',
                      '#22c55e',
                      '#a855f7',
                    ] as CableColor[]
                  ).map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setCableColor(col)}
                      className={`w-6 h-6 rounded-full border-2 ${
                        cableColor === col ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 mb-1">Instrument Graphic:</div>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'strat', label: 'Red Strat' },
                      { id: 'lp', label: 'Gold Burst' },
                      { id: 'tele', label: 'Vintage Blonde' },
                    ] as { id: GuitarType; label: string }[]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGuitarType(g.id)}
                      className={`px-2 py-1 rounded text-[11px] border ${
                        guitarType === g.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-slate-700 bg-slate-950 text-slate-300'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* HORIZONTAL VECTOR SIGNAL CHAIN */}
          <div
            className="flex items-center justify-between gap-1.5 py-3 px-1 min-w-max transition-transform origin-left"
            style={{ transform: `scale(${zoom / 100})` }}
          >
            {/* Vector Electric Guitar Input Node */}
            <div className="flex flex-col items-center">
              <div className="w-11 h-20 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col items-center justify-center p-1.5 shadow-inner">
                <svg viewBox="0 0 64 96" className="w-8 h-12">
                  <line
                    x1="44"
                    y1="8"
                    x2="24"
                    y2="56"
                    stroke="#d6d3d1"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M16 52 C8 56, 6 76, 18 84 C28 90, 42 82, 40 68 C38 58, 26 48, 16 52 Z"
                    fill={
                      guitarType === 'strat'
                        ? '#dc2626'
                        : guitarType === 'lp'
                          ? '#d97706'
                          : '#eab308'
                    }
                    stroke="#f8fafc"
                    strokeWidth="2"
                  />
                  <circle cx="24" cy="68" r="5" fill="#f8fafc" />
                </svg>
                <span className="text-[8px] font-mono text-slate-400 uppercase mt-0.5">IN</span>
              </div>
            </div>

            {/* Pedal & Amp Nodes Connected by Glowing Audio Cables */}
            {chainBlocks.map((block) => {
              const models = BLOCK_MODELS[block.id];
              const model =
                models.find((m) => m.id === block.selectedModel) || models[0];
              const blockAssigns = patch.assigns.filter(
                (a) => a.enabled && a.targetBlock === block.id
              );

              return (
                <React.Fragment key={block.id}>
                  {/* Glowing Audio Cable Segment */}
                  <div className="flex items-center">
                    <div
                      className="w-2.5 h-1 rounded-full transition-colors"
                      style={{
                        backgroundColor: block.enabled ? cableColor : '#334155',
                        boxShadow: block.enabled ? `0 0 6px ${cableColor}` : 'none',
                      }}
                    />
                  </div>

                  <VectorPedalNode
                    block={block}
                    model={model}
                    isSelected={selectedBlockId === block.id}
                    hasAssign={blockAssigns.length > 0}
                    assignInfo={blockAssigns
                      .map((a) => `${a.source} → ${a.targetParam}`)
                      .join(', ')}
                    onSelect={() => {
                      onSelectBlock(block.id);
                      setInspectorOpen(true);
                    }}
                    onToggleStomp={() => handleToggleBlock(block.id)}
                    onParamChange={(key, val) => handleChangeParam(block.id, key, val)}
                    onRemoveFromChain={(e) => {
                      e.stopPropagation();
                      handleMoveToAvailable(block.id);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      onSelectBlock(block.id);
                      setAssignModalOpen(true);
                    }}
                  />
                </React.Fragment>
              );
            })}

            {/* Final Cable -> MAIN OUT & USB Audio Node */}
            <div className="flex items-center">
              <div
                className="w-2.5 h-1 rounded-full"
                style={{
                  backgroundColor: cableColor,
                  boxShadow: `0 0 6px ${cableColor}`,
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setTunerModalOpen(true)}
              className="flex flex-col items-center p-2 rounded-xl bg-slate-950/90 border border-cyan-500/40 hover:border-cyan-400 transition-all cursor-pointer"
            >
              <span className="px-1.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-400/50 text-[8px] font-bold uppercase mb-1.5">
                MAIN OUT
              </span>
              <div className="w-12 h-16 rounded-lg bg-slate-900 border border-slate-700 flex flex-col items-center justify-center p-1 text-center">
                <div className="w-5 h-5 rounded-full border-2 border-slate-400 flex items-center justify-center mb-1">
                  <div className="w-2 h-2 rounded-full bg-cyan-400" />
                </div>
                <span className="text-[7px] font-mono text-slate-300 leading-tight truncate w-full">
                  {patch.outputSelect}
                </span>
                <span className="text-[7px] font-mono text-amber-300 mt-0.5">
                  {patch.speakerType}
                </span>
              </div>
            </button>
          </div>

          {/* Bottom AVAILABLE Pedals Tray + Floating "You Asked" AI Tweak Callout */}
          <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                AVAILABLE OUTSIDE CHAIN ({availableBlocks.length}):
              </span>
              {availableBlocks.length === 0 ? (
                <span className="text-[11px] text-slate-500">
                  All 10 GT-1 blocks are in the active signal chain (hover any pedal & click × to set aside).
                </span>
              ) : (
                availableBlocks.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleRestoreFromAvailable(b.id)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-cyan-950 border border-slate-700 hover:border-cyan-400 text-[11px] font-mono text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>+ {b.shortLabel}</span>
                    <span className="text-slate-400">({b.selectedModel})</span>
                  </button>
                ))
              )}
            </div>

            {/* Floating "You asked" AI Result Badge matching ref-gt1000ai-3.png */}
            {lastAiCard && (
              <div className="px-4 py-2.5 rounded-xl bg-[#141821]/95 border border-slate-700 shadow-2xl flex flex-col gap-1.5 max-w-md">
                <div className="flex items-center justify-between gap-4 text-[11px] text-slate-400">
                  <span>You asked</span>
                  <button
                    type="button"
                    onClick={() => setAiModalOpen(true)}
                    className="text-cyan-400 hover:underline font-semibold"
                  >
                    Open AI History →
                  </button>
                </div>
                <div className="text-xs font-bold text-white">“{lastAiCard.prompt}”</div>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-bold uppercase">
                    {lastAiCard.mode}
                  </span>
                  {lastAiCard.changes.map((c, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold"
                    >
                      {c.label} {c.before}→{c.after}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM PARAMETER & AMP INSPECTOR PANEL (Slides away when toggled) */}
      {inspectorOpen && (
        <BottomInspectorPanel
          patch={patch}
          allPatches={patches}
          selectedBlockId={selectedBlockId}
          onToggleBlock={handleToggleBlock}
          onChangeModel={handleChangeModel}
          onChangeParam={handleChangeParam}
          onCopyBlockFromPatch={handleCopyBlockFromPatch}
          onQuickAssignParam={handleQuickAssignParam}
        />
      )}

      {/* MODALS */}
      <AIToneModal
        isOpen={aiModalOpen}
        initialMode={aiInitialMode}
        patch={patch}
        credits={credits}
        history={aiHistory}
        isLoading={isAiLoading}
        onClose={() => setAiModalOpen(false)}
        onSubmitPrompt={onRunAIPrompt}
        onRevertLastChange={onRevertPatch}
      />

      <LibrarianModal
        isOpen={librarianOpen}
        livesets={livesets}
        unitPatches={patches}
        activePatchId={patch.id}
        onClose={() => setLibrarianOpen(false)}
        onSelectPatchInEditor={(id) => onSelectPatch(id)}
        onImportTslPatches={onImportTsl}
        onCreateLivesetFromUnit={onCreateLiveset}
        onSendLivesetToUnit={onSendLivesetToUnit}
      />

      <AssignTableModal
        isOpen={assignModalOpen}
        patch={patch}
        onClose={() => setAssignModalOpen(false)}
        onUpdateAssigns={(newAssigns: AssignRow[]) => {
          const next = clonePatch(patch);
          next.assigns = newAssigns;
          onUpdatePatch(next);
        }}
      />

      <LevelVolumeModal
        isOpen={levelVolumeOpen}
        patches={patches}
        activePatchId={patch.id}
        onClose={() => setLevelVolumeOpen(false)}
        onApplyNormalizedLevels={(updates) => {
          const nextList = patches.map((p) => {
            const match = updates.find((u) => u.patchId === p.id);
            if (!match) return p;
            return {
              ...p,
              patchLevel: match.afterLevel,
              measuredLufs: match.afterLufs,
            };
          });
          onUpdateAllPatches(nextList);
        }}
      />

      <TunerAndOutputModal
        isOpen={tunerModalOpen}
        patch={patch}
        onClose={() => setTunerModalOpen(false)}
        onUpdateOutputSettings={(partial) => {
          const next = { ...clonePatch(patch), ...partial };
          onUpdatePatch(next);
        }}
      />
    </div>
  );
};
