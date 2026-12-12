export type BlockId =
  | 'PDL'
  | 'FX1'
  | 'OD_DS'
  | 'PREAMP'
  | 'NS'
  | 'FV'
  | 'EQ'
  | 'FX2'
  | 'DELAY'
  | 'REVERB';

export type PedalVisualStyle =
  | 'wah-expression'
  | 'boss-compact'
  | 'tube-screamer'
  | 'amp-head'
  | 'volume-pedal'
  | 'boutique-box';

export type AmpPanelTheme =
  | 'boss-mdp'
  | 'gold-brit'
  | 'cream-tweed'
  | 'orange-crunch'
  | 'silver-jc'
  | 'recti-metal';

export interface ParameterDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue: number;
  hint: string;
}

export interface ModelDef {
  id: string;
  name: string;
  inspiration: string;
  description: string;
  artists: string[];
  visualStyle: PedalVisualStyle;
  ampTheme?: AmpPanelTheme;
  bodyColor: string;
  accentColor: string;
  labelColor?: string;
}

export interface BlockState {
  id: BlockId;
  label: string;
  shortLabel: string;
  enabled: boolean;
  inChain: boolean;
  selectedModel: string;
  params: Record<string, number>;
}

export type AssignLedColor =
  | 'RED'
  | 'BLUE'
  | 'LIGHT BLUE'
  | 'GREEN'
  | 'YELLOW'
  | 'WHITE'
  | 'PURPLE';

export interface AssignRow {
  id: string;
  enabled: boolean;
  source: 'CTL1' | 'EXP1' | 'EXP1 SW';
  mode: 'TOGGLE' | 'MOMENT';
  targetBlock: BlockId;
  targetParam: string;
  min: number;
  max: number;
  ledColor: AssignLedColor;
}

export interface KnobAssignment {
  knob1: { block: BlockId; param: string; label: string };
  knob2: { block: BlockId; param: string; label: string };
  knob3: { block: BlockId; param: string; label: string };
}

export interface HowToUseGuide {
  summary: string;
  sections: { title: string; detail: string }[];
  mixTip: string;
}

export type OutputSelectType =
  | 'JC-120 RETURN'
  | 'SMALL AMP'
  | 'COMBO AMP'
  | 'STACK AMP'
  | 'LINE/PHONES';

export interface GT1Patch {
  id: string;
  number: string;
  name: string;
  category: 'ROCK' | 'BLUES' | 'METAL' | 'CLEAN' | 'AMBIENT' | 'FUNK' | 'LEAD';
  patchLevel: number;
  bpm: number;
  outputSelect: OutputSelectType;
  speakerType: 'ORIG' | '1x8"' | '1x10"' | '1x12"' | '2x12"' | '4x10"' | '4x12"' | '8x12"';
  micType: 'DYN57' | 'DYN421' | 'CND451' | 'CND87' | 'FLAT';
  micDistance: 'ON MIC' | 'OFF MIC';
  micPosition: 'CENTER' | '1cm' | '2cm' | '3cm' | '5cm' | '7cm' | '10cm';
  chainOrder: BlockId[];
  blocks: Record<BlockId, BlockState>;
  assigns: AssignRow[];
  knobSetting: KnobAssignment;
  howToUse: HowToUseGuide;
  measuredLufs: number;
}

export type AIRequestMode = 'auto' | 'new' | 'tweak' | 'analysis' | 'how_to_use';

export interface AIChangeDiff {
  label: string;
  before: string;
  after: string;
}

export interface AIHistoryItem {
  id: string;
  timestamp: string;
  patchId: string;
  patchName: string;
  mode: AIRequestMode;
  prompt: string;
  summary: string;
  changes: AIChangeDiff[];
  playingAdvice?: string;
}

export interface LivesetCollection {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  patches: GT1Patch[];
}

export const DEFAULT_CHAIN_ORDER: BlockId[] = [
  'PDL',
  'FX1',
  'OD_DS',
  'PREAMP',
  'NS',
  'FV',
  'EQ',
  'FX2',
  'DELAY',
  'REVERB',
];

