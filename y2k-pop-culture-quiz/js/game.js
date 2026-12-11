"use strict";

const QUESTION_TIME = 20;
const EXPECTED_QUESTION_COUNT = 10;

const screens = {
  intro: document.querySelector("#intro-screen"),
  quiz: document.querySelector("#quiz-screen"),
  result: document.querySelector("#result-screen"),
  error: document.querySelector("#error-screen"),
};

const elements = {
  playButton: document.querySelector("#play-button"),
  exitButton: document.querySelector("#exit-button"),
  retryButton: document.querySelector("#retry-button"),
  replayButton: document.querySelector("#replay-button"),
  shareButton: document.querySelector("#share-button"),
  resultBackLink: document.querySelector("#result-back-link"),
  questionCount: document.querySelector("#question-count"),
  category: document.querySelector("#category-pill"),
  progressTrack: document.querySelector(".progress-track"),
  progressFill: document.querySelector("#progress-fill"),
  difficulty: document.querySelector("#difficulty-label"),
  questionText: document.querySelector("#question-text"),
  answers: document.querySelector("#answers"),
  feedback: document.querySelector("#feedback"),
  feedbackTitle: document.querySelector("#feedback-title"),
  explanation: document.querySelector("#explanation"),
  nextButton: document.querySelector("#next-button"),
  keyboardHint: document.querySelector("#keyboard-hint"),
  timer: document.querySelector("#timer"),
  timerValue: document.querySelector("#timer-value"),
  finalScore: document.querySelector("#final-score"),
  scorePercent: document.querySelector("#score-percent"),
  resultTitle: document.querySelector("#result-title"),
  resultMessage: document.querySelector("#result-message"),
  shareStatus: document.querySelector("#share-status"),
  errorMessage: document.querySelector("#error-message"),
};

let questions = [];
let currentIndex = 0;
let score = 0;
let hasAnswered = false;
let timeRemaining = QUESTION_TIME;
let timerInterval = null;
let questionRun = [];

function showScreen(screenName) {
  Object.entries(screens).forEach(([name, screen]) => {
    const isActive = name === screenName;
    screen.classList.toggle("is-active", isActive);
    screen.hidden = !isActive;
  });
}

function validateQuizData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The quiz data must be a JSON object.");
  }
  if (typeof data.title !== "string" || !Array.isArray(data.questions)) {
    throw new Error("The quiz data is missing its title or questions.");
  }
  if (data.questions.length !== EXPECTED_QUESTION_COUNT) {
    throw new Error(`The quiz must contain exactly ${EXPECTED_QUESTION_COUNT} questions.`);
  }

  const questionIds = new Set();
  for (const [index, question] of data.questions.entries()) {
    const questionNumber = index + 1;
    if (!question || typeof question !== "object") {
      throw new Error(`Question ${questionNumber} is not a valid object.`);
    }
    if (typeof question.id !== "string" || !question.id.trim() || questionIds.has(question.id)) {
      throw new Error(`Question ${questionNumber} has a missing or duplicate ID.`);
    }
    questionIds.add(question.id);
    if (!["Music", "Movies & TV", "Internet Culture", "Fashion & Celebrities", "Gaming & Entertainment"].includes(question.category)) {
      throw new Error(`Question ${questionNumber} has an unsupported category.`);
    }
    if (!["easy", "medium", "hard"].includes(question.difficulty)) {
      throw new Error(`Question ${questionNumber} has an unsupported difficulty.`);
    }
    if (typeof question.question !== "string" || !question.question.trim() || typeof question.explanation !== "string" || !question.explanation.trim()) {
      throw new Error(`Question ${questionNumber} is missing its question or explanation.`);
    }
    if (!Array.isArray(question.options) || question.options.length !== 4) {
      throw new Error(`Question ${questionNumber} must have exactly four answer options.`);
    }
    const optionIds = new Set();
    for (const option of question.options) {
      if (!option || typeof option.id !== "string" || !option.id.trim() || optionIds.has(option.id) || typeof option.text !== "string" || !option.text.trim()) {
        throw new Error(`Question ${questionNumber} has an invalid or duplicate answer option.`);
      }
      optionIds.add(option.id);
    }
    if (typeof question.correct_answer !== "string" || !optionIds.has(question.correct_answer)) {
      throw new Error(`Question ${questionNumber} references a correct answer that does not exist.`);
    }
  }

  return data.questions;
}

