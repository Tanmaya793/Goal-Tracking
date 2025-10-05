
'use server';

import { suggestOptimalTaskTime, type SmartSchedulingInput, type SmartSchedulingOutput } from "@/ai/flows/smart-scheduling";

export async function getSmartSchedulingSuggestion(
  input: SmartSchedulingInput
): Promise<SmartSchedulingOutput> {
  return await suggestOptimalTaskTime(input);
}