export const BLOCK_PARAMETER_DEFS: Record<BlockId, ParameterDef[]> = {
  PDL: [
    {
      key: 'POS',
      label: 'PEDAL POS',
      min: 0,
      max: 100,
      unit: '%',
      defaultValue: 100,
      hint: 'Sets the current heel-to-toe position of the expression pedal (0% = heel down, 100% = toe down). Can be parked mid-travel for cocked wah tones.',
    },
    {
      key: 'MIN',
      label: 'PEDAL MIN',
      min: 0,
      max: 100,
      unit: '%',
      defaultValue: 0,
      hint: 'Determines the filter sweep depth when the expression pedal is fully at the heel (minimum) position.',
    },
    {
      key: 'MAX',
      label: 'PEDAL MAX',
      min: 0,
      max: 100,
      unit: '%',
      defaultValue: 100,
      hint: 'Determines the filter sweep maximum when the expression pedal is pressed all the way to the toe.',
    },
    {
      key: 'FX_LVL',
      label: 'EFFECT LEVEL',
      min: 0,
      max: 100,
      defaultValue: 100,
      hint: 'Adjusts the volume of the wah or pedal bend effect signal.',
    },
    {
      key: 'DIR_MIX',
      label: 'DIRECT MIX',
      min: 0,
      max: 100,
      defaultValue: 0,
      hint: 'Blends the dry, un-filtered guitar signal alongside the wah filter.',
    },
  ],
  FX1: [
    {
      key: 'SUSTAIN',
      label: 'SUSTAIN / SENS',
      min: 0,
      max: 100,
      defaultValue: 55,
      hint: 'Adjusts the compression sustain range or effect sensitivity.',
    },
    {
      key: 'ATTACK',
      label: 'ATTACK / RATE',
      min: 0,
      max: 100,
      defaultValue: 48,
      hint: 'Controls pick attack snap on compressors or modulation speed on phasers/flangers.',
    },
    {
      key: 'TONE',
      label: 'TONE / DEPTH',
      min: -50,
      max: 50,
      defaultValue: 0,
      hint: 'Shapes brightness or modulation sweep depth.',
    },
    {
      key: 'LEVEL',
      label: 'LEVEL',
      min: 0,
      max: 100,
      defaultValue: 60,
      hint: 'Sets the output volume of the FX1 block.',
    },
  ],
  OD_DS: [
    {
      key: 'DRIVE',
      label: 'DRIVE',
      min: 0,
      max: 100,
      defaultValue: 45,
      hint: 'Controls the amount of overdrive saturation or distortion clipping.',
    },
    {
      key: 'BOTTOM',
      label: 'BOTTOM',
      min: -50,
      max: 50,
      defaultValue: 0,
      hint: 'Adjusts the low-frequency body and warmth of the overdrive pedal.',
    },
    {
      key: 'TONE',
      label: 'TONE',
      min: -50,
      max: 50,
      defaultValue: 6,
      hint: 'Shapes the high-frequency contour of the pedal. Lower values smooth out harshness.',
    },
    {
      key: 'LEVEL',
      label: 'EFFECT LEVEL',
      min: 0,
      max: 100,
      defaultValue: 65,
      hint: 'Sets the output level of the overdrive block hitting the preamp input.',
    },
    {
      key: 'SOLO_LVL',
      label: 'SOLO LEVEL',
      min: 0,
      max: 100,
      defaultValue: 50,
      hint: 'Volume boost applied when the OD/DS Solo Switch is engaged.',
    },
  ],
  PREAMP: [
    {
      key: 'GAIN',
      label: 'GAIN',
      min: 0,
      max: 120,
      defaultValue: 58,
      hint: 'Adjusts preamp tube saturation and distortion. Combine with GAIN SW for low/mid/high structure.',
    },
    {
      key: 'T_COMP',
      label: 'T-COMP',
      min: -10,
      max: 10,
      defaultValue: 0,
      hint: 'Tube Compression (SAG simulation). Positive values add vintage power-tube compression and bloom.',
    },
    {
      key: 'BASS',
      label: 'BASS',
      min: 0,
      max: 100,
      defaultValue: 50,
      hint: 'Adjusts the low-frequency tone stack response of the preamp.',
    },
    {
      key: 'MIDDLE',
      label: 'MIDDLE',
      min: 0,
      max: 100,
      defaultValue: 55,
      hint: 'Adjusts the midrange punch. Crucial for cutting through a live band mix.',
    },
    {
      key: 'TREBLE',
      label: 'TREBLE',
      min: 0,
      max: 100,
      defaultValue: 52,
      hint: 'Adjusts the upper-mid and high-frequency bite of the amp.',
    },
    {
      key: 'PRESENCE',
      label: 'PRESENCE',
      min: 0,
      max: 100,
      defaultValue: 40,
      hint: 'Power-amp ultra-high frequency damping control. Adds air and sparkle.',
    },
    {
      key: 'LEVEL',
      label: 'LEVEL',
      min: 0,
      max: 100,
      defaultValue: 68,
      hint: 'Controls the overall volume of the COSM Preamp block without altering gain.',
    },
    {
      key: 'BRIGHT',
      label: 'BRIGHT SW',
      min: 0,
      max: 1,
      defaultValue: 0,
      hint: 'Engages the high-frequency bright capacitor across the preamp volume pot.',
    },
    {
      key: 'SOLO_LVL',
      label: 'SOLO LEVEL',
      min: 0,
      max: 100,
      defaultValue: 55,
      hint: 'Boost level when the Preamp SOLO SW is triggered via CTL1.',
    },
  ],
  NS: [
    {
      key: 'THRESHOLD',
      label: 'THRESHOLD',
      min: 0,
      max: 100,
      defaultValue: 38,
      hint: 'Sets the noise level at which the gate closes. Set just high enough to mute idle hum without cutting sustain.',
    },
    {
      key: 'RELEASE',
      label: 'RELEASE',
      min: 0,
      max: 100,
      defaultValue: 30,
      hint: 'Determines how smoothly the noise suppressor fades out after you stop playing.',
    },
  ],
  FV: [
    {
      key: 'LEVEL',
      label: 'FOOT VOLUME',
      min: 0,
      max: 100,
      unit: '%',
      defaultValue: 100,
      hint: 'Current volume pedal position in the signal chain.',
    },
    {
      key: 'MIN',
      label: 'VOLUME MIN',
      min: 0,
      max: 100,
      unit: '%',
      defaultValue: 0,
      hint: 'Minimum volume when the expression pedal is rocked back to the heel (set to 70% for rhythm/lead toggle).',
    },
  ],
  EQ: [
    {
      key: 'LOW_GAIN',
      label: 'LOW GAIN',
      min: -20,
      max: 20,
      unit: 'dB',
      defaultValue: 0,
      hint: 'Boosts or cuts low shelving frequencies around 100 Hz.',
    },
    {
      key: 'LOW_MID_GAIN',
      label: 'LO-MID GAIN',
      min: -20,
      max: 20,
      unit: 'dB',
      defaultValue: 1,
      hint: 'Boosts or cuts warmth and body in the 250 Hz – 800 Hz band.',
    },
    {
      key: 'HIGH_MID_GAIN',
      label: 'HI-MID GAIN',
      min: -20,
      max: 20,
      unit: 'dB',
      defaultValue: 2,
      hint: 'Controls presence and solo definition in the 1 kHz – 3.15 kHz band.',
    },
    {
      key: 'HIGH_GAIN',
      label: 'HIGH GAIN',
      min: -20,
      max: 20,
      unit: 'dB',
      defaultValue: 0,
      hint: 'Boosts or cuts high shelving frequencies above 4 kHz.',
    },
    {
      key: 'HIGH_CUT',
      label: 'HIGH CUT',
      min: 0,
      max: 100,
      defaultValue: 85,
      hint: 'Rolls off harsh top-end fizz (100 = FLAT, lower values roll off down to 4 kHz).',
    },
    {
      key: 'LEVEL',
      label: 'EQ LEVEL',
      min: -20,
      max: 20,
      unit: 'dB',
      defaultValue: 0,
      hint: 'Overall output gain compensation for the Equalizer block.',
    },
  ],
  FX2: [
    {
      key: 'RATE',
      label: 'RATE',
      min: 0,
      max: 100,
      defaultValue: 40,
      hint: 'Sets the modulation speed of the chorus, flanger, tremolo, or rotary effect.',
    },
    {
      key: 'DEPTH',
      label: 'DEPTH',
      min: 0,
      max: 100,
      defaultValue: 55,
      hint: 'Controls the width and intensity of the modulation sweep.',
    },
    {
      key: 'FX_LVL',
      label: 'EFFECT LEVEL',
      min: 0,
      max: 100,
      defaultValue: 65,
      hint: 'Balances the modulated signal with the dry path.',
    },
  ],
  DELAY: [
    {
      key: 'TIME',
      label: 'DELAY TIME',
      min: 1,
      max: 2000,
      unit: 'ms',
      defaultValue: 380,
      hint: 'Sets the delay repeat time in milliseconds (1 ms to 2000 ms on the BOSS GT-1).',
    },
    {
      key: 'FEEDBACK',
      label: 'FEEDBACK',
      min: 0,
      max: 100,
      unit: '%',
      defaultValue: 28,
      hint: 'Controls the number of echo repeats before fading out.',
    },
    {
      key: 'HIGH_CUT',
      label: 'HIGH CUT',
      min: 0,
      max: 100,
      defaultValue: 65,
      hint: 'Darkens the echo repeats so they sit warmly behind your dry guitar notes.',
    },
    {
      key: 'FX_LVL',
      label: 'EFFECT LEVEL',
      min: 0,
      max: 120,
      defaultValue: 30,
      hint: 'Sets the volume of the delayed repeats. Lower this for subtle depth, raise for ambient leads.',
    },
  ],
  REVERB: [
    {
      key: 'TIME',
      label: 'REVERB TIME',
      min: 1,
      max: 100,
      defaultValue: 32,
      hint: 'Adjusts the decay length of the room, plate, spring, or hall reverberation (0.1s to 10.0s).',
    },
    {
      key: 'PRE_DLY',
      label: 'PRE DELAY',
      min: 0,
      max: 200,
      unit: 'ms',
      defaultValue: 18,
      hint: 'Separates your initial pick attack from the onset of reverb wash for cleaner articulation.',
    },
    {
      key: 'HIGH_CUT',
      label: 'HIGH CUT',
      min: 0,
      max: 100,
      defaultValue: 70,
      hint: 'Dampens high frequencies in the reverb tail for a natural acoustic space.',
    },
    {
      key: 'FX_LVL',
      label: 'EFFECT LEVEL',
      min: 0,
      max: 100,
      defaultValue: 26,
      hint: 'Controls the wet mix of the reverb tail.',
    },
  ],
};

