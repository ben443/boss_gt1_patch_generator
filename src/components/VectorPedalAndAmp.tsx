import React, { useState } from 'react';
import {
  BLOCK_MODELS,
  BLOCK_PARAMETER_DEFS,
  type AmpPanelTheme,
  type AssignRow,
  type BlockId,
  type BlockState,
  type GT1Patch,
  type ModelDef,
  type ParameterDef,
} from '../utils/gt1Engine';

interface PedalNodeProps {
  block: BlockState;
  model: ModelDef;
  isSelected: boolean;
  hasAssign: boolean;
  assignInfo?: string;
  onSelect: () => void;
  onToggleStomp: (e: React.MouseEvent) => void;
  onParamChange: (key: string, val: number) => void;
  onRemoveFromChain: (e: React.MouseEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export const VectorPedalNode: React.FC<PedalNodeProps> = ({
  block,
  model,
  isSelected,
  hasAssign,
  assignInfo,
  onSelect,
  onToggleStomp,
  onParamChange,
  onRemoveFromChain,
  onContextMenu,
}) => {
  const [stompPressed, setStompPressed] = useState(false);

  const handleStomp = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStompPressed(true);
    setTimeout(() => setStompPressed(false), 160);
    onToggleStomp(e);
  };

  // 1. Expression / Wah / Volume Pedal with Live Vertical LED Meter
  if (model.visualStyle === 'wah-expression' || model.visualStyle === 'volume-pedal') {
    const posKey = block.id === 'PDL' ? 'POS' : 'LEVEL';
    const currentPos = block.params[posKey] ?? 100;

    return (
      <div
        onClick={onSelect}
        onContextMenu={onContextMenu}
        className={`group relative flex flex-col items-center select-none cursor-pointer transition-transform duration-150 ${
          isSelected ? 'scale-[1.03]' : 'hover:scale-[1.01]'
        }`}
      >
        {/* Top Block Tag */}
        <div
          className={`mb-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border transition-colors ${
            block.enabled
              ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.3)]'
              : 'bg-slate-900/90 border-slate-700 text-slate-400'
          }`}
        >
          {block.shortLabel}
        </div>

        <div className="flex items-center gap-1">
          {/* Expression Treadle Chassis */}
          <div
            className={`relative w-[52px] h-[126px] rounded-xl border-2 flex flex-col justify-between p-1.5 transition-all ${
              isSelected
                ? 'border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.25)]'
                : block.enabled
                  ? 'border-slate-500'
                  : 'border-slate-800 opacity-65'
            }`}
            style={{
              background:
                model.visualStyle === 'volume-pedal'
                  ? 'linear-gradient(180deg, #475569 0%, #1e293b 50%, #0f172a 100%)'
                  : 'linear-gradient(180deg, #27272a 0%, #18181b 60%, #09090b 100%)',
            }}
          >
            {/* Status LED */}
            <div className="flex items-center justify-between">
              <span
                className={`w-2 h-2 rounded-full transition-all ${
                  block.enabled
                    ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                    : 'bg-slate-700'
                }`}
                title={block.enabled ? 'Effect ON' : 'Effect OFF'}
              />
              {hasAssign && (
                <span
                  title={assignInfo || 'Controlled by CTL/EXP'}
                  className="text-[8px] font-mono px-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                >
                  ASG
                </span>
              )}
            </div>

            {/* Grip ridges */}
            <div className="flex flex-col gap-1 my-0.5 px-0.5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-1 rounded-full bg-black/50 border-t border-white/10" />
              ))}
            </div>

            {/* Vertical Label */}
            <div className="text-center">
              <div className="text-[8px] font-extrabold tracking-wider text-amber-400/90 uppercase truncate">
                {model.name}
              </div>
              <button
                type="button"
                onClick={handleStomp}
                aria-label={`Toggle ${block.label}`}
                className="mt-0.5 w-full py-0.5 rounded bg-black/60 hover:bg-black/80 text-[8px] font-mono text-slate-300 border border-white/10"
              >
                {block.enabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Interactive Vertical Position Meter (0-100%) */}
          <div
            className="flex flex-col items-center h-[126px] justify-between py-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-[8px] font-mono text-cyan-300 tabular-nums">100</span>
            <input
              type="range"
              aria-label={`${block.label} Position`}
              min={0}
              max={100}
              value={currentPos}
              onChange={(e) => onParamChange(posKey, Number(e.target.value))}
              className="h-[84px] w-1.5 accent-cyan-400 cursor-ns-resize [writing-mode:vertical-lr] [direction:rtl]"
            />
            <span className="text-[9px] font-mono font-bold text-cyan-400 tabular-nums">
              {currentPos}%
            </span>
          </div>
        </div>

