(() => {
  for (const list of document.querySelectorAll(".practice-options[data-practice-correct]")) {
    const options = [...list.querySelectorAll("button[data-practice-option]")];
    const correct = options[Number(list.dataset.practiceCorrect)];
    const answer = document.getElementById(correct?.getAttribute("aria-controls"));
    const feedback = list.nextElementSibling;
    const result = feedback?.querySelector("[data-practice-result]");
    const reset = feedback?.querySelector(".practice-reset");
    if (!correct || !answer || !result || !reset) continue;

    let selected = null;
    for (const option of options) {
      option.disabled = false;
      option.addEventListener("click", () => {
        if (selected) return;
        selected = option;
        const isCorrect = selected === correct;

        for (const candidate of options) {
          candidate.setAttribute("aria-disabled", "true");
          candidate.setAttribute("aria-pressed", String(candidate === selected));
          if (candidate !== selected) candidate.tabIndex = -1;
          const indicator = candidate.querySelector(".practice-option-result");
          if (candidate === correct || candidate === selected) {
            candidate.dataset.result = candidate === correct ? "correct" : "incorrect";
            indicator.textContent = candidate === correct ? "정답" : "선택한 오답";
            indicator.hidden = false;
          }
        }
        const correctLabel = correct.querySelector(".practice-option-label").textContent;
        result.textContent = isCorrect ? "정답입니다." : `오답입니다. 정답은 ${correctLabel}입니다.`;
        result.dataset.result = isCorrect ? "correct" : "incorrect";
        reset.hidden = false;
        answer.open = true;
      });
    }

    reset.addEventListener("click", () => {
      const previous = selected;
      selected = null;
      for (const option of options) {
        delete option.dataset.result;
        option.setAttribute("aria-pressed", "false");
        option.removeAttribute("aria-disabled");
        option.removeAttribute("tabindex");
        const indicator = option.querySelector(".practice-option-result");
        indicator.hidden = true;
        indicator.textContent = "";
      }
      result.textContent = "";
      delete result.dataset.result;
      reset.hidden = true;
      answer.open = false;
      previous?.focus({ preventScroll: true });
    });
  }
})();
