import http from 'http';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import {
  applyLocalAIToneRequest,
  BLOCK_MODELS,
  BLOCK_PARAMETER_DEFS,
  type AIRequestMode,
  type BlockId,
  type GT1Patch,
} from './src/utils/gt1Engine';

dotenv.config();

const PORT = 3000;

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/ai/tone', async (req, res) => {
    try {
      const {
        patch,
        prompt,
        mode = 'auto',
      }: {
        patch: GT1Patch;
        prompt: string;
        mode: AIRequestMode;
      } = req.body;

      if (!prompt || typeof prompt !== 'string' || !patch) {
        res.status(400).json({ error: 'Both a prompt and current GT-1 patch are required.' });
        return;
      }

      // First run deterministic local baseline so we always have valid GT-1 values
      const localResult = applyLocalAIToneRequest(patch, prompt, mode);
      const ai = getGenAIClient();

      if (!ai) {
        res.json({
          ...localResult,
          source: 'gt1-engine',
        });
        return;
      }

      const validPreamps = BLOCK_MODELS.PREAMP.map((m) => m.id).join(', ');
      const validDrives = BLOCK_MODELS.OD_DS.map((m) => m.id).join(', ');
      const validDelays = BLOCK_MODELS.DELAY.map((m) => m.id).join(', ');
      const validReverbs = BLOCK_MODELS.REVERB.map((m) => m.id).join(', ');
      const validFx1 = BLOCK_MODELS.FX1.map((m) => m.id).join(', ');
      const validFx2 = BLOCK_MODELS.FX2.map((m) => m.id).join(', ');
      const validPdl = BLOCK_MODELS.PDL.map((m) => m.id).join(', ');

      const systemInstruction = `You are the official AI Tone Engineer inside Editor GT1-AI, built exclusively for the BOSS GT-1 guitar multi-effects processor and its BOSS Tone Studio .tsl format.
You understand every nuance of the BOSS GT-1 hardware:
- 10 signal chain blocks: PDL (${validPdl}), FX1 (${validFx1}), OD_DS (${validDrives}), PREAMP (${validPreamps}), NS (NS-2 GATE), FV (FOOT VOL), EQ (PARAMETRIC, GRAPHIC), FX2 (${validFx2}), DELAY (${validDelays}), REVERB (${validReverbs}).
- Physical controls on the BOSS GT-1: CTL1 footswitch, EXP1 expression pedal with EXP1 SW toe switch, 3 parameter knobs (1, 2, 3), EASY SELECT, EASY EDIT, OUTPUT SELECT (JC-120 RETURN, SMALL AMP, COMBO AMP, STACK AMP, LINE/PHONES).
- Keep your response concise, practical, and tailored for guitarists using the BOSS GT-1.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `Current Open BOSS GT-1 Patch: "${patch.name}" (${patch.number})
Preamp: ${patch.blocks.PREAMP.selectedModel} (Gain ${patch.blocks.PREAMP.params.GAIN}, Bass ${patch.blocks.PREAMP.params.BASS}, Middle ${patch.blocks.PREAMP.params.MIDDLE}, Treble ${patch.blocks.PREAMP.params.TREBLE}, Presence ${patch.blocks.PREAMP.params.PRESENCE})
OD/DS: ${patch.blocks.OD_DS.enabled ? patch.blocks.OD_DS.selectedModel : 'OFF'} (Drive ${patch.blocks.OD_DS.params.DRIVE}, Level ${patch.blocks.OD_DS.params.LEVEL})
PDL: ${patch.blocks.PDL.enabled ? `${patch.blocks.PDL.selectedModel} @ ${patch.blocks.PDL.params.POS}%` : 'OFF'}
DELAY: ${patch.blocks.DELAY.enabled ? `${patch.blocks.DELAY.selectedModel} (${patch.blocks.DELAY.params.TIME}ms, Level ${patch.blocks.DELAY.params.FX_LVL})` : 'OFF'}
REVERB: ${patch.blocks.REVERB.enabled ? `${patch.blocks.REVERB.selectedModel} (Level ${patch.blocks.REVERB.params.FX_LVL})` : 'OFF'}
Requested Mode: ${mode}
Musician Request: "${prompt}"

Return a structured JSON plan for the BOSS GT-1.`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              resolvedMode: {
                type: Type.STRING,
                description: 'One of: new, tweak, analysis, how_to_use',
              },
              patchName: {
                type: Type.STRING,
                description: 'Up to 16 uppercase characters for the GT-1 LCD screen',
              },
              summary: {
                type: Type.STRING,
                description: 'Clear explanation of what the AI built, tweaked, or diagnosed on the BOSS GT-1',
              },
              playingAdvice: {
                type: Type.STRING,
                description: 'Specific GT-1 playing tip (pickup choice, CTL1/EXP1 usage, OUTPUT SELECT, or mix tip)',
              },
              preampModel: {
                type: Type.STRING,
                description: `Must be one of: ${validPreamps}`,
              },
              preampGain: { type: Type.INTEGER },
              preampBass: { type: Type.INTEGER },
              preampMiddle: { type: Type.INTEGER },
              preampTreble: { type: Type.INTEGER },
              preampPresence: { type: Type.INTEGER },
              odEnabled: { type: Type.BOOLEAN },
              odModel: {
                type: Type.STRING,
                description: `Must be one of: ${validDrives}`,
              },
              odDrive: { type: Type.INTEGER },
              odLevel: { type: Type.INTEGER },
              pdlEnabled: { type: Type.BOOLEAN },
              pdlPos: { type: Type.INTEGER },
              delayEnabled: { type: Type.BOOLEAN },
              delayTime: { type: Type.INTEGER },
              delayLevel: { type: Type.INTEGER },
              reverbEnabled: { type: Type.BOOLEAN },
              reverbLevel: { type: Type.INTEGER },
            },
            required: ['resolvedMode', 'summary', 'playingAdvice'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const mergedPatch = JSON.parse(JSON.stringify(localResult.updatedPatch)) as GT1Patch;
      const changes = [...localResult.changes];

      if (parsed.patchName && localResult.resolvedMode === 'new') {
        mergedPatch.name = String(parsed.patchName).toUpperCase().slice(0, 16);
      }

      if (parsed.resolvedMode !== 'analysis' && parsed.resolvedMode !== 'how_to_use') {
        if (
          parsed.preampModel &&
          BLOCK_MODELS.PREAMP.some((m) => m.id === parsed.preampModel)
        ) {
          mergedPatch.blocks.PREAMP.selectedModel = parsed.preampModel;
        }
        if (typeof parsed.preampGain === 'number') {
          mergedPatch.blocks.PREAMP.params.GAIN = Math.max(0, Math.min(120, parsed.preampGain));
        }
        if (typeof parsed.preampBass === 'number') {
          mergedPatch.blocks.PREAMP.params.BASS = Math.max(0, Math.min(100, parsed.preampBass));
        }
        if (typeof parsed.preampMiddle === 'number') {
          mergedPatch.blocks.PREAMP.params.MIDDLE = Math.max(0, Math.min(100, parsed.preampMiddle));
        }
        if (typeof parsed.preampTreble === 'number') {
          mergedPatch.blocks.PREAMP.params.TREBLE = Math.max(0, Math.min(100, parsed.preampTreble));
        }
        if (typeof parsed.preampPresence === 'number') {
          mergedPatch.blocks.PREAMP.params.PRESENCE = Math.max(0, Math.min(100, parsed.preampPresence));
        }
        if (typeof parsed.odEnabled === 'boolean') {
          mergedPatch.blocks.OD_DS.enabled = parsed.odEnabled;
          if (parsed.odEnabled) mergedPatch.blocks.OD_DS.inChain = true;
        }
        if (parsed.odModel && BLOCK_MODELS.OD_DS.some((m) => m.id === parsed.odModel)) {
          mergedPatch.blocks.OD_DS.selectedModel = parsed.odModel;
        }
        if (typeof parsed.odDrive === 'number') {
          mergedPatch.blocks.OD_DS.params.DRIVE = Math.max(0, Math.min(100, parsed.odDrive));
        }
        if (typeof parsed.odLevel === 'number') {
          mergedPatch.blocks.OD_DS.params.LEVEL = Math.max(0, Math.min(100, parsed.odLevel));
        }
        if (typeof parsed.pdlEnabled === 'boolean') {
          mergedPatch.blocks.PDL.enabled = parsed.pdlEnabled;
        }
        if (typeof parsed.pdlPos === 'number') {
          mergedPatch.blocks.PDL.params.POS = Math.max(0, Math.min(100, parsed.pdlPos));
        }
        if (typeof parsed.delayEnabled === 'boolean') {
          mergedPatch.blocks.DELAY.enabled = parsed.delayEnabled;
        }
        if (typeof parsed.delayTime === 'number') {
          mergedPatch.blocks.DELAY.params.TIME = Math.max(1, Math.min(2000, parsed.delayTime));
        }
        if (typeof parsed.delayLevel === 'number') {
          mergedPatch.blocks.DELAY.params.FX_LVL = Math.max(0, Math.min(120, parsed.delayLevel));
        }
        if (typeof parsed.reverbEnabled === 'boolean') {
          mergedPatch.blocks.REVERB.enabled = parsed.reverbEnabled;
        }
        if (typeof parsed.reverbLevel === 'number') {
          mergedPatch.blocks.REVERB.params.FX_LVL = Math.max(0, Math.min(100, parsed.reverbLevel));
        }
      }

      // Clamp all parameters to official BOSS GT-1 ranges
      for (const blockKey of Object.keys(mergedPatch.blocks) as BlockId[]) {
        const defs = BLOCK_PARAMETER_DEFS[blockKey];
        for (const def of defs) {
          const val = mergedPatch.blocks[blockKey].params[def.key];
          if (typeof val === 'number') {
            mergedPatch.blocks[blockKey].params[def.key] = Math.max(
              def.min,
              Math.min(def.max, val)
            );
          }
        }
      }

      res.json({
        updatedPatch: mergedPatch,
        resolvedMode: (parsed.resolvedMode as AIRequestMode) || localResult.resolvedMode,
        summary: parsed.summary || localResult.summary,
        changes,
        playingAdvice: parsed.playingAdvice || localResult.playingAdvice,
        source: 'gemini-3.8-flash',
      });
    } catch (error) {
      // Fallback gracefully to the deterministic GT-1 tone engine if API call fails
      const { patch, prompt, mode = 'auto' } = req.body || {};
      if (patch && prompt) {
        const fallback = applyLocalAIToneRequest(patch, prompt, mode);
        res.json({
          ...fallback,
          source: 'gt1-engine-fallback',
        });
        return;
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to process GT-1 AI request.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Editor GT1-AI server running on http://localhost:${PORT}`);
  });
}

startServer();
