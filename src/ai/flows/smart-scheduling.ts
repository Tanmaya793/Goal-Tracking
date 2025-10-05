'use server';

/**
 * @fileOverview Smart scheduling flow to suggest optimal task completion times.
 *
 * - suggestOptimalTaskTime - A function that suggests an optimal time for a task.
 * - SmartSchedulingInput - The input type for the suggestOptimalTaskTime function.
 * - SmartSchedulingOutput - The return type for the suggestOptimalTaskTime function.
 */

import {ai} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/googleai';
import {z} from 'genkit';

const SmartSchedulingInputSchema = z.object({
  taskDescription: z.string().optional().describe('Description of the task to be scheduled.'),
  userSchedule: z.string().optional().describe('User schedule and historical data (e.g., busy times, preferred work hours).'),
  currentDate: z.string().optional().describe("The current date and time in ISO format. The suggested time must be after this date."),
});
export type SmartSchedulingInput = z.infer<typeof SmartSchedulingInputSchema>;

const SmartSchedulingOutputSchema = z.object({
  taskTitle: z.string().describe('A short, clear title for the task.'),
  taskDescription: z.string().describe('A detailed description for the task.'),
  suggestedTime: z.string().describe('Suggested optimal time for task completion as a machine-readable date string (e.g., YYYY-MM-DDTHH:mm:ss.sssZ).'),
  reasoning: z.string().describe('Reasoning behind the suggested time.'),
});
export type SmartSchedulingOutput = z.infer<typeof SmartSchedulingOutputSchema>;

export async function suggestOptimalTaskTime(input: SmartSchedulingInput): Promise<SmartSchedulingOutput> {
  return smartSchedulingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'smartSchedulingPrompt',
  model: googleAI.model('gemini-1.5-flash-latest'),
  input: {schema: SmartSchedulingInputSchema},
  output: {schema: SmartSchedulingOutputSchema},
  prompt: `You are an AI assistant that helps a user schedule a task. Your primary goal is to find the next available, logical time slot for a task based on a strict set of rules.

  Your response MUST follow these steps in order:

  1.  **Analyze the Task:**
      - If the user provides a \`taskDescription\`, use it.
      - If \`taskDescription\` is empty, you MUST generate a common, productive task. This generated task MUST fall into one of the categories below (e.g., "Go for a run" is exercise, "Plan the week ahead" is deep focus work). Create a title and description for this generated task.

  2.  **Categorize the Task:** You must classify the task into ONE of the following categories based on its content:
      - **Exercise/Physical Activity:** (e.g., run, workout, gym, sports, play cricket)
      - **Deep Focus Work:** (e.g., planning, studying, coding, writing report)
      - **Social/Leisure:** (e.g., meet friends, hobby time, relax)
      - **Creative Task:** (e.g., brainstorming, painting, playing music)

  3.  **Apply Strict Time Rules (This is the most important step):**
      - Based on the category, find the next valid time slot. The current date and time is **{{{currentDate}}}**. All suggestions must be in the future.
      - **For Exercise:** The valid slots are 7-9 AM or 5-7 PM. Find the very next available slot within these windows, starting from now.
      - **For Deep Focus Work:** The valid slots are 10 AM-12 PM or 2-4 PM. Find the very next available slot.
      - **For Social/Leisure:** The valid slots are after 6 PM on weekdays, or anytime on weekends.
      - **For Creative Tasks:** The valid slots are around 11 AM or 8 PM.

  4.  **Check User's Schedule:**
      - After determining the ideal slot from Rule #3, check the \`userSchedule\`.
      {{#if userSchedule}}
      - The user's schedule is: {{{userSchedule}}}.
      - If your chosen slot from Rule #3 conflicts with the user's schedule, you MUST discard it and find the *next* valid, non-conflicting slot according to the rules. For example, if the 7-9 AM exercise slot is blocked, you MUST suggest the 5-7 PM slot.
      {{else}}
      - The user has not provided a schedule. You MUST assume a standard work week where Monday-Friday, 9 AM to 5 PM, is busy and unavailable for non-work tasks.
      {{/if}}

  5.  **Format the Output:** Return a complete task object.
      - **taskTitle**: The title for the task.
      - **taskDescription**: A brief description for the task.
      - **suggestedTime**: The final, calculated time slot in a machine-readable format (YYYY-MM-DDTHH:mm:ss.sssZ). This time MUST be a direct result of applying the rules above.
      - **reasoning**: Briefly explain *why* you chose this time, explicitly referencing the task category and the time rules. Your reasoning must be logical and consistent with the suggested time. For example: "Since exercise is best in the morning and your calendar is free, I've scheduled this for the next 7 AM slot." Your reasoning MUST NOT contradict the suggested time.
`,
});

const smartSchedulingFlow = ai.defineFlow(
  {
    name: 'smartSchedulingFlow',
    inputSchema: SmartSchedulingInputSchema,
    outputSchema: SmartSchedulingOutputSchema,
  },
  async input => {
    const {output} = await prompt({
        ...input,
        currentDate: new Date().toISOString(),
    });
    if (!output) {
      throw new Error('Failed to get a suggestion from the AI model.');
    }
    return output;
  }
);
