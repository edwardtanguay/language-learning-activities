---
name: generate-activity-prompt
description: Generate a rich, human-in-the-loop prompt for the create-activity skill given a CEFR proficiency level and target language (e.g., "/generate-activity-prompt B1 Italian").
---

# Generate Activity Prompt

This skill creates a detailed, engaging prompt designed to be fed into the `create-activity` skill, keeping the **human in the loop** so the user can review and refine the idea before generating the full worksheet.

## 1. Require Level and Target Language

- Required parameters: **proficiency level** (e.g., `A1`, `A2`, `B1`, `B2`, `C1`, `C2`) and **target language** (e.g., `Italian`, `French`, `Spanish`, `German`, `Dutch`, `English`, etc.).
- Example invocations:
  - `/generate-activity-prompt B1 Italian`
  - `/generate-activity-prompt A2 French`
  - `/generate-activity-prompt B2 Spanish`
- If the user omits either the level or the target language, **ask for the missing parameter(s)** before generating the prompt.

## 2. Choose a Fresh Topic (No Grammar History Check Required)

Before inventing the story and grammar focus:
1. You may briefly scan existing activities for that target language (e.g., `index.html` cards or `topics/` folders) to pick a fresh geographical region/route if helpful.
2. **You do not have to check whether a certain grammar topic has already been done** in existing activities — repeating or revisiting a grammar concept is completely fine.

## 3. Build an Interesting Prompt for `create-activity`

Compose a clear, well-structured prompt for `/create-activity` that includes **all** of the following elements:

1. **Level, Target Language & Regional Variety**:
   - Explicitly specify the CEFR level, target language, and a natural regional variety matching the setting.
2. **Geographical Story Plot**:
   - Invent an engaging, concrete story in which one or more characters travel or move through a real geographical space within a country where the target language is spoken, visiting **4–6 specific, real, named places** in a logical route so the journey feels vivid and mappable.
   - Examples of the kind of geographical movement to aim for:
     - **French**: traveling across the South of France (e.g., Marseille → Aix-en-Provence → Avignon → Arles → Nice)
     - **Italian**: hopping between 5 Italian islands (e.g., Ischia → Procida → Capri → Ponza → Ventotene, or Sicily's Aeolian Islands)
     - **Spanish**: an adventure in and around Madrid (e.g., Retiro → Lavapiés → Toledo → Segovia → Aranjuez)
     - **German**: a train/bike journey along the Rhine or through Bavaria, etc.
   - Give the character(s) a fun, memorable goal, mystery, or small challenge that ties the stops together naturally within ~400 words.
3. **Level-Appropriate Grammar Concept & Exercises**:
   - Select a concrete, high-impact grammar concept suited to the requested CEFR level and language (for example: all 35 Italian articulated prepositions for A2–B1 Italian; present or imperfect subjunctive for B1–B2 Spanish/French/Italian; two-way prepositions or Konjunktiv II for German; etc.).
   - Include explicit instructions in the generated prompt to:
     - **Weave the grammar concept naturally and thoroughly into the reading text** (covering all core forms where applicable, e.g., using all 35 articulated prepositions if that is the focus).
     - **Highlight every occurrence of that grammar concept in the reading text with a light dotted underline** (visually distinct from the soft background highlight used for the 10 vocabulary words).
     - **Create a Grammar Quiz section with 10 multiple-choice questions** testing the learner on that grammar concept, placed **immediately after the Deep Comprehension quiz** (before Vocabulary), with randomized balanced answer letters (`A`–`D`) and specific inline explanations for every choice styled identically to Deep Comprehension (pastel green `.correct-text` with green check for correct answers, pastel red `.wrong-text` with red X for wrong answers).
4. **3 Requested Visual Assets**:
   - **Activity Icon**: Ask `create-activity` to generate a clean, iconic square illustration for the activity (`icon-<foldername>.<ext>`).
   - **Geography Map (Section 1 Images)**: Ask `create-activity` to generate a clear, stylized map showing **all places mentioned in the story** plus nearby major cities, regions, or bodies of water for geographic context (with target-language labels).
   - **Grammar Infographic (Section 1 Images)**: Ask `create-activity` to generate a clear, memorable visual infographic explaining the target grammar concept in a way that helps learners remember and apply it (with target-language labels/examples).
   - **Fallback if Image Generation Is Unavailable**: Explicitly instruct `create-activity` that if it cannot produce the images directly, it should provide clear, ready-to-copy-and-paste image generation prompts for each of the three visual assets (Activity Icon, Geography Map, and Grammar Infographic) so the user can generate them externally.
5. **Audio Narration Voice Direction**:
   - Specify that the Lectura audio must always be read with a **dark, serious, intellectual voice** (either a woman or a man).
   - If the reading features **two distinct voices/speakers**, usually pair a **man and a woman** so they are clearly distinguishable; if the story calls for two women or two men, make sure their voices are clearly differentiated (e.g., distinct voice models, pitch, cadence, or tone).
6. **Quick Comprehension Quote Feedback & Open Discussion Persona**:
   - Specify that in the **Quick Comprehension** quiz, clicking any answer (**right or wrong**) must display the **exact verbatim quote from the reading text** that contains the answer.
   - Specify that the Google lookup hints on the **open discussion questions** at the end must always assume the reader is from **Germany** (`assume you are from Germany`).

## 4. Human-in-the-Loop Delivery

- Output the generated prompt cleanly (ready to review, edit, or pass directly to `/create-activity`).
- **Do NOT start generating the activity automatically.**
- Explicitly remind the user that they can **edit or request changes to any part of the prompt** (the plot, places, grammar focus, or image ideas) before running it, and ask whether they would like to proceed with `/create-activity` using this prompt (or revise it first).