export const BLOCK_MODELS: Record<BlockId, ModelDef[]> = {
  PDL: [
    {
      id: 'CRY WAH',
      name: 'CRY WAH',
      inspiration: 'Dunlop Cry Baby GCB95',
      description: 'Classic vocal sweep wah from the late 60s and 70s. Famous for expressive rock leads and parked mid-filter riffs.',
      artists: ['Mark Knopfler', 'Jimi Hendrix', 'Slash'],
      visualStyle: 'wah-expression',
      bodyColor: '#1e293b',
      accentColor: '#38bdf8',
    },
    {
      id: 'VO WAH',
      name: 'VO WAH',
      inspiration: 'VOX V846 Clyde McCoy Wah',
      description: 'Throaty, vintage British wah with a sweeter top-end and wide vocal resonance.',
      artists: ['Eric Clapton', 'Jimmy Page'],
      visualStyle: 'wah-expression',
      bodyColor: '#27272a',
      accentColor: '#eab308',
    },
    {
      id: 'FAT WAH',
      name: 'FAT WAH',
      inspiration: 'BOSS PW-10 Custom Fat Contour',
      description: 'Thickened low-mid contour that retains weight on high-gain solos without sounding thin.',
      artists: ['Jerry Cantrell', 'Zakk Wylde'],
      visualStyle: 'wah-expression',
      bodyColor: '#18181b',
      accentColor: '#f97316',
    },
    {
      id: 'PEDAL BEND',
      name: 'PEDAL BEND',
      inspiration: 'DigiTech Whammy Pitch Pedal',
      description: 'Real-time pitch shifting up or down up to 2 octaves controlled directly by the expression pedal.',
      artists: ['Tom Morello', 'Jack White', 'David Gilmour'],
      visualStyle: 'wah-expression',
      bodyColor: '#991b1b',
      accentColor: '#f87171',
    },
  ],
  FX1: [
    {
      id: 'BOSS COMP',
      name: 'BOSS COMP',
      inspiration: 'BOSS CS-3 Compression Sustainer',
      description: 'Punchy, percussive compression that evens out pick attack and adds singing sustain to clean and lead lines.',
      artists: ['David Gilmour', 'Nile Rodgers', 'Andy Summers'],
      visualStyle: 'boss-compact',
      bodyColor: '#0284c7',
      accentColor: '#e0f2fe',
    },
    {
      id: 'PHASER 90',
      name: 'PHASER',
      inspiration: 'MXR Phase 90 Script Logo',
      description: 'Warm 4-stage analog phase shifting that adds swirling jet movement to rhythm chords and tapped solos.',
      artists: ['Eddie Van Halen', 'David Gilmour'],
      visualStyle: 'boutique-box',
      bodyColor: '#ea580c',
      accentColor: '#ffedd5',
    },
    {
      id: 'T.WAH',
      name: 'TOUCH WAH',
      inspiration: 'BOSS AW-3 Dynamic Auto Wah',
      description: 'Envelope filter that sweeps automatically based on how hard you pick the strings.',
      artists: ['John Mayer', 'Jerry Garcia', 'Flea'],
      visualStyle: 'boss-compact',
      bodyColor: '#7c3aed',
      accentColor: '#ede9fe',
    },
    {
      id: 'SLOW GEAR',
      name: 'SLOW GEAR',
      inspiration: 'BOSS SG-1 Slow Gear',
      description: 'Removes the initial pick attack to create violin-like volume swells automatically.',
      artists: ['The Edge', 'Bill Frisell'],
      visualStyle: 'boss-compact',
      bodyColor: '#1e293b',
      accentColor: '#f8fafc',
    },
  ],
  OD_DS: [
    {
      id: 'BLUES OD',
      name: 'BLUES OD',
      inspiration: 'BOSS BD-2 Blues Driver',
      description: 'Tube-like crunch that responds dynamically to your guitar volume knob and picking touch.',
      artists: ['John Mayer', 'Billy Gibbons', 'Prince'],
      visualStyle: 'boss-compact',
      bodyColor: '#1d4ed8',
      accentColor: '#facc15',
    },
    {
      id: 'T-SCREAM',
      name: 'T-SCREAM',
      inspiration: 'Ibanez TS-808 Tube Screamer',
      description: 'Forward mids and smooth asymmetrical saturation that cuts through the mix or tightens a high-gain amp.',
      artists: ['Stevie Ray Vaughan', 'John Mayer', 'Kirk Hammett'],
      visualStyle: 'tube-screamer',
      bodyColor: '#16a34a',
      accentColor: '#dcfce7',
    },
    {
      id: 'OD-1',
      name: 'OD-1 OVERDRIVE',
      inspiration: 'BOSS OD-1 OverDrive (1977)',
      description: 'The world’s first compact overdrive pedal. Warm, focused mid-boost perfect in front of a British stack.',
      artists: ['Jeff Beck', 'Richie Sambora'],
      visualStyle: 'boss-compact',
      bodyColor: '#eab308',
      accentColor: '#1e293b',
    },
    {
      id: 'DISTORTION',
      name: 'DISTORTION',
      inspiration: 'BOSS DS-1 Distortion',
      description: 'Hard-clipping edge with scooped mids and biting harmonics that defined 80s and 90s rock.',
      artists: ['Kurt Cobain', 'Joe Satriani', 'Steve Vai'],
      visualStyle: 'boss-compact',
      bodyColor: '#f97316',
      accentColor: '#18181b',
    },
    {
      id: 'MUFF FUZZ',
      name: 'OCT / MUFF FUZZ',
      inspiration: 'Electro-Harmonix Big Muff Pi',
      description: 'Thick, violin-like sustain with massive low end and singing harmonic overtones.',
      artists: ['David Gilmour', 'Billy Corgan', 'Jack White'],
      visualStyle: 'boutique-box',
      bodyColor: '#cbd5e1',
      accentColor: '#dc2626',
    },
  ],
  PREAMP: [
    {
      id: 'X-CRUNCH',
      name: 'X-CRUNCH',
      inspiration: 'BOSS Original MDP Crunch Preamp',
      description: 'BOSS original crunch with Multi-Dimensional Processing (MDP) that delivers clear note separation even on full 6-string chords.',
      artists: ['Modern Studio Session', 'Arena Rock'],
      visualStyle: 'amp-head',
      ampTheme: 'boss-mdp',
      bodyColor: '#1e293b',
      accentColor: '#38bdf8',
    },
    {
      id: 'BRIT STACK',
      name: 'MS1959 I+II (BRIT STACK)',
      inspiration: 'Marshall 1959 Super Lead 100W Plexi',
      description: 'The legendary late-60s British Plexi stack with jumped channels: open crunch, woody bark, and bold midrange.',
      artists: ['Jimi Hendrix', 'Eddie Van Halen', 'Mark Knopfler', 'Angus Young'],
      visualStyle: 'amp-head',
      ampTheme: 'gold-brit',
      bodyColor: '#78350f',
      accentColor: '#fbbf24',
    },
    {
      id: 'TWEED',
      name: 'TWEED COMBO',
      inspiration: 'Fender ’59 Bassman 4x10 Combo',
      description: 'Warm, touch-sensitive American tweed combo with rich low-mids and organic power-tube breakup.',
      artists: ['Stevie Ray Vaughan', 'Buddy Guy', 'Mike Campbell'],
      visualStyle: 'amp-head',
      ampTheme: 'cream-tweed',
      bodyColor: '#b45309',
      accentColor: '#fef3c7',
    },
    {
      id: 'JC-120',
      name: 'JC-120 CLEAN',
      inspiration: 'Roland JC-120 Jazz Chorus',
      description: 'Crystal-clear solid-state stereo clean preamp with glassy headroom and unmatched pedal-platform accuracy.',
      artists: ['Andy Summers', 'Johnny Marr', 'James Hetfield (Cleans)'],
      visualStyle: 'amp-head',
      ampTheme: 'silver-jc',
      bodyColor: '#334155',
      accentColor: '#cbd5e1',
    },
    {
      id: 'R-FIER MODERN',
      name: 'R-FIER MODERN',
      inspiration: 'MESA/Boogie Dual Rectifier Channel 3',
      description: 'High-gain modern metal monster with aggressive low-end punch and searing harmonic saturation.',
      artists: ['Metallica', 'John Petrucci', 'Tool'],
      visualStyle: 'amp-head',
      ampTheme: 'recti-metal',
      bodyColor: '#18181b',
      accentColor: '#94a3b8',
    },
    {
      id: 'ORNG ROCK',
      name: 'ORNG ROCK',
      inspiration: 'Orange Rockerverb 100 MKIII',
      description: 'Thick, chewy British high-gain saturation with unmistakable midrange roar.',
      artists: ['Jim Root', 'Mastodon', 'Jimmy Page'],
      visualStyle: 'amp-head',
      ampTheme: 'orange-crunch',
      bodyColor: '#c2410c',
      accentColor: '#fed7aa',
    },
  ],
  NS: [
    {
      id: 'NS-2 GATE',
      name: 'NOISE SUPPRESSOR',
      inspiration: 'BOSS NS-2 Noise Suppressor',
      description: 'Eliminates 60-cycle pickup hum and high-gain preamp hiss while preserving natural guitar decay.',
      artists: ['Studio Standard', 'High-Gain Touring Rigs'],
      visualStyle: 'boss-compact',
      bodyColor: '#f1f5f9',
      accentColor: '#0f172a',
    },
  ],
  FV: [
    {
      id: 'FOOT VOL',
      name: 'FOOT VOLUME',
      inspiration: 'BOSS FV-500H Volume Pedal',
      description: 'Precision logarithmic volume sweep placed post-preamp for master level control or ambient swells.',
      artists: ['Steve Lukather', 'Ambient Guitarists'],
      visualStyle: 'volume-pedal',
      bodyColor: '#334155',
      accentColor: '#94a3b8',
    },
  ],
  EQ: [
    {
      id: 'PARAMETRIC',
      name: 'PARAMETRIC EQ',
      inspiration: 'BOSS PQ-4 Parametric Equalizer',
      description: 'Surgical 4-band studio equalizer with High/Low shelving and sweepable midrange filters.',
      artists: ['David Gilmour', 'Dimebag Darrell'],
      visualStyle: 'boss-compact',
      bodyColor: '#e2e8f0',
      accentColor: '#334155',
    },
    {
      id: 'GRAPHIC',
      name: 'GRAPHIC 7-BAND',
      inspiration: 'BOSS GE-7 Equalizer',
      description: 'Classic 7-band graphic EQ pedal ideal for mid-boosting solos or sculpting V-curve metal rhythm tones.',
      artists: ['Slash', 'Tom Morello', 'Billy Gibbons'],
      visualStyle: 'boss-compact',
      bodyColor: '#cbd5e1',
      accentColor: '#1e293b',
    },
  ],
  FX2: [
    {
      id: 'STEREO CHORUS',
      name: 'CHORUS',
      inspiration: 'BOSS CE-2W / CE-1 Chorus Ensemble',
      description: 'Lush, dimensional analog bucket-brigade chorus that widens cleans and 80s rock leads.',
      artists: ['Andy Summers', 'Alex Lifeson', 'Prince'],
      visualStyle: 'boss-compact',
      bodyColor: '#38bdf8',
      accentColor: '#0f172a',
    },
    {
      id: 'FLANGER',
      name: 'FLANGER',
      inspiration: 'BOSS BF-3 Flanger',
      description: 'Metallic jet-sweep modulation with resonant regeneration.',
      artists: ['Eddie Van Halen', 'Robert Smith', 'Nancy Wilson'],
      visualStyle: 'boss-compact',
      bodyColor: '#a855f7',
      accentColor: '#f3e8ff',
    },
    {
      id: 'TREMOLO',
      name: 'TREMOLO',
      inspiration: 'BOSS TR-2 Tremolo',
      description: 'Vintage bias-style optical amplitude modulation from subtle pulse to helicopter chop.',
      artists: ['Johnny Marr', 'Link Wray', 'Green Day'],
      visualStyle: 'boss-compact',
      bodyColor: '#10b981',
      accentColor: '#ecfdf5',
    },
  ],
  DELAY: [
    {
      id: 'DIGITAL DLY',
      name: 'SINGLE / DIGITAL',
      inspiration: 'BOSS DD-7 Digital Delay',
      description: 'Pristine studio delay with High Cut damping so repeats stay out of the way of fast picking.',
      artists: ['The Edge', 'Eric Johnson', 'Joe Satriani'],
      visualStyle: 'boss-compact',
      bodyColor: '#f8fafc',
      accentColor: '#0284c7',
    },
    {
      id: 'ANALOG DLY',
      name: 'ANALOG DELAY',
      inspiration: 'BOSS DM-2W Delay',
      description: 'Warm, bucket-brigade analog echo that naturally darkens on every repeat.',
      artists: ['David Gilmour', 'Gary Moore'],
      visualStyle: 'boss-compact',
      bodyColor: '#be123c',
      accentColor: '#ffe4e6',
    },
    {
      id: 'TAPE ECHO',
      name: 'TAPE ECHO',
      inspiration: 'Roland RE-201 Space Echo',
      description: 'Magnetic tape delay with organic wow-and-flutter modulation and sweet tape compression.',
      artists: ['Brian Setzer', 'Jonny Greenwood', 'Jimmy Page'],
      visualStyle: 'boutique-box',
      bodyColor: '#065f46',
      accentColor: '#d1fae5',
    },
  ],
  REVERB: [
    {
      id: 'PLATE',
      name: 'PLATE REVERB',
      inspiration: 'EMT 140 Studio Plate Reverb',
      description: 'Dense, silky studio plate reflections that add immediate halo around solos and clean chords.',
      artists: ['Pink Floyd', 'Led Zeppelin', 'Studio Classics'],
      visualStyle: 'boss-compact',
      bodyColor: '#475569',
      accentColor: '#f8fafc',
    },
    {
      id: 'SPRING',
      name: 'SPRING REVERB',
      inspiration: 'Fender ’63 Tube Reverb Tank',
      description: 'Authentic splashing spring tank character for blues, surf, and classic rock combos.',
      artists: ['Stevie Ray Vaughan', 'John Mayer', 'Dick Dale'],
      visualStyle: 'boss-compact',
      bodyColor: '#78350f',
      accentColor: '#fde68a',
    },
    {
      id: 'HALL 1',
      name: 'CONCERT HALL',
      inspiration: 'BOSS RV-6 Concert Hall',
      description: 'Spacious, lush symphonic hall decay with crystalline high-end air.',
      artists: ['Jeff Buckley', 'Sigur Rós', 'Steve Vai'],
      visualStyle: 'boss-compact',
      bodyColor: '#1e293b',
      accentColor: '#38bdf8',
    },
  ],
};