async function loadQuestions() {
  showScreen("error");
  elements.errorMessage.textContent = "Loading the quiz...";
  elements.retryButton.disabled = true;
  try {
    const response = await fetch("data/y2k_pop_quiz.json");
    if (!response.ok) {
      throw new Error(`The quiz data request failed (${response.status}).`);
    }
    const data = await response.json();
    questions = validateQuizData(data);
    elements.errorMessage.textContent = "We couldn't load the quiz right now. Check your connection and try again.";
    elements.retryButton.disabled = false;
    showScreen("intro");
  } catch (error) {
    console.error("Unable to load quiz data:", error);
    elements.errorMessage.textContent = error instanceof SyntaxError
      ? "The quiz data file contains invalid JSON. Please check the data file and try again."
      : `We couldn't load a valid quiz. ${error.message}`;
    elements.retryButton.disabled = false;
    showScreen("error");
  }
}

function shuffleOptions(options) {
  const shuffled = [...options];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function startGame() {
  if (questions.length !== EXPECTED_QUESTION_COUNT) {
    loadQuestions();
    return;
  }
  clearInterval(timerInterval);
  currentIndex = 0;
  score = 0;
  questionRun = questions.map((question) => ({ ...question, options: shuffleOptions(question.options) }));
  showScreen("quiz");
  renderQuestion();
}

function renderQuestion() {
  clearInterval(timerInterval);
  hasAnswered = false;
  const question = questionRun[currentIndex];
  elements.questionCount.innerHTML = `${String(currentIndex + 1).padStart(2, "0")} <span>/ ${EXPECTED_QUESTION_COUNT}</span>`;
  elements.category.textContent = question.category.toUpperCase();
  elements.difficulty.textContent = `${question.difficulty.toUpperCase()} MODE · TRUST YOUR INSTINCTS`;
  elements.questionText.textContent = question.question;
  elements.progressTrack.setAttribute("aria-valuenow", String(currentIndex));
  elements.progressFill.style.width = `${(currentIndex / EXPECTED_QUESTION_COUNT) * 100}%`;
  elements.answers.replaceChildren();
  elements.feedback.hidden = true;
  elements.feedback.className = "feedback";
  elements.nextButton.disabled = true;
  elements.nextButton.querySelector("span").textContent = "Lock it in";
  elements.keyboardHint.innerHTML = 'Choose your answer to unlock the next question <span aria-hidden="true">↗</span>';

  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "answer-option";
    button.type = "button";
    button.dataset.answerId = option.id;
    button.setAttribute("aria-label", `Option ${String.fromCharCode(65 + index)}: ${option.text}`);
    const letter = document.createElement("span");
    letter.className = "answer-letter";
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = String.fromCharCode(65 + index);
    const text = document.createElement("span");
    text.className = "answer-text";
    text.textContent = option.text;
    button.append(letter, text);
    button.addEventListener("click", () => submitAnswer(option.id));
    elements.answers.append(button);
  });

  elements.questionText.focus();
  startTimer();
}

function startTimer() {
  timeRemaining = QUESTION_TIME;
  updateTimer();
  timerInterval = window.setInterval(() => {
    timeRemaining -= 1;
    updateTimer();
    if (timeRemaining <= 0) {
      clearInterval(timerInterval);
      if (!hasAnswered) submitAnswer(null);
    }
  }, 1000);
}

function updateTimer() {
  elements.timerValue.textContent = String(timeRemaining);
  elements.timer.setAttribute("aria-label", `${timeRemaining} seconds remaining`);
  elements.timer.classList.toggle("is-urgent", timeRemaining <= 5);
}