        <span className="mt-1 text-[9px] font-semibold tracking-wider text-cyan-300/90 uppercase">
          {model.name}
        </span>
      </div>
    );
  }

  // 2. COSM Preamp Head in the Chain
  if (model.visualStyle === 'amp-head') {
    const gain = block.params.GAIN ?? 58;
    const mid = block.params.MIDDLE ?? 55;
    const treble = block.params.TREBLE ?? 52;
    const level = block.params.LEVEL ?? 70;

    return (
      <div
        onClick={onSelect}
        onContextMenu={onContextMenu}
        className={`group relative flex flex-col items-center select-none cursor-pointer transition-transform duration-150 ${
          isSelected ? 'scale-[1.03]' : 'hover:scale-[1.01]'
        }`}
      >
        {/* Top Block Tag */}
        <div
          className={`mb-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border transition-colors ${
            block.enabled
              ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.3)]'
              : 'bg-slate-900/90 border-slate-700 text-slate-400'
          }`}
        >
          {block.shortLabel}
        </div>

        {/* Amp Head Cabinet Box */}
        <div
          className={`relative w-[138px] h-[104px] rounded-xl border-2 p-2 flex flex-col justify-between transition-all ${
            isSelected
              ? 'border-cyan-400 shadow-[0_0_22px_rgba(34,211,238,0.28)]'
              : block.enabled
                ? 'border-emerald-500/60'
                : 'border-slate-800 opacity-60'
          }`}
          style={{
            background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
          }}
        >
          {/* Top Grill Cloth & Power Jewel */}
          <div className="flex items-center justify-between bg-black/75 rounded-md px-2 py-1 border border-white/10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleStomp}
                aria-label="Toggle Preamp Power"
                className={`w-2 h-2 rounded-full transition-all ${
                  block.enabled
                    ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                    : 'bg-slate-700'
                }`}
              />
              <span className="text-[9px] font-extrabold tracking-wider text-white uppercase truncate max-w-[82px]">
                {model.id}
              </span>
            </div>
            <span className="text-[8px] font-mono text-amber-300/90">COSM</span>
          </div>

          {/* Middle Mesh Texture */}
          <div
            className="h-6 rounded border border-white/5 flex items-center justify-center"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
              backgroundSize: '4px 4px',
              backgroundColor: '#090d16',
            }}
          >
            <span className="text-[8px] font-mono tracking-wider text-slate-400 uppercase truncate px-1">
              {model.inspiration.split(' ').slice(0, 3).join(' ')}
            </span>
          </div>

          {/* Bottom Gold Control Strip */}
          <div
            className="h-6 rounded px-1.5 flex items-center justify-between border border-amber-500/30"
            style={{
              background:
                model.ampTheme === 'gold-brit' || model.ampTheme === 'cream-tweed'
                  ? 'linear-gradient(90deg, #78350f 0%, #b45309 50%, #78350f 100%)'
                  : model.ampTheme === 'orange-crunch'
                    ? 'linear-gradient(90deg, #9a3412 0%, #ea580c 100%)'
                    : 'linear-gradient(90deg, #1e293b 0%, #334155 100%)',
            }}
          >
            {[
              { label: 'G', val: gain },
              { label: 'M', val: mid },
              { label: 'T', val: treble },
              { label: 'L', val: level },
            ].map((k) => (
              <div key={k.label} className="flex items-center gap-0.5">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-300 border border-black shadow-inner flex items-center justify-center">
                  <div className="w-0.5 h-1 bg-black rounded-full" />
                </div>
                <span className="text-[8px] font-mono text-white font-semibold tabular-nums">
                  {k.val}
                </span>
              </div>
            ))}
          </div>
        </div>

        <span className="mt-1 text-[9px] font-semibold tracking-wider text-cyan-300 uppercase">
          {model.id}
        </span>
      </div>
    );
  }

  // 3. Classic BOSS Compact / Tube Screamer / Boutique Stompbox Pedal
  const paramDefs = BLOCK_PARAMETER_DEFS[block.id].slice(0, 3);

  return (
    <div
      onClick={onSelect}
      onContextMenu={onContextMenu}
      className={`group relative flex flex-col items-center select-none cursor-pointer transition-transform duration-150 ${
        isSelected ? 'scale-[1.04]' : 'hover:scale-[1.02]'
      }`}
    >
      {/* Remove / Move to Available button on hover */}
      <button
        type="button"
        onClick={onRemoveFromChain}
        title="Move pedal to AVAILABLE tray"
        aria-label={`Move ${block.label} to Available tray`}
        className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute -top-1 -right-2 z-20 w-4 h-4 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-200 border border-slate-600 flex items-center justify-center text-[10px] transition-opacity"
      >
        ×
      </button>

      {/* Top Block Pill Label */}
      <div
        className={`mb-2 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase border transition-colors ${
          block.enabled
            ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.3)]'
            : 'bg-slate-900/90 border-slate-700 text-slate-400'
        }`}
      >
        {block.shortLabel}
      </div>

      {/* Compact Stompbox Body */}
      <div
        className={`relative w-[68px] h-[126px] rounded-xl p-1 flex flex-col justify-between border-2 shadow-lg transition-all ${
          isSelected
            ? 'border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
            : block.enabled
              ? 'border-white/30'
              : 'border-slate-800 opacity-60 saturate-50'
        }`}
        style={{ backgroundColor: model.bodyColor }}
      >
        {/* Top Recessed Knob Bay */}
        <div className="bg-black/25 rounded-lg p-1 border border-black/20">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[6px] font-mono uppercase tracking-wider text-white/80">
              CHK
            </span>
            <span
              className={`w-2 h-2 rounded-full transition-all ${
                block.enabled
                  ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                  : 'bg-red-950 border border-red-900/50'
              }`}
            />
            {hasAssign ? (
              <span
                title={assignInfo || 'Controlled by CTL/EXP'}
                className="text-[7px] font-mono px-0.5 rounded bg-black/60 text-cyan-300 border border-cyan-400/50"
              >
                CTL
              </span>
            ) : (
              <span className="w-1.5" />
            )}
          </div>

          {/* 3 Mini Knobs */}
          <div className="flex items-center justify-around gap-0.5 py-0.5">
            {paramDefs.map((p) => {
              const val = block.params[p.key] ?? p.defaultValue;
              const norm = (val - p.min) / Math.max(1, p.max - p.min);
              const deg = -135 + norm * 270;
              return (
                <div key={p.key} className="flex flex-col items-center">
                  <div
                    className="w-4 h-4 rounded-full bg-slate-900 border border-slate-500 shadow-inner flex items-center justify-center"
                    style={{ transform: `rotate(${deg}deg)` }}
                  >
                    <div className="w-0.5 h-1.5 bg-white rounded-full -translate-y-0.5" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Middle Model Name Plate */}
        <div
          className="px-1 py-0.5 text-center rounded"
          style={{
            backgroundColor: 'rgba(255,255,255,0.88)',
            color: '#0f172a',
          }}
        >
          <div className="text-[7px] font-black tracking-tight uppercase truncate">
            {model.name}
          </div>
        </div>

        {/* Bottom Hinged Stomp Lid / Footswitch */}
        <button
          type="button"
          onClick={handleStomp}
          aria-label={`Stomp ${block.label} ${block.enabled ? 'Off' : 'On'}`}
          className={`w-full h-[46px] rounded-lg bg-zinc-900 border-2 border-zinc-700 flex flex-col items-center justify-between p-1 transition-transform duration-100 ${
            stompPressed
              ? 'translate-y-1 scale-[0.96] bg-zinc-950'
              : 'hover:border-zinc-500'
          }`}
        >
          <div className="w-full h-2.5 rounded-sm bg-zinc-800/90 border border-zinc-700 flex items-center justify-center">
            <span className="text-[7px] font-black tracking-wider text-zinc-300">
              BOSS GT-1
            </span>
          </div>
          {model.visualStyle === 'tube-screamer' || model.visualStyle === 'boutique-box' ? (
            <div className="w-3.5 h-3.5 rounded-full bg-slate-300 border-2 border-slate-500 shadow" />
          ) : (
            <div className="w-full flex flex-col gap-0.5">
              <div className="h-0.5 w-full bg-zinc-700" />
              <div className="h-0.5 w-full bg-zinc-700" />
            </div>
          )}
        </button>
      </div>

      {/* Bottom Model Caption */}
      <span className="mt-1 text-[9px] font-semibold tracking-wider text-cyan-300/90 uppercase truncate max-w-[72px]">
        {model.id}
      </span>
    </div>
  );
};

interface RotaryKnobProps {
  param: ParameterDef;
  value: number;
  goldStyle?: boolean;
  onChange: (newVal: number) => void;
  onHoverHint: (hint: string | null, paramLabel?: string) => void;
  onAssignClick: (param: ParameterDef) => void;
}

export const InteractiveRotaryKnob: React.FC<RotaryKnobProps> = ({
  param,
  value,
  goldStyle = true,
  onChange,
  onHoverHint,
  onAssignClick,
}) => {
  const [editingNumber, setEditingNumber] = useState(false);
  const [tempInput, setTempInput] = useState(String(value));
  const [menuOpen, setMenuOpen] = useState(false);

  const norm = (value - param.min) / Math.max(1, param.max - param.min);
  const angle = -135 + norm * 270;

  const commitInput = () => {
    const parsed = Number(tempInput);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(param.min, Math.min(param.max, Math.round(parsed))));
    }
    setEditingNumber(false);
  };

  return (
    <div
      className="relative flex flex-col items-center select-none group"
      onMouseEnter={() =>
        onHoverHint(
          `${param.hint} (Range: ${param.min}${param.unit || ''} to ${param.max}${param.unit || ''}, Default: ${param.defaultValue}${param.unit || ''})`,
          param.label
        )
      }
      onMouseLeave={() => {
        onHoverHint(null);
        setMenuOpen(false);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuOpen((prev) => !prev);
      }}
    >
      {/* Top Parameter Label */}
      <span className="text-[10px] font-bold tracking-widest text-amber-100/80 uppercase mb-2 whitespace-nowrap">
        {param.label}
      </span>

      {/* Physical Dial Visual + Range Slider Overlay */}
      <div className="relative w-14 h-14 flex items-center justify-center">
        {/* Tick marks around dial */}
        <div className="absolute inset-0 rounded-full border border-amber-500/20" />

        {/* Brushed Metallic Knob Cap */}
        <div
          className="w-11 h-11 rounded-full shadow-[0_4px_10px_rgba(0,0,0,0.7)] border-2 flex items-center justify-center transition-transform duration-75"
          style={{
            transform: `rotate(${angle}deg)`,
            borderColor: goldStyle ? '#1e293b' : '#475569',
            background: goldStyle
              ? 'conic-gradient(from 180deg, #fde68a, #d97706, #fef3c7, #b45309, #fde68a)'
              : 'conic-gradient(from 180deg, #e2e8f0, #64748b, #f8fafc, #475569, #e2e8f0)',
          }}
        >
          <div className="w-1 h-4 bg-slate-950 rounded-full -translate-y-2.5 shadow" />
        </div>

        {/* Invisible accessible range slider for direct drag/keyboard control */}
        <input
          type="range"
          aria-label={param.label}
          min={param.min}
          max={param.max}
          step={param.step || 1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ns-resize"
        />
      </div>

      {/* Numeric Readout (Click to open exact value entry) */}
      {editingNumber ? (
        <input
          type="number"
          autoFocus
          value={tempInput}
          min={param.min}
          max={param.max}
          onChange={(e) => setTempInput(e.target.value)}
          onBlur={commitInput}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitInput();
            if (e.key === 'Escape') setEditingNumber(false);
          }}
          className="mt-1.5 w-14 px-1 py-0.5 text-center text-xs font-mono bg-slate-950 text-cyan-300 border border-cyan-400 rounded"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setTempInput(String(value));
            setEditingNumber(true);
          }}
          title="Click to type exact value, or right-click for quick actions"
          className="mt-1.5 px-2 py-0.5 rounded bg-black/50 hover:bg-black/80 border border-white/10 text-[11px] font-mono font-semibold text-amber-100 tabular-nums transition-colors"
        >
          {value > 0 && param.min < 0 ? `+${value}` : value}
          {param.unit || ''}
        </button>
      )}

      {/* Right-click Quick Menu */}
      {menuOpen && (
        <div className="absolute top-full mt-1 z-30 w-44 rounded-lg bg-slate-900 border border-slate-700 shadow-xl p-1 text-left text-xs">
          <button
            type="button"
            onClick={() => {
              onChange(param.defaultValue);
              setMenuOpen(false);
            }}
            className="w-full px-2.5 py-1.5 text-left rounded hover:bg-slate-800 text-slate-200 flex items-center justify-between"
          >
            <span>Reset to default</span>
            <span className="font-mono text-slate-400">{param.defaultValue}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTempInput(String(value));
              setEditingNumber(true);
              setMenuOpen(false);
            }}
            className="w-full px-2.5 py-1.5 text-left rounded hover:bg-slate-800 text-slate-200"
          >
            Type exact value…
          </button>
          <button
            type="button"
            onClick={() => {
              onAssignClick(param);
              setMenuOpen(false);
            }}
            className="w-full px-2.5 py-1.5 text-left rounded hover:bg-cyan-950 text-cyan-300 font-medium"
          >
            Assign to CTL1 / EXP1
          </button>
        </div>
      )}
    </div>
  );
};