export function createDefaultBlocks(): Record<BlockId, BlockState> {
  return {
    PDL: {
      id: 'PDL',
      label: 'PEDAL FX',
      shortLabel: 'PDL FX',
      enabled: false,
      inChain: true,
      selectedModel: 'CRY WAH',
      params: { POS: 100, MIN: 0, MAX: 100, FX_LVL: 100, DIR_MIX: 0 },
    },
    FX1: {
      id: 'FX1',
      label: 'FX1 / COMP',
      shortLabel: 'CMP',
      enabled: true,
      inChain: true,
      selectedModel: 'BOSS COMP',
      params: { SUSTAIN: 55, ATTACK: 50, TONE: 4, LEVEL: 62 },
    },
    OD_DS: {
      id: 'OD_DS',
      label: 'OD / DS',
      shortLabel: 'DS 1',
      enabled: true,
      inChain: true,
      selectedModel: 'BLUES OD',
      params: { DRIVE: 42, BOTTOM: 4, TONE: 6, LEVEL: 68, SOLO_LVL: 55 },
    },
    PREAMP: {
      id: 'PREAMP',
      label: 'COSM PREAMP',
      shortLabel: 'AMP 1',
      enabled: true,
      inChain: true,
      selectedModel: 'X-CRUNCH',
      params: {
        GAIN: 56,
        T_COMP: 2,
        BASS: 48,
        MIDDLE: 58,
        TREBLE: 60,
        PRESENCE: 42,
        LEVEL: 72,
        BRIGHT: 1,
        SOLO_LVL: 60,
      },
    },
    NS: {
      id: 'NS',
      label: 'NOISE SUPPRESSOR',
      shortLabel: 'NS 1',
      enabled: true,
      inChain: true,
      selectedModel: 'NS-2 GATE',
      params: { THRESHOLD: 36, RELEASE: 30 },
    },
    FV: {
      id: 'FV',
      label: 'FOOT VOLUME',
      shortLabel: 'FV',
      enabled: true,
      inChain: true,
      selectedModel: 'FOOT VOL',
      params: { LEVEL: 100, MIN: 0 },
    },
    EQ: {
      id: 'EQ',
      label: 'EQUALIZER',
      shortLabel: 'EQ 1',
      enabled: true,
      inChain: true,
      selectedModel: 'GRAPHIC',
      params: {
        LOW_GAIN: 1,
        LOW_MID_GAIN: 2,
        HIGH_MID_GAIN: 3,
        HIGH_GAIN: 1,
        HIGH_CUT: 85,
        LEVEL: 0,
      },
    },
    FX2: {
      id: 'FX2',
      label: 'FX2 / MOD',
      shortLabel: 'FX 2',
      enabled: false,
      inChain: false,
      selectedModel: 'STEREO CHORUS',
      params: { RATE: 38, DEPTH: 56, FX_LVL: 65 },
    },
    DELAY: {
      id: 'DELAY',
      label: 'DELAY',
      shortLabel: 'DLY 1',
      enabled: true,
      inChain: true,
      selectedModel: 'DIGITAL DLY',
      params: { TIME: 360, FEEDBACK: 26, HIGH_CUT: 65, FX_LVL: 30 },
    },
    REVERB: {
      id: 'REVERB',
      label: 'REVERB',
      shortLabel: 'REV',
      enabled: true,
      inChain: true,
      selectedModel: 'PLATE',
      params: { TIME: 30, PRE_DLY: 20, HIGH_CUT: 70, FX_LVL: 24 },
    },
  };
}

