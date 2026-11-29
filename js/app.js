// ================================
// Game Configuration
// ================================

const defaultColours = [
  { name: "Red", value: "#FF5C5C" },
  { name: "Orange", value: "#FFA64D" },
  { name: "Yellow", value: "#FFE066" },
  { name: "Green", value: "#65D98A" },
  { name: "Blue", value: "#5C9DFF" },
  { name: "Purple", value: "#B58AFF" },
];

let secretCode = ["red", "blue", "red", "green"];

// ================================
// Current Guess
// ================================

const codeLength = 4;

let currentGuess = Array(codeLength).fill(null);
let activePegIndex = 0;
let currentAttempt = 0;
let gameOver = false;
const totalAttempts = 10;
let hasWon = false;

const guessList = document.querySelector("#guessList");

const colourOptions = document.querySelector("#colourOptions");

const clearGuessButton = document.querySelector("#clearGuess");
const submitGuessButton = document.querySelector("#submitGuess");
const newGameButton = document.querySelector("#newGame");
const confettiContainer = document.querySelector("#confettiContainer");

// Modal Constants
const gameResultModal = document.querySelector("#gameResultModal");
const resultTitle = document.querySelector("#resultTitle");
const resultMessage = document.querySelector("#resultMessage");
const secretCodeReveal = document.querySelector("#secretCodeReveal");
const closeResultModalButton = document.querySelector("#closeResultModal");

// Easter Eggs!
let mysteryClickCount = 0;
const mysteryRevealCount = 4;

// ================================
// Colour Picker
// ================================

function renderColourOptions(colours) {
  if (!colourOptions) {
    return;
  }

  colourOptions.innerHTML = "";

  colours.forEach((colour) => {
    const button = document.createElement("button");

    button.className = "colour-option";
    button.type = "button";
    button.dataset.color = colour.name.toLowerCase();
    button.setAttribute("aria-label", colour.name);
    button.style.backgroundColor = colour.value;

    colourOptions.appendChild(button);
  });
}

renderColourOptions(defaultColours);

// ================================
// Guess History
// ================================

function renderGuessRows() {
  if (!guessList) {
    return;
  }

  guessList.innerHTML = "";

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    const row = document.createElement("div");
    row.className = attempt === 1 ? "guess-row active" : "guess-row";

    // Attempt number
    const number = document.createElement("span");
    number.className = "guess-number";
    number.textContent = attempt;

    // Guess pegs
    const guessPegs = document.createElement("div");
    guessPegs.className = "guess-pegs";

    for (let i = 0; i < 4; i++) {
      const peg = document.createElement("button");

      peg.className = "guess-peg";
      peg.type = "button";
      peg.dataset.index = i;
      peg.setAttribute("aria-label", `Guess slot ${i + 1}`);

      guessPegs.appendChild(peg);
    }

    // Feedback pegs
    const feedbackPegs = document.createElement("div");
    feedbackPegs.className = "feedback-pegs";

    for (let i = 0; i < 4; i++) {
      const peg = document.createElement("div");
      peg.className = "feedback-peg";
      feedbackPegs.appendChild(peg);
    }

    row.appendChild(number);
    row.appendChild(guessPegs);
    row.appendChild(feedbackPegs);

    guessList.appendChild(row);
  }
}

renderGuessRows();

// ================================
// Render Current Guess
// ================================

function renderCurrentGuess() {
  const activeRow = guessList.querySelector(".guess-row.active");

  if (!activeRow) {
    return;
  }

  const pegs = activeRow.querySelectorAll(".guess-peg");

  pegs.forEach((peg, index) => {
    const selectedColour = defaultColours.find(
      (colour) => colour.name.toLowerCase() === currentGuess[index],
    );

    peg.style.backgroundColor = selectedColour
      ? selectedColour.value
      : "transparent";

    peg.classList.toggle("selected", index === activePegIndex);
  });

  submitGuessButton.disabled = currentGuess.some((colour) => colour === null);
}

// ================================
// Colour Selection
// ================================

colourOptions.addEventListener("click", (event) => {
  if (gameOver) return;
  const button = event.target.closest(".colour-option");

  if (!button) {
    return;
  }

  const selectedColour = button.dataset.color;

  currentGuess[activePegIndex] = selectedColour;

  // Move to the next empty peg
  const nextEmptyIndex = currentGuess.findIndex(
    (colour, index) => colour === null && index > activePegIndex,
  );

  if (nextEmptyIndex !== -1) {
    activePegIndex = nextEmptyIndex;
  } else {
    activePegIndex = currentGuess.findIndex((colour) => colour === null);

    if (activePegIndex === -1) {
      activePegIndex = codeLength - 1;
    }
  }

  renderCurrentGuess();
});

// ================================
// Edit Guess Peg
// ================================

guessList.addEventListener("click", (event) => {
  const peg = event.target.closest(".guess-peg");

  if (!peg) {
    return;
  }

  const row = peg.closest(".guess-row");

  // Only allow editing the active row
  if (!row.classList.contains("active")) {
    return;
  }

  activePegIndex = Number(peg.dataset.index);

  renderCurrentGuess();
});

// ================================
// Clear Guess
// ================================

clearGuessButton.addEventListener("click", () => {
  currentGuess = Array(codeLength).fill(null);
  activePegIndex = 0;

  renderCurrentGuess();
});

