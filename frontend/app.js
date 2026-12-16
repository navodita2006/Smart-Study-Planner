const API_BASE_URL = "https://smart-study-planner-8n4t.onrender.com";

const form = document.getElementById("planner-form");
const generateBtn = document.getElementById("generate-btn");
const statusMsg = document.getElementById("status-msg");
const resultsSection = document.getElementById("results-section");
const subjectTitle = document.getElementById("subject-title");
const schedulePanel = document.getElementById("schedule-panel");
const quizPanel = document.getElementById("quiz-panel");
const tabButtons = document.querySelectorAll(".tab");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const target = btn.dataset.tab;
    schedulePanel.classList.toggle("hidden", target !== "schedule");
    quizPanel.classList.toggle("hidden", target !== "quiz");
  });
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const syllabusText = document.getElementById("syllabus-text").value.trim();
  const daysAvailable = Number(document.getElementById("days-available").value);
  const dailyHours = Number(document.getElementById("daily-hours").value);

  generateBtn.disabled = true;
  statusMsg.classList.remove("error");
  statusMsg.textContent = "Generating your study schedule and quiz...";

  try {
    const response = await fetch(`${API_BASE_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        syllabus_text: syllabusText,
        days_available: daysAvailable,
        daily_hours: dailyHours,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || `Request failed (${response.status})`);
    }

    renderResults(data);
    resultsSection.classList.remove("hidden");
    statusMsg.textContent = "Plan ready!";
  } catch (err) {
    statusMsg.classList.add("error");
    statusMsg.textContent = err.message || "Could not reach backend server.";
  } finally {
    generateBtn.disabled = false;
  }
});

function renderResults(data) {
  subjectTitle.textContent = data.subject_title || "Study Plan";

  const schedule = Array.isArray(data.schedule) ? data.schedule : [];
  schedulePanel.innerHTML = schedule
    .map(
      (item) => `
      <article class="day-card">
        <div class="day-title">Day ${item.day}: ${escapeHtml(item.focus_topic)}</div>
        <ul class="subtopics">
          ${(item.subtopics || []).map((sub) => `<li>${escapeHtml(sub)}</li>`).join("")}
        </ul>
        <p class="task"><strong>Actionable Task:</strong> ${escapeHtml(item.actionable_task)}</p>
      </article>
    `
    )
    .join("");

  const quiz = Array.isArray(data.quiz) ? data.quiz : [];
  quizPanel.innerHTML = quiz
    .map(
      (q, qIdx) => `
      <article class="quiz-card" data-question-index="${qIdx}">
        <p><strong>Q${qIdx + 1}.</strong> ${escapeHtml(q.question)}</p>
        <div class="options">
          ${(q.options || [])
            .map(
              (opt, optIdx) => `
              <button
                type="button"
                class="option-btn"
                data-q="${qIdx}"
                data-opt="${optIdx}"
                data-correct="${q.correct_index}"
              >${escapeHtml(opt)}</button>
            `
            )
            .join("")}
        </div>
        <p class="explanation hidden" id="exp-${qIdx}">${escapeHtml(q.explanation || "")}</p>
      </article>
    `
    )
    .join("");

  quizPanel.querySelectorAll(".option-btn").forEach((optBtn) => {
    optBtn.addEventListener("click", () => {
      const qIdx = Number(optBtn.dataset.q);
      const picked = Number(optBtn.dataset.opt);
      const correct = Number(optBtn.dataset.correct);
      const card = quizPanel.querySelector(`.quiz-card[data-question-index="${qIdx}"]`);
      const expEl = document.getElementById(`exp-${qIdx}`);

      card.querySelectorAll(".option-btn").forEach((b, idx) => {
        b.classList.remove("correct", "wrong");
        if (idx === correct) b.classList.add("correct");
        else if (idx === picked) b.classList.add("wrong");
      });

      if (expEl) expEl.classList.remove("hidden");
    });
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
