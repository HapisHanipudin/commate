import { logError } from "./log";

export const EMBEDDING_MODEL = "@cf/baai/bge-m3";

/**
 * Null when Workers AI is unavailable or out of quota. Matching then falls back
 * to skills, so a failure here must never fail the request.
 */
export const embed = async (ai: Ai, text: string): Promise<number[] | null> => {
  try {
    const output = await ai.run(EMBEDDING_MODEL, { text: [text], truncate_inputs: true });
    return ("data" in output && output.data?.[0]) || null;
  } catch (error) {
    logError("embedding failed", error);
    return null;
  }
};
