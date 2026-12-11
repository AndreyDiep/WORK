# The Ultimate Y2K Pop Culture Quiz

A browser-based, 10-question trivia game with a glossy Y2K digital-magazine look. It turns early-2000s music, movies, internet culture, fashion, and gaming into a quick, shareable nostalgia challenge.

## Game concept

Players take a short trip through 2000s pop culture, choosing from four answers per question. Each question has a 20-second timer. After answering, players get immediate visual feedback and a short fact explaining the answer. A final score, percentage, and playful title make the result easy to share.

## Target audience

Gen Z players, approximately 18–27, plus anyone who loves early-2000s pop culture and internet nostalgia.

## Game mechanics

- Ten questions, with two easy, six medium, and two hard questions.
- Four randomized answer options per question; correct answer IDs remain attached to their options.
- A 20-second countdown for each question. Timeouts count as unanswered and incorrect.
- An answer must be selected before the next question is available. The first selection locks the answer and reveals the explanation.
- Results are scored out of 10 and presented as a percentage with one of four performance titles.
- Replay restarts the quiz without a page refresh. Score sharing uses the Web Share API where available and a clipboard fallback elsewhere.

## Technologies

- HTML5 for the page structure and accessible controls.
- CSS3 for the responsive layout, Y2K-inspired visuals, and reduced-motion support.
- Vanilla JavaScript for data validation, gameplay, scoring, timer, replay, and sharing.
- JSON for the independent question bank.

## JSON data structure

The `data/y2k_pop_quiz.json` file contains the game ID, title, language, and question array. Each question includes a unique ID, category, difficulty, question text, four `{ "id", "text" }` answer options, a `correct_answer` option ID, and an explanation. The app validates the question count, categories, difficulties, IDs, options, and correct-answer references before starting.

## Run locally

Because the game loads its question bank with `fetch()`, open it through a local web server rather than directly as a `file://` page.

### VS Code Live Server

1. Open the `y2k-pop-culture-quiz` folder in VS Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and choose **Open with Live Server**.

### Python local server

From a terminal, change to the project folder and run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Features and design decisions

- A cover-inspired intro screen, editorial quiz layout, and celebratory results screen keep the game feeling like a digital entertainment product rather than a form.
- Hot pink, lavender, chrome-inspired gradients, record-cover art, and restrained micro-interactions create the Y2K visual identity without requiring image downloads.
- Semantic sections, native buttons, visible keyboard focus, live feedback announcements, and reduced-motion support improve accessibility.
- The game validates the JSON before play and presents a useful retry/error screen if loading or data validation fails.
- All quiz content is separate from the interface, making it straightforward to update or extend the question bank.