function submitAnswer(answerId) {
  if (hasAnswered) return;
  hasAnswered = true;
  clearInterval(timerInterval);
  const question = questionRun[currentIndex];
  const isCorrect = answerId === question.correct_answer;
  if (isCorrect) score += 1;

  elements.answers.querySelectorAll(".answer-option").forEach((button) => {
    button.disabled = true;
    const isChosen = button.dataset.answerId === answerId;
    const isAnswer = button.dataset.answerId === question.correct_answer;
    if (isAnswer) button.classList.add("is-correct");
    if (isChosen && !isCorrect) button.classList.add("is-incorrect");
    if (isChosen && isCorrect) button.classList.add("is-selected");
  });

  elements.feedback.hidden = false;
  elements.feedback.classList.add(isCorrect ? "is-correct" : "is-incorrect");
  elements.feedbackTitle.textContent = answerId === null ? "Time's up — the answer was..." : isCorrect ? "That's right, icon!" : "Not quite — the answer was...";
  document.querySelector(".feedback-icon").textContent = isCorrect ? "✦" : "↗";
  elements.explanation.textContent = question.explanation;
  elements.nextButton.disabled = false;
  elements.nextButton.querySelector("span").textContent = currentIndex === EXPECTED_QUESTION_COUNT - 1 ? "See my score" : "Next question";
  elements.keyboardHint.textContent = isCorrect ? "Okay, you know your stuff." : "A new memory unlocked.";
}

function showResults() {
  clearInterval(timerInterval);
  const percentage = Math.round((score / EXPECTED_QUESTION_COUNT) * 100);
  const result = score <= 3
    ? ["Y2K Time Traveler in Training", "Your time machine is warming up. Keep exploring the era — the best deep cuts are still ahead."]
    : score <= 6
      ? ["Pop Culture Casual", "You know the big hits, and there are a few more throwback rabbit holes waiting for you."]
      : score <= 8
        ? ["Certified Y2K Icon", "Low-rise confidence, high-score energy. Your 2000s credentials are absolutely showing."]
        : ["Living Y2K Encyclopedia", "You didn't just live the era — you archived it. The internet would like its historian back."];
  elements.finalScore.textContent = String(score);
  elements.scorePercent.textContent = `${percentage}% CULTURE LOADED`;
  elements.resultTitle.textContent = result[0];
  elements.resultMessage.textContent = result[1];
  elements.shareStatus.textContent = "";
  elements.progressTrack.setAttribute("aria-valuenow", String(EXPECTED_QUESTION_COUNT));
  elements.progressFill.style.width = "100%";
  showScreen("result");
  elements.replayButton.focus();
}

async function shareScore() {
  const shareText = `I scored ${score}/10 on The Ultimate Y2K Pop Culture Quiz — ${elements.resultTitle.textContent}! How well do you know the 2000s?`;
  try {
    if (navigator.share) {
      await navigator.share({ title: "The Ultimate Y2K Pop Culture Quiz", text: shareText, url: window.location.href });
      elements.shareStatus.textContent = "Your score is out in the world. Iconic.";
    } else if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(shareText);
      elements.shareStatus.textContent = "Score copied — go make it everyone's business.";
    } else {
      const copyArea = document.createElement("textarea");
      copyArea.value = shareText;
      copyArea.setAttribute("readonly", "");
      copyArea.style.position = "fixed";
      copyArea.style.opacity = "0";
      document.body.append(copyArea);
      copyArea.select();
      const copied = document.execCommand("copy");
      copyArea.remove();
      elements.shareStatus.textContent = copied
        ? "Score copied — go make it everyone's business."
        : "Sharing isn't available here. Take a screenshot and show off your score!";
    }
  } catch (error) {
    if (error.name === "AbortError") return;
    console.error("Unable to share quiz score:", error);
    elements.shareStatus.textContent = "We couldn't share that just now. Try again in a moment.";
  }
}

elements.playButton.addEventListener("click", startGame);
elements.exitButton.addEventListener("click", () => {
  clearInterval(timerInterval);
  showScreen("intro");
});
elements.retryButton.addEventListener("click", loadQuestions);
elements.replayButton.addEventListener("click", startGame);
elements.shareButton.addEventListener("click", shareScore);
elements.resultBackLink.addEventListener("click", (event) => {
  event.preventDefault();
  showScreen("intro");
});
elements.nextButton.addEventListener("click", () => {
  if (!hasAnswered) return;
  if (currentIndex === EXPECTED_QUESTION_COUNT - 1) {
    showResults();
  } else {
    currentIndex += 1;
    renderQuestion();
  }
});

loadQuestions();