export const INITIAL_PATCHES: GT1Patch[] = [
  {
    id: 'U01',
    number: 'U01',
    name: 'X-CRUNCH STUDIO',
    category: 'ROCK',
    patchLevel: 190,
    bpm: 86,
    outputSelect: 'LINE/PHONES',
    speakerType: '4x12"',
    micType: 'DYN57',
    micDistance: 'ON MIC',
    micPosition: '3cm',
    chainOrder: ['PDL', 'FX1', 'OD_DS', 'PREAMP', 'NS', 'FV', 'DELAY', 'EQ', 'FX2', 'REVERB'],
    blocks: createDefaultBlocks(),
    assigns: [
      {
        id: 'asg-1',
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
        id: 'asg-2',
        enabled: true,
        source: 'EXP1',
        mode: 'TOGGLE',
        targetBlock: 'FV',
        targetParam: 'LEVEL',
        min: 0,
        max: 100,
        ledColor: 'WHITE',
      },
      {
        id: 'asg-3',
        enabled: true,
        source: 'EXP1 SW',
        mode: 'TOGGLE',
        targetBlock: 'PDL',
        targetParam: 'ON/OFF',
        min: 0,
        max: 1,
        ledColor: 'RED',
      },
    ],
    knobSetting: {
      knob1: { block: 'PREAMP', param: 'GAIN', label: 'PREAMP GAIN' },
      knob2: { block: 'PREAMP', param: 'TREBLE', label: 'PREAMP TREBLE' },
      knob3: { block: 'DELAY', param: 'FX_LVL', label: 'DELAY LEVEL' },
    },
    howToUse: {
      summary: 'Versatile studio rock crunch built around BOSS MDP X-CRUNCH with Blues Driver push.',
      sections: [
        {
          title: 'Rhythm & Verse',
          detail: 'Step on CTL1 to turn off BLUES OD and roll your guitar volume to 7. X-CRUNCH cleans up with crisp string separation.',
        },
        {
          title: 'Chorus & Lead Boost',
          detail: 'Engage CTL1 (Blue LED) to kick in BLUES OD + Digital Delay at 360ms for singing sustain.',
        },
        {
          title: 'Expression Pedal',
          detail: 'Rock EXP1 for master volume swells, or press hard on the toe switch (EXP1 SW) to engage CRY WAH.',
        },
      ],
      mixTip: 'If your band has two guitars, raise EQ HI-MID GAIN by +2 dB so your single-note fills sit clearly above the cymbals.',
    },
    measuredLufs: -14.2,
  },
  {
    id: 'U02',
    number: 'U02',
    name: 'DIRE STRAITS WAH',
    category: 'ROCK',
    patchLevel: 176,
    bpm: 134,
    outputSelect: 'LINE/PHONES',
    speakerType: '4x12"',
    micType: 'DYN57',
    micDistance: 'ON MIC',
    micPosition: '2cm',
    chainOrder: ['PDL', 'FX1', 'OD_DS', 'PREAMP', 'NS', 'FV', 'EQ', 'FX2', 'DELAY', 'REVERB'],
    blocks: (() => {
      const b = createDefaultBlocks();
      b.PDL.enabled = true;
      b.PDL.selectedModel = 'CRY WAH';
      b.PDL.params = { POS: 40, MIN: 40, MAX: 40, FX_LVL: 100, DIR_MIX: 0 };
      b.FX1.enabled = false;
      b.FX1.inChain = false;
      b.OD_DS.enabled = false;
      b.OD_DS.inChain = false;
      b.PREAMP.selectedModel = 'BRIT STACK';
      b.PREAMP.params = {
        GAIN: 64,
        T_COMP: 3,
        BASS: 24,
        MIDDLE: 78,
        TREBLE: 56,
        PRESENCE: 45,
        LEVEL: 76,
        BRIGHT: 0,
        SOLO_LVL: 60,
      };
      b.DELAY.enabled = false;
      b.REVERB.selectedModel = 'PLATE';
      b.REVERB.params = { TIME: 18, PRE_DLY: 15, HIGH_CUT: 75, FX_LVL: 18 };
      return b;
    })(),
    assigns: [
      {
        id: 'asg-ds1',
        enabled: true,
        source: 'CTL1',
        mode: 'TOGGLE',
        targetBlock: 'PDL',
        targetParam: 'ON/OFF',
        min: 0,
        max: 1,
        ledColor: 'YELLOW',
      },
    ],
    knobSetting: {
      knob1: { block: 'PDL', param: 'POS', label: 'WAH PARK POS' },
      knob2: { block: 'PREAMP', param: 'GAIN', label: 'PLEXI GAIN' },
      knob3: { block: 'PREAMP', param: 'MIDDLE', label: 'MID BARK' },
    },
    howToUse: {
      summary: 'The iconic "Money for Nothing" parked Cry Wah tone: filter locked at 40% into a mid-pushed British Plexi stack.',
      sections: [
        {
          title: 'Parked Wah at 40%',
          detail: 'The secret is that CRY WAH stays parked at 40% travel (MIN 40 / MAX 40) so you never lose the sweet nasal vowel filter even if you bump the pedal.',
        },
        {
          title: 'Right-Hand Finger Attack',
          detail: 'Use your bridge humbucker and pluck with thumb + index fingers instead of a flat pick to get Mark Knopfler’s hollow harmonic double-stops.',
        },
      ],
      mixTip: 'Adjust Knob 1 (WAH PARK POS) between 36% and 46% to match the resonant peak of your specific humbucker.',
    },
    measuredLufs: -15.8,
  },
  {
    id: 'U03',
    number: 'U03',
    name: 'SRV TEXAS PRIDE',
    category: 'BLUES',
    patchLevel: 182,
    bpm: 118,
    outputSelect: 'COMBO AMP',
    speakerType: '4x10"',
    micType: 'CND87',
    micDistance: 'ON MIC',
    micPosition: '3cm',
    chainOrder: ['PDL', 'FX1', 'OD_DS', 'PREAMP', 'NS', 'FV', 'EQ', 'FX2', 'DELAY', 'REVERB'],
    blocks: (() => {
      const b = createDefaultBlocks();
      b.FX1.enabled = false;
      b.OD_DS.enabled = true;
      b.OD_DS.selectedModel = 'T-SCREAM';
      b.OD_DS.params = { DRIVE: 28, BOTTOM: 2, TONE: 8, LEVEL: 82, SOLO_LVL: 60 };
      b.PREAMP.selectedModel = 'TWEED';
      b.PREAMP.params = {
        GAIN: 48,
        T_COMP: 4,
        BASS: 44,
        MIDDLE: 68,
        TREBLE: 66,
        PRESENCE: 52,
        LEVEL: 75,
        BRIGHT: 1,
        SOLO_LVL: 65,
      };
      b.DELAY.enabled = false;
      b.REVERB.selectedModel = 'SPRING';
      b.REVERB.params = { TIME: 38, PRE_DLY: 10, HIGH_CUT: 70, FX_LVL: 34 };
      return b;
    })(),
    assigns: [
      {
        id: 'asg-srv1',
        enabled: true,
        source: 'CTL1',
        mode: 'TOGGLE',
        targetBlock: 'OD_DS',
        targetParam: 'ON/OFF',
        min: 0,
        max: 1,
        ledColor: 'GREEN',
      },
    ],
    knobSetting: {
      knob1: { block: 'OD_DS', param: 'DRIVE', label: 'TS-808 DRIVE' },
      knob2: { block: 'PREAMP', param: 'GAIN', label: 'BASSMAN GAIN' },
      knob3: { block: 'REVERB', param: 'FX_LVL', label: 'SPRING TANK' },
    },
    howToUse: {
      summary: 'Texas blues punch: high-level TS-808 pushing a ’59 Tweed 4x10 with splashing spring reverb.',
      sections: [
        {
          title: 'Neck Single-Coil Shuffle',
          detail: 'Switch to your neck or neck+middle pickup. The T-SCREAM has low DRIVE (28) and high LEVEL (82) to slam the Tweed preamp.',
        },
        {
          title: 'CTL1 Solo Kick',
          detail: 'Toggle CTL1 off for glassy rhythm comping, and stomp it back on for stinging bends.',
        },
      ],
      mixTip: 'Keep BASS around 44 on the Tweed preamp so low E shuffles stay percussive and never boom.',
    },
    measuredLufs: -14.9,
  },
  {
    id: 'U04',
    number: 'U04',
    name: '90S RECTI HEAVY',
    category: 'METAL',
    patchLevel: 196,
    bpm: 140,
    outputSelect: 'STACK AMP',
    speakerType: '4x12"',
    micType: 'DYN57',
    micDistance: 'ON MIC',
    micPosition: '1cm',
    chainOrder: ['PDL', 'FX1', 'OD_DS', 'PREAMP', 'NS', 'FV', 'EQ', 'FX2', 'DELAY', 'REVERB'],
    blocks: (() => {
      const b = createDefaultBlocks();
      b.FX1.enabled = false;
      b.FX1.inChain = false;
      b.OD_DS.enabled = true;
      b.OD_DS.selectedModel = 'T-SCREAM';
      b.OD_DS.params = { DRIVE: 8, BOTTOM: -10, TONE: 14, LEVEL: 88, SOLO_LVL: 60 };
      b.PREAMP.selectedModel = 'R-FIER MODERN';
      b.PREAMP.params = {
        GAIN: 76,
        T_COMP: -4,
        BASS: 64,
        MIDDLE: 38,
        TREBLE: 68,
        PRESENCE: 58,
        LEVEL: 70,
        BRIGHT: 0,
        SOLO_LVL: 65,
      };
      b.NS.params = { THRESHOLD: 58, RELEASE: 18 };
      b.EQ.selectedModel = 'GRAPHIC';
      b.EQ.params = {
        LOW_GAIN: 3,
        LOW_MID_GAIN: -2,
        HIGH_MID_GAIN: 2,
        HIGH_GAIN: 3,
        HIGH_CUT: 80,
        LEVEL: 0,
      };
      b.DELAY.enabled = false;
      b.REVERB.params = { TIME: 15, PRE_DLY: 12, HIGH_CUT: 65, FX_LVL: 12 };
      return b;
    })(),
    assigns: [
      {
        id: 'asg-m1',
        enabled: true,
        source: 'CTL1',
        mode: 'TOGGLE',
        targetBlock: 'DELAY',
        targetParam: 'ON/OFF',
        min: 0,
        max: 1,
        ledColor: 'RED',
      },
    ],
    knobSetting: {
      knob1: { block: 'PREAMP', param: 'GAIN', label: 'RECTI GAIN' },
      knob2: { block: 'NS', param: 'THRESHOLD', label: 'GATE THRESH' },
      knob3: { block: 'EQ', param: 'LOW_MID_GAIN', label: 'SCOOP MIDS' },
    },
    howToUse: {
      summary: 'Tight 90s Dual Rectifier chug with a zero-drive Tube Screamer boost in front and fast NS-2 gating.',
      sections: [
        {
          title: 'Palm-Muted Riffing',
          detail: 'T-SCREAM with DRIVE at 8 and LEVEL at 88 strips flubby sub-lows before hitting the Rectifier, keeping fast downpicking razor sharp.',
        },
        {
          title: 'Lead Delay on CTL1',
          detail: 'Step on CTL1 during melodic solos to engage the 360ms Digital Delay.',
        },
      ],
      mixTip: 'Avoid dropping PREAMP MIDDLE below 35 in a live band or the bass and kick drum will swallow your guitar.',
    },
    measuredLufs: -12.4,
  },
  {
    id: 'U05',
    number: 'U05',
    name: 'JC-120 CHORUS',
    category: 'CLEAN',
    patchLevel: 168,
    bpm: 112,
    outputSelect: 'LINE/PHONES',
    speakerType: '2x12"',
    micType: 'CND451',
    micDistance: 'ON MIC',
    micPosition: '3cm',
    chainOrder: ['PDL', 'FX1', 'OD_DS', 'PREAMP', 'NS', 'FV', 'EQ', 'FX2', 'DELAY', 'REVERB'],
    blocks: (() => {
      const b = createDefaultBlocks();
      b.FX1.enabled = true;
      b.FX1.selectedModel = 'BOSS COMP';
      b.OD_DS.enabled = false;
      b.OD_DS.inChain = false;
      b.PREAMP.selectedModel = 'JC-120';
      b.PREAMP.params = {
        GAIN: 28,
        T_COMP: 0,
        BASS: 52,
        MIDDLE: 48,
        TREBLE: 64,
        PRESENCE: 45,
        LEVEL: 80,
        BRIGHT: 1,
        SOLO_LVL: 55,
      };
      b.FX2.enabled = true;
      b.FX2.inChain = true;
      b.FX2.selectedModel = 'STEREO CHORUS';
      b.FX2.params = { RATE: 36, DEPTH: 64, FX_LVL: 78 };
      b.DELAY.selectedModel = 'DIGITAL DLY';
      b.DELAY.params = { TIME: 420, FEEDBACK: 32, HIGH_CUT: 75, FX_LVL: 28 };
      b.REVERB.selectedModel = 'HALL 1';
      b.REVERB.params = { TIME: 48, PRE_DLY: 25, HIGH_CUT: 80, FX_LVL: 36 };
      return b;
    })(),
    assigns: [
      {
        id: 'asg-jc1',
        enabled: true,
        source: 'CTL1',
        mode: 'TOGGLE',
        targetBlock: 'FX2',
        targetParam: 'ON/OFF',
        min: 0,
        max: 1,
        ledColor: 'LIGHT BLUE',
      },
    ],
    knobSetting: {
      knob1: { block: 'FX2', param: 'DEPTH', label: 'CHORUS DEPTH' },
      knob2: { block: 'FX1', param: 'SUSTAIN', label: 'COMP SUSTAIN' },
      knob3: { block: 'REVERB', param: 'FX_LVL', label: 'HALL MIX' },
    },
    howToUse: {
      summary: 'Shimmering 80s stereo Roland JC-120 clean with BOSS CS-3 compression and lush CE-1 chorus.',
      sections: [
        {
          title: 'Arpeggios & Andy Summers Chords',
          detail: 'Play add9 and sus2 chords on the middle or bridge+middle pickup positions for glassy 3D modulation.',
        },
      ],
      mixTip: 'In mono PA setups, reduce FX2 DEPTH to 45 for tighter phase coherence.',
    },
    measuredLufs: -16.5,
  },
  {
    id: 'U06',
    number: 'U06',
    name: 'GILMOUR PULSE',
    category: 'LEAD',
    patchLevel: 185,
    bpm: 96,
    outputSelect: 'LINE/PHONES',
    speakerType: '4x12"',
    micType: 'CND87',
    micDistance: 'ON MIC',
    micPosition: '5cm',
    chainOrder: ['PDL', 'FX1', 'OD_DS', 'PREAMP', 'NS', 'FV', 'EQ', 'FX2', 'DELAY', 'REVERB'],
    blocks: (() => {
      const b = createDefaultBlocks();
      b.FX1.enabled = true;
      b.FX1.selectedModel = 'BOSS COMP';
      b.OD_DS.enabled = true;
      b.OD_DS.selectedModel = 'MUFF FUZZ';
      b.OD_DS.params = { DRIVE: 72, BOTTOM: 12, TONE: 4, LEVEL: 74, SOLO_LVL: 60 };
      b.PREAMP.selectedModel = 'JC-120';
      b.PREAMP.params = {
        GAIN: 36,
        T_COMP: 2,
        BASS: 56,
        MIDDLE: 58,
        TREBLE: 50,
        PRESENCE: 38,
        LEVEL: 78,
        BRIGHT: 0,
        SOLO_LVL: 60,
      };
      b.FX2.enabled = true;
      b.FX2.inChain = true;
      b.FX2.selectedModel = 'STEREO CHORUS';
      b.FX2.params = { RATE: 28, DEPTH: 48, FX_LVL: 50 };
      b.DELAY.selectedModel = 'ANALOG DLY';
      b.DELAY.params = { TIME: 480, FEEDBACK: 42, HIGH_CUT: 55, FX_LVL: 44 };
      b.REVERB.selectedModel = 'HALL 1';
      b.REVERB.params = { TIME: 56, PRE_DLY: 30, HIGH_CUT: 70, FX_LVL: 38 };
      return b;
    })(),
    assigns: [
      {
        id: 'asg-g1',
        enabled: true,
        source: 'CTL1',
        mode: 'TOGGLE',
        targetBlock: 'OD_DS',
        targetParam: 'ON/OFF',
        min: 0,
        max: 1,
        ledColor: 'PURPLE',
      },
    ],
    knobSetting: {
      knob1: { block: 'OD_DS', param: 'DRIVE', label: 'MUFF SUSTAIN' },
      knob2: { block: 'DELAY', param: 'TIME', label: 'DELAY MS' },
      knob3: { block: 'DELAY', param: 'FX_LVL', label: 'DELAY MIX' },
    },
    howToUse: {
      summary: 'Soaring "Comfortably Numb" stadium lead: compressed Big Muff into a high-headroom clean amp with 480ms echo.',
      sections: [
        {
          title: 'Endless Violin Sustain',
          detail: 'BOSS COMP feeds directly into MUFF FUZZ so bent notes bloom infinitely without dying out.',
        },
      ],
      mixTip: 'Keep EQ HI-MID GAIN at +3 dB so the Muff Fuzz never disappears in a dense keyboard/band arrangement.',
    },
    measuredLufs: -14.4,
  },
];