interface BottomAmpPanelProps {
  patch: GT1Patch;
  allPatches: GT1Patch[];
  selectedBlockId: BlockId;
  onToggleBlock: (blockId: BlockId) => void;
  onChangeModel: (blockId: BlockId, modelId: string) => void;
  onChangeParam: (blockId: BlockId, key: string, value: number) => void;
  onCopyBlockFromPatch: (sourcePatchId: string, blockId: BlockId) => void;
  onQuickAssignParam: (blockId: BlockId, param: ParameterDef) => void;
}

export const BottomInspectorPanel: React.FC<BottomAmpPanelProps> = ({
  patch,
  allPatches,
  selectedBlockId,
  onToggleBlock,
  onChangeModel,
  onChangeParam,
  onCopyBlockFromPatch,
  onQuickAssignParam,
}) => {
  const [hoverHint, setHoverHint] = useState<{ label?: string; text: string } | null>(null);
  const [copyMenuOpen, setCopyMenuOpen] = useState(false);

  const block = patch.blocks[selectedBlockId];
  const models = BLOCK_MODELS[selectedBlockId];
  const currentModel = models.find((m) => m.id === block.selectedModel) || models[0];
  const paramDefs = BLOCK_PARAMETER_DEFS[selectedBlockId];

  const getPanelBackground = (theme?: AmpPanelTheme) => {
    switch (theme) {
      case 'gold-brit':
        return 'linear-gradient(180deg, #451a03 0%, #1c1917 45%, #0c0a09 100%)';
      case 'cream-tweed':
        return 'linear-gradient(180deg, #713f12 0%, #292524 50%, #0c0a09 100%)';
      case 'orange-crunch':
        return 'linear-gradient(180deg, #7c2d12 0%, #1c1917 50%, #09090b 100%)';
      case 'silver-jc':
        return 'linear-gradient(180deg, #334155 0%, #0f172a 55%, #020617 100%)';
      case 'recti-metal':
        return 'linear-gradient(180deg, #27272a 0%, #09090b 60%, #000000 100%)';
      default:
        return 'linear-gradient(180deg, #1e293b 0%, #0f172a 45%, #090d16 100%)';
    }
  };

  return (
    <div className="border-t border-slate-800 bg-[#0d111a] text-slate-100 transition-all">
      {/* Olive / Slate Header Bar matching Editor GT1000-AI */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-[#3d4724] border-b border-amber-500/20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleBlock(selectedBlockId)}
            aria-label={`Toggle ${block.label} On/Off`}
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
              block.enabled
                ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.6)]'
                : 'bg-slate-800 text-slate-400 border border-slate-600'
            }`}
          >
            ⏻
          </button>
          <span className="text-xs font-extrabold tracking-wider uppercase text-amber-100">
            {selectedBlockId === 'PREAMP' ? 'COSM PREAMP 1' : block.label}
          </span>
        </div>

        {/* Right Actions: COPY FROM ANOTHER PATCH & STOMPBOX preset */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCopyMenuOpen((prev) => !prev)}
            className="px-3 py-1 rounded-full bg-emerald-600/80 hover:bg-emerald-500 text-[10px] font-bold tracking-wider uppercase text-white transition-colors whitespace-nowrap"
          >
            COPY FROM ANOTHER PATCH
          </button>

          {copyMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 z-30 w-64 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
                Copy {block.label} settings from:
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-800">
                {allPatches
                  .filter((p) => p.id !== patch.id)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onCopyBlockFromPatch(p.id, selectedBlockId);
                        setCopyMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-1.5 text-left text-xs hover:bg-slate-800 flex items-center justify-between rounded"
                    >
                      <span className="font-mono text-cyan-400">{p.number}</span>
                      <span className="font-semibold text-slate-200 truncate mx-2">
                        {p.name}
                      </span>
                      <span className="text-[10px] font-mono text-amber-300">
                        {p.blocks[selectedBlockId].selectedModel}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Model Selector & Real-World Gear Inspiration Row */}
      <div className="px-5 py-3 bg-[#151922] border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="gt1-model-select"
            className="text-[11px] font-bold uppercase tracking-wider text-slate-400"
          >
            TYPE
          </label>
          <select
            id="gt1-model-select"
            value={block.selectedModel}
            onChange={(e) => onChangeModel(selectedBlockId, e.target.value)}
            className="bg-slate-950 text-slate-100 text-xs font-bold tracking-wide px-3.5 py-1.5 rounded-lg border border-cyan-500/50 focus:outline-none focus:border-cyan-400"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — ({m.inspiration})
              </option>
            ))}
          </select>

          <div className="text-xs text-slate-300 flex items-center gap-1.5">
            <span className="text-slate-400">Inspiration:</span>
            <span className="font-semibold text-cyan-300">{currentModel.inspiration}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-slate-400">Played by:</span>
            <span className="text-amber-300/90 font-medium">
              {currentModel.artists.join(', ')}
            </span>
          </div>
        </div>

        {/* Live Parameter Hover Hint Banner */}
        <div className="text-xs text-slate-300 lg:text-right">
          {hoverHint ? (
            <span className="text-cyan-300 font-medium">
              <strong className="text-white">{hoverHint.label}:</strong> {hoverHint.text}
            </span>
          ) : (
            <span className="text-slate-400">{currentModel.description}</span>
          )}
        </div>
      </div>

      {/* Skeuomorphic Amp / Effect Faceplate with Rotary Knobs */}
      <div
        className="px-6 py-5 flex flex-wrap items-center justify-between gap-6 border-t border-white/5"
        style={{
          background: getPanelBackground(currentModel.ampTheme),
        }}
      >
        {/* Left Power Switch & Model Badging */}
        <div className="flex items-center gap-4 min-w-[180px]">
          <button
            type="button"
            onClick={() => onToggleBlock(selectedBlockId)}
            className="flex flex-col items-center gap-1 px-2.5 py-2 rounded-lg bg-black/50 border border-white/10 hover:border-white/25"
          >
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-slate-400">ON</span>
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  block.enabled
                    ? 'bg-red-500 shadow-[0_0_10px_#ef4444]'
                    : 'bg-slate-800'
                }`}
              />
            </div>
            <div className="w-3 h-5 rounded bg-zinc-800 border border-zinc-600 flex items-center justify-center">
              <div
                className={`w-2 h-2 rounded-xs bg-zinc-300 transition-transform ${
                  block.enabled ? '-translate-y-1' : 'translate-y-1'
                }`}
              />
            </div>
            <span className="text-[9px] font-mono text-slate-500">OFF</span>
          </button>

          <div>
            <div className="text-lg font-black tracking-wider text-amber-300 uppercase">
              {currentModel.id}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
              {selectedBlockId === 'PREAMP' ? 'BOSS GT-1 COSM PREAMP' : `GT-1 ${block.label}`}
            </div>
          </div>
        </div>

        {/* Center Rotary Knobs */}
        <div className="flex flex-wrap items-center justify-center gap-6 flex-1">
          {paramDefs.map((param) => (
            <InteractiveRotaryKnob
              key={param.key}
              param={param}
              value={block.params[param.key] ?? param.defaultValue}
              goldStyle={selectedBlockId === 'PREAMP' || selectedBlockId === 'OD_DS'}
              onChange={(val) => onChangeParam(selectedBlockId, param.key, val)}
              onHoverHint={(text, label) =>
                setHoverHint(text ? { label, text } : null)
              }
              onAssignClick={(p) => onQuickAssignParam(selectedBlockId, p)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
