import { GoogleGenAI } from '@google/genai';

const TIMEOUT_MS = 10_000;

function createCall(apiKey) {
  const client = new GoogleGenAI({ apiKey });
  return async ({ model, instructions, facts, schema }) => {
    const response = await client.models.generateContent({
      model,
      contents: JSON.stringify(facts),
      config: {
        systemInstruction: instructions,
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
        thinkingConfig: { thinkingLevel: 'low' },
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });
    return JSON.parse(response.text);
  };
}

/** Tries each model in turn until one gives an answer that passes the check. */
export function createGemini({ apiKey, models, call = createCall(apiKey), log = console.warn }) {
  return {
    async generate({ check, ...prompt }) {
      const problems = [];
      for (const model of models) {
        try {
          return { model, result: check(await call({ model, ...prompt })) };
        } catch (error) {
          const reason = /abort|timeout/i.test(error.message) ? 'timed out' : error.status ?? error.message;
          problems.push(`${model}: ${reason}`);
          log(`Gemini answer not used, ${problems.at(-1)}`);
        }
      }
      throw new Error(problems.join('; '));
    },
  };
}