export function clonePatch(patch: GT1Patch): GT1Patch {
  return JSON.parse(JSON.stringify(patch));
}

export function detectAssignConflicts(assigns: AssignRow[]): string[] {
  const conflicts: string[] = [];
  const enabledAssigns = assigns.filter((a) => a.enabled);
  const seenTargets = new Map<string, AssignRow>();

  for (const row of enabledAssigns) {
    const key = `${row.targetBlock}:${row.targetParam}`;
    const existing = seenTargets.get(key);
    if (existing) {
      conflicts.push(
        `Conflict on ${row.targetBlock} (${row.targetParam}): controlled by both ${existing.source} and ${row.source}.`
      );
    } else {
      seenTargets.set(key, row);
    }
  }
  return conflicts;
}

export function calculateVolumeNormalization(
  patches: GT1Patch[],
  referencePatchId: string,
  targetPatchIds: string[]
): {
  referenceLufs: number;
  adjustments: {
    patchId: string;
    patchNumber: string;
    patchName: string;
    beforeLufs: number;
    afterLufs: number;
    beforeLevel: number;
    afterLevel: number;
    deltaLevel: number;
  }[];
} {
  const refPatch = patches.find((p) => p.id === referencePatchId) || patches[0];
  const refLufs = refPatch.measuredLufs;

  const adjustments = patches
    .filter((p) => targetPatchIds.includes(p.id) && p.id !== refPatch.id)
    .map((p) => {
      const lufsDiff = refLufs - p.measuredLufs; // e.g., -14.2 - (-16.5) = +2.3 dB needed
      const levelDelta = Math.round(lufsDiff * 6);
      const afterLevel = Math.max(20, Math.min(200, p.patchLevel + levelDelta));
      return {
        patchId: p.id,
        patchNumber: p.number,
        patchName: p.name,
        beforeLufs: p.measuredLufs,
        afterLufs: Number(refLufs.toFixed(1)),
        beforeLevel: p.patchLevel,
        afterLevel,
        deltaLevel: afterLevel - p.patchLevel,
      };
    });

  return {
    referenceLufs: refLufs,
    adjustments,
  };
}