// ================================
// Submit Guess
// ================================
submitGuessButton.addEventListener("click", () => {
  const rows = guessList.querySelectorAll(".guess-row");
  const activeRow = rows[currentAttempt];

  if (!activeRow) {
    return;
  }

  const feedback = calculateFeedback(secretCode, currentGuess);

  renderFeedback(activeRow, feedback);

  // Check for a win
  hasWon = feedback.every((result) => result === "black");

  if (hasWon) {
    toggleGameOver(true);
    activeRow.classList.add("winning");
    const attemptNumber = activeRow.querySelector(".guess-number");
    attemptNumber.textContent += " 🎉";
    launchConfetti();
    showGameResult(
      "🎉 You cracked the code!",
      `You solved it in ${currentAttempt + 1} attempts!`,
    );
    return;
  }

  // Mark current row as completed
  activeRow.classList.remove("active");
  activeRow.classList.add("completed");

  // Move to next attempt
  currentAttempt++;

  if (currentAttempt < totalAttempts) {
    rows[currentAttempt].classList.add("active");

    // Reset current guess
    currentGuess = Array(codeLength).fill(null);
    activePegIndex = 0;

    renderCurrentGuess();
  } else {
    toggleGameOver(true);

    mysteryClickCount = 0;

    showGameResult("Game Over!", "The code remains a mystery…");

    resultMessage.classList.add("mystery");
  }
});

// ================================
// New Game
// ================================

newGameButton.addEventListener("click", () => {
  confettiContainer.innerHTML = "";
  currentGuess = Array(codeLength).fill(null);
  activePegIndex = 0;
  currentAttempt = 0;

  renderGuessRows();
  renderCurrentGuess();
  toggleGameOver(false);
  secretCode = generateSecretCode();
  mysteryClickCount = 0;
  resultMessage.classList.remove("mystery");
  gameResultModal.classList.remove("show");
});

// ================================
// Mastermind Feedback
// ================================

function calculateFeedback(secretCode, guess) {
  const unMatchCode = [...secretCode];
  const feedback = [];

  // Check each guessed colour
  for (let i = 0; i < codeLength; i++) {
    // Correct colour and position
    if (guess[i] === secretCode[i]) {
      feedback.push("black");

      const index = unMatchCode.indexOf(guess[i]);
      unMatchCode.splice(index, 1);

      // Correct colour, wrong position
    } else {
      const index = unMatchCode.indexOf(guess[i]);

      if (index !== -1) {
        feedback.push("white");
        unMatchCode.splice(index, 1);
      } else {
        feedback.push(null);
      }
    }
  }

  return feedback;
}

// ================================
// Render Feedback
// ================================

function renderFeedback(row, feedback) {
  const pegs = row.querySelectorAll(".feedback-peg");

  pegs.forEach((peg, index) => {
    const result = feedback[index];

    // Reset existing styling
    peg.classList.remove("black", "white");

    if (result === "black") {
      peg.classList.add("black");
    } else if (result === "white") {
      peg.classList.add("white");
    }
  });
}

function toggleGameOver(isGameOver) {
  gameOver = isGameOver;

  clearGuessButton.hidden = isGameOver;
  submitGuessButton.hidden = isGameOver;
  newGameButton.hidden = !isGameOver;
}

function generateSecretCode() {
  const secret = [];

  for (let i = 0; i < codeLength; i++) {
    const randomIndex = Math.floor(Math.random() * defaultColours.length);

    secret.push(defaultColours[randomIndex].name.toLowerCase());
  }

  return secret;
}

function launchConfetti() {
  const colours = ["#80F7F9", "#B5E5AE", "#FFBDD9", "#FFE066", "#B58AFF"];

  for (let i = 0; i < 100; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";

    piece.style.left = `${Math.random() * 100}%`;
    piece.style.backgroundColor =
      colours[Math.floor(Math.random() * colours.length)];

    piece.style.animationDelay = `${Math.random() * 2}s`;
    piece.style.animationDuration = `${2 + Math.random() * 2}s`;

    piece.addEventListener("animationend", () => {
      piece.remove();
    });

    confettiContainer.appendChild(piece);
  }
}

// ================================
// Modal
// ================================

closeResultModalButton.addEventListener("click", () => {
  gameResultModal.classList.remove("show");
});

function showGameResult(title, message) {
  resultTitle.textContent = title;
  resultMessage.textContent = message;

  renderSecretCode();

  gameResultModal.classList.add("show");
}

function renderSecretCode() {
  secretCodeReveal.innerHTML = "";
  if (!hasWon && mysteryClickCount != mysteryRevealCount) {
    return;
  }

  secretCode.forEach((colourName) => {
    const colour = defaultColours.find(
      (colour) => colour.name.toLowerCase() === colourName,
    );

    const peg = document.createElement("div");
    peg.className = "secret-code-peg";
    peg.style.backgroundColor = colour.value;

    secretCodeReveal.appendChild(peg);
  });
}

resultMessage.addEventListener("click", () => {
  if (!resultMessage.classList.contains("mystery")) return;

  mysteryClickCount++;

  if (mysteryClickCount === mysteryRevealCount) {
    renderSecretCode();

    resultMessage.textContent = "Curiosity got the better of you, huh? 👀";
    resultMessage.classList.remove("mystery");
  }
});
