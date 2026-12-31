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

## 2. Research a Real, Recent News Story (Default) & Choose a Fresh Topic

Before building the story and grammar focus:
1. **Default to Real Recent News (`search_web`)**: Unless the user explicitly asks for fiction, **always search the web for a real, recent news story, cultural event, book release, exhibition, festival, scientific discovery, travel/infrastructure project, or regional initiative** from a country or region where the target language is spoken.
2. **Real People, Places, Books & Facts Only**: Ground the activity in **verifiable real-world details** — real places, real people (authors, artists, researchers, journalists, organizers, historical or public figures), real books/films/exhibitions, real dates, and real institutions. Do **not** invent fictional protagonists, made-up book titles, or fabricated events unless the user explicitly requests fiction.
3. You may briefly scan existing activities for that target language (e.g., `index.html` cards or `activities/` folders) to pick a fresh region or topic if helpful.
4. **You do not have to check whether a certain grammar topic has already been done** in existing activities — repeating or revisiting a grammar concept is completely fine.

## 3. Build an Interesting Prompt for `create-activity`

Compose a clear, well-structured prompt for `/create-activity` that includes **all** of the following elements:

1. **Level, Target Language & Regional Variety**:
   - Explicitly specify the CEFR level, target language, and a natural regional variety matching the setting.
2. **Real-World Story Grounded in Recent News & Geography**:
   - Base the ~400-word reading passage on **real events found online in recent news**, naming **real places, real people, real books/works, real organizations, and verifiable facts** (never invented characters or fabricated titles unless the user explicitly asks for fiction).
   - Anchor the real event in a vivid, mappable geographical space within a country or region where the target language is spoken — ideally connecting **4–6 specific, real, named places** (e.g., cities, regions, landmarks, venues, or stops along a real tour, exhibition circuit, rail line, or news event).
   - Include the key real facts (who, what, when, where) and the verified source URL(s) in the prompt so `create-activity` can stay accurate and **always** populate the required `relatedLinks` ("Further Links") section with 3–6 verified target-language links.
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