export function exportToTslJson(livesetName: string, patches: GT1Patch[]): string {
  const tslPayload = {
    name: livesetName,
    formatRev: '0001',
    device: 'GT-1',
    exportedBy: 'Editor GT1-AI',
    exportedAt: new Date().toISOString(),
    patchList: patches.map((patch) => ({
      patchID: patch.id,
      patchNo: patch.number,
      name: patch.name.slice(0, 16),
      category: patch.category,
      memo: JSON.stringify({
        howToUse: patch.howToUse,
        measuredLufs: patch.measuredLufs,
      }),
      params: {
        patchLevel: patch.patchLevel,
        masterBpm: patch.bpm,
        outputSelect: patch.outputSelect,
        speakerType: patch.speakerType,
        micType: patch.micType,
        micDistance: patch.micDistance,
        micPosition: patch.micPosition,
        chainOrder: patch.chainOrder,
        blocks: patch.blocks,
        assigns: patch.assigns,
        knobSetting: patch.knobSetting,
      },
    })),
  };
  return JSON.stringify(tslPayload, null, 2);
}

export function parseTslJson(rawJson: string): { name: string; patches: GT1Patch[] } {
  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid .tsl file: root must be a JSON object.');
  }

  const rawList = Array.isArray(parsed.patchList)
    ? parsed.patchList
    : Array.isArray(parsed.patches)
      ? parsed.patches
      : null;

  if (!rawList || rawList.length === 0) {
    throw new Error('Invalid .tsl file: missing patchList array.');
  }

  const patches: GT1Patch[] = rawList.map((item: Record<string, any>, idx: number) => {
    const base = clonePatch(INITIAL_PATCHES[0]);
    const number =
      typeof item.patchNo === 'string'
        ? item.patchNo
        : `U${String(idx + 1).padStart(2, '0')}`;
    const name = String(item.name || item.patchName || `IMPORTED ${idx + 1}`)
      .toUpperCase()
      .slice(0, 16);

    const p = item.params || item;
    if (typeof p.patchLevel === 'number') {
      base.patchLevel = Math.max(0, Math.min(200, p.patchLevel));
    }
    if (typeof p.masterBpm === 'number') {
      base.bpm = Math.max(40, Math.min(250, p.masterBpm));
    }
    if (p.blocks && typeof p.blocks === 'object') {
      for (const blockKey of Object.keys(base.blocks) as BlockId[]) {
        if (p.blocks[blockKey]) {
          base.blocks[blockKey] = {
            ...base.blocks[blockKey],
            ...p.blocks[blockKey],
            params: {
              ...base.blocks[blockKey].params,
              ...(p.blocks[blockKey].params || {}),
            },
          };
        }
      }
    }
    if (Array.isArray(p.assigns)) {
      base.assigns = p.assigns;
    }

    return {
      ...base,
      id: `${number}-${Date.now()}-${idx}`,
      number,
      name,
    };
  });

  return {
    name: String(parsed.name || 'Imported GT-1 Liveset'),
    patches,
  };
}

