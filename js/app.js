(function () {
  const state = {
    grade: "grade4",
    articles: [],
    current: null,
    answered: false
  };

  const el = {
    gradeTabs: document.querySelectorAll(".grade-tab"),
    articleSelect: document.getElementById("articleSelect"),
    randomBtn: document.getElementById("randomBtn"),
    readingCard: document.getElementById("readingCard"),
    articleTitle: document.getElementById("articleTitle"),
    articleTag: document.getElementById("articleTag"),
    articleContent: document.getElementById("articleContent"),
    startAnswerBtn: document.getElementById("startAnswerBtn"),
    questionCard: document.getElementById("questionCard"),
    questionsBox: document.getElementById("questionsBox"),
    submitBtn: document.getElementById("submitBtn"),
    resultCard: document.getElementById("resultCard"),
    scoreText: document.getElementById("scoreText"),
    resultMsg: document.getElementById("resultMsg"),
    retryBtn: document.getElementById("retryBtn"),
    nextArticleBtn: document.getElementById("nextArticleBtn")
  };

  function getDataByGrade(grade) {
    if (grade === "grade8") return window.READING_DATA_GRADE8 || [];
    return window.READING_DATA_GRADE4 || [];
  }

  function init() {
    bindEvents();
    loadGrade("grade4");
  }

  function bindEvents() {
    el.gradeTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const grade = btn.dataset.grade;
        if (grade === state.grade) return;
        el.gradeTabs.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        loadGrade(grade);
      });
    });

    el.articleSelect.addEventListener("change", () => {
      const id = el.articleSelect.value;
      const found = state.articles.find((a) => a.id === id);
      if (found) renderArticle(found);
    });

    el.randomBtn.addEventListener("click", () => {
      if (!state.articles.length) return;
      const randomIndex = Math.floor(Math.random() * state.articles.length);
      renderArticle(state.articles[randomIndex]);
    });

    el.startAnswerBtn.addEventListener("click", () => {
      if (!state.current) return;
      state.answered = false;
      el.questionCard.classList.remove("hidden");
      el.resultCard.classList.add("hidden");
      renderQuestions(state.current.questions);
      el.questionCard.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    el.submitBtn.addEventListener("click", submitAnswers);

    el.retryBtn.addEventListener("click", () => {
      if (!state.current) return;
      state.answered = false;
      el.resultCard.classList.add("hidden");
      renderQuestions(state.current.questions);
      el.questionCard.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    el.nextArticleBtn.addEventListener("click", () => {
      if (!state.articles.length) return;
      const idx = state.articles.findIndex((a) => a.id === state.current.id);
      const next = state.articles[(idx + 1) % state.articles.length];
      renderArticle(next);
    });
  }

  function loadGrade(grade) {
    state.grade = grade;
    state.articles = getDataByGrade(grade);

    // 下拉列表
    el.articleSelect.innerHTML = "";
    state.articles.forEach((article) => {
      const opt = document.createElement("option");
      opt.value = article.id;
      opt.textContent = article.title;
      el.articleSelect.appendChild(opt);
    });

    if (state.articles.length) {
      renderArticle(state.articles[0]);
    } else {
      el.articleContent.textContent = "暂无该年级题库，请在对应 JS 文件中添加。";
    }
  }

  function renderArticle(article) {
    state.current = article;
    state.answered = false;

    el.articleSelect.value = article.id;
    el.articleTitle.textContent = article.title;
    el.articleTag.textContent = (state.grade === "grade8" ? "8年级" : "4年级") + " · " + (article.tag || "阅读");

    // 按换行渲染成段落
    el.articleContent.innerHTML = "";
    const paragraphs = article.content.split(/\n+/).filter(Boolean);
    paragraphs.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text.trim();
      el.articleContent.appendChild(p);
    });

    el.readingCard.classList.remove("hidden");
    el.questionCard.classList.add("hidden");
    el.resultCard.classList.add("hidden");
  }

  function renderQuestions(questions) {
    el.questionsBox.innerHTML = "";

    questions.forEach((item, qIndex) => {
      const box = document.createElement("div");
      box.className = "question";

      const title = document.createElement("p");
      title.className = "question-title";
      title.innerHTML = `<span class="question-index">${qIndex + 1}</span>${escapeHtml(item.q)}`;
      box.appendChild(title);

      const optionsWrap = document.createElement("div");
      optionsWrap.className = "options";

      item.options.forEach((optText, optIndex) => {
        const label = document.createElement("label");
        label.className = "option";
        label.dataset.q = qIndex;
        label.dataset.opt = optIndex;

        const input = document.createElement("input");
        input.type = "radio";
        input.name = `q-${qIndex}`;
        input.value = optIndex;
        input.addEventListener("change", () => {
          if (state.answered) return;
          optionsWrap.querySelectorAll(".option").forEach((o) => o.classList.remove("selected"));
          label.classList.add("selected");
        });

        const span = document.createElement("span");
        span.textContent = `${String.fromCharCode(65 + optIndex)}. ${optText}`;

        label.appendChild(input);
        label.appendChild(span);
        optionsWrap.appendChild(label);
      });

      box.appendChild(optionsWrap);

      const fb = document.createElement("div");
      fb.className = "feedback";
      fb.id = `feedback-${qIndex}`;
      box.appendChild(fb);

      el.questionsBox.appendChild(box);
    });

    el.submitBtn.disabled = false;
    el.submitBtn.textContent = "提交答案";
  }

  function submitAnswers() {
    if (!state.current || state.answered) return;
    const questions = state.current.questions;
    let correctCount = 0;

    questions.forEach((item, qIndex) => {
      const fb = document.getElementById(`feedback-${qIndex}`);
      const selected = document.querySelector(`input[name="q-${qIndex}"]:checked`);

      const optionEls = el.questionsBox.querySelectorAll(`.option[data-q="${qIndex}"]`);

      // 高亮正确项和错误项
      optionEls.forEach((optEl) => {
        const idx = Number(optEl.dataset.opt);
        if (idx === item.answer) optEl.classList.add("correct");
        else optEl.classList.remove("correct");
        if (selected && Number(selected.value) === idx && idx !== item.answer) {
          optEl.classList.add("wrong");
        }
        const input = optEl.querySelector("input");
        if (input) input.disabled = true;
      });

      fb.className = "feedback show";
      if (!selected) {
        fb.classList.add("no");
        fb.textContent = `未作答。正确答案：${String.fromCharCode(65 + item.answer)}。解析：${item.explain || ""}`;
        return;
      }

      const chosen = Number(selected.value);
      if (chosen === item.answer) {
        correctCount++;
        fb.classList.add("ok");
        fb.textContent = `回答正确 ✅ 解析：${item.explain || ""}`;
      } else {
        fb.classList.add("no");
        fb.textContent = `回答错误 ❌ 正确答案：${String.fromCharCode(65 + item.answer)}。解析：${item.explain || ""}`;
      }
    });

    state.answered = true;
    el.submitBtn.disabled = true;
    el.submitBtn.textContent = "已提交";

    showResult(correctCount, questions.length);
  }

  function showResult(correct, total) {
    el.resultCard.classList.remove("hidden");
    el.scoreText.innerHTML = `${correct} <small>/ ${total} 题</small>`;

    const rate = total ? correct / total : 0;
    let msg = "继续加油，多读几遍文章会更棒！";
    if (rate === 1) msg = "太厉害了，全部答对！阅读理解能力很棒 🎉";
    else if (rate >= 0.7) msg = "很不错，大部分都理解到位了，再接再厉！";
    else if (rate >= 0.5) msg = "有一定理解，建议回看文章关键句。";

    el.resultMsg.textContent = msg;
    el.resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