export function applyLocalAIToneRequest(
  currentPatch: GT1Patch,
  prompt: string,
  requestedMode: AIRequestMode
): {
  updatedPatch: GT1Patch;
  resolvedMode: AIRequestMode;
  summary: string;
  changes: AIChangeDiff[];
  playingAdvice: string;
} {
  const next = clonePatch(currentPatch);
  const q = prompt.toLowerCase().trim();
  const changes: AIChangeDiff[] = [];

  // Determine effective mode when set to 'auto'
  let mode: AIRequestMode = requestedMode;
  if (mode === 'auto') {
    if (
      q.includes('why ') ||
      q.includes('hiss') ||
      q.includes('noise') ||
      q.includes('compare') ||
      q.includes('what does')
    ) {
      mode = 'analysis';
    } else if (
      q.includes('how to use') ||
      q.includes('how do i play') ||
      q.includes('explain this patch')
    ) {
      mode = 'how_to_use';
    } else if (
      q.includes('less ') ||
      q.includes('more ') ||
      q.includes('quieter') ||
      q.includes('louder') ||
      q.includes('lower') ||
      q.includes('raise') ||
      q.includes('reduce') ||
      q.includes('increase') ||
      q.includes('tweak')
    ) {
      mode = 'tweak';
    } else {
      mode = 'new';
    }
  }

  if (mode === 'analysis') {
    const nsThreshold = next.blocks.NS.params.THRESHOLD;
    const preampGain = next.blocks.PREAMP.params.GAIN;
    const odEnabled = next.blocks.OD_DS.enabled;
    return {
      updatedPatch: next,
      resolvedMode: 'analysis',
      summary: `Diagnostic on "${next.name}": Preamp (${next.blocks.PREAMP.selectedModel}) is running at GAIN ${preampGain}${odEnabled ? ` with ${next.blocks.OD_DS.selectedModel} active in front` : ''}. Your Noise Suppressor (NS) threshold is currently at ${nsThreshold}. Raising NS THRESHOLD from ${nsThreshold} to ${Math.min(70, nsThreshold + 16)} will silence idle hiss between riffs without choking long bends.`,
      changes: [
        { label: 'MODE', before: 'INSPECT', after: 'NO PARAMS CHANGED' },
        { label: 'NS THRESHOLD', before: `${nsThreshold}`, after: `SUGGEST ${Math.min(70, nsThreshold + 16)}` },
      ],
      playingAdvice:
        'Nothing in your patch was modified. Click Tweak and ask "raise noise gate threshold" if you want me to apply the fix.',
    };
  }

  if (mode === 'how_to_use') {
    return {
      updatedPatch: next,
      resolvedMode: 'how_to_use',
      summary: next.howToUse.summary,
      changes: [
        { label: 'GUIDE', before: 'SAVED', after: 'READY FOR GIG' },
      ],
      playingAdvice: `${next.howToUse.sections.map((s) => `${s.title}: ${s.detail}`).join(' · ')} | Band Mix Tip: ${next.howToUse.mixTip}`,
    };
  }

  if (mode === 'tweak') {
    // Handle specific parameter tweaks
    if (q.includes('treble') || q.includes('bright') || q.includes('harsh')) {
      const oldTreble = next.blocks.PREAMP.params.TREBLE;
      const newTreble = q.includes('more ') || q.includes('increase') || q.includes('brighter')
        ? Math.min(100, oldTreble + 12)
        : Math.max(15, oldTreble - 12);
      next.blocks.PREAMP.params.TREBLE = newTreble;
      changes.push({ label: 'TREBLE', before: String(oldTreble), after: String(newTreble) });
    }

    if (q.includes('delay')) {
      const oldDly = next.blocks.DELAY.params.FX_LVL;
      const newDly = q.includes('more ') || q.includes('louder')
        ? Math.min(100, oldDly + 14)
        : Math.max(8, oldDly - 12);
      next.blocks.DELAY.enabled = true;
      next.blocks.DELAY.inChain = true;
      next.blocks.DELAY.params.FX_LVL = newDly;
      changes.push({ label: 'DELAY', before: String(oldDly), after: String(newDly) });
    }

    if (q.includes('bass') || q.includes('low end') || q.includes('bottom')) {
      const oldBass = next.blocks.PREAMP.params.BASS;
      const newBass = q.includes('less ') || q.includes('tight') || q.includes('cut')
        ? Math.max(15, oldBass - 14)
        : Math.min(100, oldBass + 14);
      next.blocks.PREAMP.params.BASS = newBass;
      changes.push({ label: 'BASS', before: String(oldBass), after: String(newBass) });
    }

    if (q.includes('gain') || q.includes('drive') || q.includes('distortion')) {
      const oldGain = next.blocks.PREAMP.params.GAIN;
      const newGain = q.includes('less ') || q.includes('cleaner')
        ? Math.max(15, oldGain - 16)
        : Math.min(110, oldGain + 16);
      next.blocks.PREAMP.params.GAIN = newGain;
      changes.push({ label: 'GAIN', before: String(oldGain), after: String(newGain) });
    }

    if (q.includes('hiss') || q.includes('noise') || q.includes('gate')) {
      const oldTh = next.blocks.NS.params.THRESHOLD;
      const newTh = Math.min(78, oldTh + 18);
      next.blocks.NS.enabled = true;
      next.blocks.NS.params.THRESHOLD = newTh;
      changes.push({ label: 'NS THRESH', before: String(oldTh), after: String(newTh) });
    }

    if (q.includes('reverb') || q.includes('ambient') || q.includes('space')) {
      const oldRev = next.blocks.REVERB.params.FX_LVL;
      const newRev = q.includes('less ') || q.includes('dry')
        ? Math.max(8, oldRev - 12)
        : Math.min(85, oldRev + 16);
      next.blocks.REVERB.enabled = true;
      next.blocks.REVERB.params.FX_LVL = newRev;
      changes.push({ label: 'REVERB', before: String(oldRev), after: String(newRev) });
    }

    if (changes.length === 0) {
      // Default musical mid-focus tweak if generic tweak phrase
      const oldMid = next.blocks.PREAMP.params.MIDDLE;
      const newMid = Math.min(90, oldMid + 10);
      next.blocks.PREAMP.params.MIDDLE = newMid;
      changes.push({ label: 'MIDDLE', before: String(oldMid), after: String(newMid) });
    }

    return {
      updatedPatch: next,
      resolvedMode: 'tweak',
      summary: `Applied precision tweak to "${next.name}": adjusted ${changes.map((c) => `${c.label} (${c.before}→${c.after})`).join(', ')} while keeping your core amp and routing intact.`,
      changes,
      playingAdvice:
        'Test the updated balance on your bridge and neck pickups. Click REVERT anytime to undo this tweak.',
    };
  }

  // 'new' tone build
  if (q.includes('money for nothing') || q.includes('dire straits') || q.includes('knopfler') || q.includes('parked wah')) {
    const template = clonePatch(INITIAL_PATCHES[1]); // DIRE STRAITS WAH
    template.id = currentPatch.id;
    template.number = currentPatch.number;
    return {
      updatedPatch: template,
      resolvedMode: 'new',
      summary:
        'Built the Dire Straits "Money for Nothing" tone: CRY WAH switched ON and parked at 40% travel into BRIT STACK (Marshall 1959 Plexi) with BASS 24, MIDDLE 78, and extra pedals turned OFF.',
      changes: [
        { label: 'PDL FX', before: 'OFF', after: 'CRY WAH @ 40%' },
        { label: 'PREAMP', before: currentPatch.blocks.PREAMP.selectedModel, after: 'BRIT STACK' },
        { label: 'MIDDLE', before: String(currentPatch.blocks.PREAMP.params.MIDDLE), after: '78' },
      ],
      playingAdvice:
        'Use your bridge humbucker and pluck with thumb and fingers for that hollow vocal harmonic bark.',
    };
  }

  if (q.includes('gilmour') || q.includes('pink floyd') || q.includes('comfortably numb') || q.includes('fuzz')) {
    const template = clonePatch(INITIAL_PATCHES[5]); // GILMOUR PULSE
    template.id = currentPatch.id;
    template.number = currentPatch.number;
    return {
      updatedPatch: template,
      resolvedMode: 'new',
      summary:
        'Built a soaring David Gilmour stadium lead: BOSS COMP into MUFF FUZZ, feeding a high-headroom JC-120 preamp, Stereo Chorus, and 480ms Analog Delay.',
      changes: [
        { label: 'OD/DS', before: currentPatch.blocks.OD_DS.selectedModel, after: 'MUFF FUZZ' },
        { label: 'DELAY', before: `${currentPatch.blocks.DELAY.params.TIME}ms`, after: '480ms ANALOG' },
        { label: 'PREAMP', before: currentPatch.blocks.PREAMP.selectedModel, after: 'JC-120' },
      ],
      playingAdvice:
        'Step on CTL1 to toggle the Muff Fuzz off for clean "Shine On" arpeggios.',
    };
  }

  if (q.includes('metal') || q.includes('metallica') || q.includes('rectifier') || q.includes('heavy') || q.includes('chug')) {
    const template = clonePatch(INITIAL_PATCHES[3]); // 90S RECTI HEAVY
    template.id = currentPatch.id;
    template.number = currentPatch.number;
    return {
      updatedPatch: template,
      resolvedMode: 'new',
      summary:
        'Built a tight 90s High-Gain Metal patch: T-SCREAM boost (Drive 8, Level 88) tightening an R-FIER MODERN stack with fast NS-2 gating (Threshold 58) and sculpted 7-band Graphic EQ.',
      changes: [
        { label: 'PREAMP', before: currentPatch.blocks.PREAMP.selectedModel, after: 'R-FIER MODERN' },
        { label: 'OD/DS', before: currentPatch.blocks.OD_DS.selectedModel, after: 'T-SCREAM BOOST' },
        { label: 'NS GATE', before: String(currentPatch.blocks.NS.params.THRESHOLD), after: '58' },
      ],
      playingAdvice:
        'Bridge humbucker with palm muting right over the bridge saddles gives tight percussive low end.',
    };
  }

  if (q.includes('clean') || q.includes('chorus') || q.includes('80s clean') || q.includes('police') || q.includes('marr')) {
    const template = clonePatch(INITIAL_PATCHES[4]); // JC-120 CHORUS
    template.id = currentPatch.id;
    template.number = currentPatch.number;
    return {
      updatedPatch: template,
      resolvedMode: 'new',
      summary:
        'Built a glassy 80s studio clean: BOSS COMP into JC-120 Preamp with dimensional STEREO CHORUS, 420ms Digital Delay, and Concert Hall reverb.',
      changes: [
        { label: 'PREAMP', before: currentPatch.blocks.PREAMP.selectedModel, after: 'JC-120' },
        { label: 'FX2', before: 'OFF', after: 'STEREO CHORUS' },
        { label: 'REVERB', before: currentPatch.blocks.REVERB.selectedModel, after: 'HALL 1' },
      ],
      playingAdvice:
        'Try position 2 or 4 on a Strat-style guitar for bell-like chime.',
    };
  }

  // Custom 80s crunch / general new tone build
  next.name = prompt
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, 16) || 'AI CUSTOM TONE';
  next.blocks.OD_DS.enabled = true;
  next.blocks.OD_DS.inChain = true;
  next.blocks.OD_DS.selectedModel = 'OD-1';
  next.blocks.OD_DS.params = { DRIVE: 36, BOTTOM: 2, TONE: 8, LEVEL: 74, SOLO_LVL: 60 };
  next.blocks.PREAMP.selectedModel = 'BRIT STACK';
  next.blocks.PREAMP.params = {
    GAIN: 62,
    T_COMP: 2,
    BASS: 46,
    MIDDLE: 66,
    TREBLE: 58,
    PRESENCE: 48,
    LEVEL: 74,
    BRIGHT: 1,
    SOLO_LVL: 62,
  };
  next.blocks.DELAY.enabled = true;
  next.blocks.DELAY.inChain = true;
  next.blocks.DELAY.selectedModel = 'DIGITAL DLY';
  next.blocks.DELAY.params = { TIME: 340, FEEDBACK: 24, HIGH_CUT: 68, FX_LVL: 26 };

  return {
    updatedPatch: next,
    resolvedMode: 'new',
    summary: `Built custom GT-1 patch "${next.name}" for "${prompt}": paired OD-1 OverDrive into BRIT STACK (Marshall 1959 Super Lead) with a short 340ms slap-lead Digital Delay and Plate Reverb.`,
    changes: [
      { label: 'PREAMP', before: currentPatch.blocks.PREAMP.selectedModel, after: 'BRIT STACK' },
      { label: 'OD/DS', before: currentPatch.blocks.OD_DS.selectedModel, after: 'OD-1' },
      { label: 'DELAY', before: `${currentPatch.blocks.DELAY.params.TIME}ms`, after: '340ms' },
    ],
    playingAdvice:
      'Step on CTL1 to toggle OD-1 between rhythm crunch and saturated lead sustain.',
  };
}
