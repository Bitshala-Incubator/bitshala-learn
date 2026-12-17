(() => {
  "use strict";

  const dataNode = document.querySelector("#lesson-data");
  const main = document.querySelector("#lesson");
  const reader = document.querySelector("#byte-reader");
  if (!dataNode || !main || !reader || !window.LessonEngine) return;

  const lesson = JSON.parse(dataNode.textContent);
  const sectionLabel = reader.querySelector("[data-byte-section]");
  const countLabel = reader.querySelector("[data-byte-count]");
  const fill = reader.querySelector("[data-byte-fill]");
  const status = reader.querySelector("[data-byte-status]");
  const previous = reader.querySelector("[data-byte-prev]");
  const next = reader.querySelector("[data-byte-next]");
  const progressKey = `bitshala-learn:${lesson.id}`;

  const paragraphGroups = {
    whatkey: { 0: [[0, 1]] },
    twokeys: { 0: [[0], [1]], 2: [[0]] },
    whyreveal: { 0: [[0, 1]] },
    notaddress: { 0: [[0], [1]] },
    proveit: { 0: [[0], [1]] },
    end5: { 0: [[0, 1]] },
    unfamiliar: { 0: [[0, 1]] },
    fourlayers: { 0: [[0], [1]] },
    p2pk3: { 0: [[0, 1]] },
    p2pkh3: { 0: [[0], [1]] },
    p2sh3: { 0: [[0, 1]] },
    segwitv0: { 0: [[0], [1]] },
    taproot3: { 0: [[0], [1]] },
    clueproof: { 0: [[0, 1]] },
    wrap2: { 0: [[0]] },
  };

  const sections = [...main.querySelectorAll(":scope > section")];
  const steps = [];
  let nextLessonTemplate = null;
  let nextLessonBlock = null;
  const exerciseTitles = {
    KeyPlayground: "Watch the Key Pairs Form",
    ShareOrSecret: "Sort Safe and Secret Information",
    TraceChain: "Trace the Authorization Chain",
    ReverseAttempt: "Test What Can Be Reversed",
    CodeFill: "Complete the Key Derivation Code",
    FillBlanks: "Check the Key Concepts",
    FollowPayment: "Order a P2PKH Payment",
    ChoosePattern: "Choose the Spending Pattern",
    DebugWallet: "Fix the Address Classifier",
    InvestigateError: "Investigate the Changed Address",
    WalletReview: "Review the Addresses",
  };

  const isActivity = (block) =>
    ["widget", "reflect", "choice", "quiz"].includes(block.type);

  const activityIdFor = (block) => {
    if (!isActivity(block)) return null;
    return block.type === "quiz"
      ? block.questionIds.map((id) => `q:${id}`)
      : block.id;
  };

  const makeExercise = (sectionData, block, activity, leadIn = null) => {
    const card = document.createElement("div");
    card.className = "byte-exercise";

    const heading = document.createElement("h3");
    heading.className = "byte-exercise-heading";
    const exerciseTitle =
      block.title ||
      block.props?.title ||
      exerciseTitles[block.name] ||
      sectionData.title;
    heading.textContent = `Exercise: ${exerciseTitle}`;
    card.append(heading);

    if (leadIn) {
      const description = document.createElement("div");
      description.className = "byte-exercise-description";
      description.append(leadIn);
      card.append(description);
    } else if (block.instruction || block.props?.instruction) {
      const description = document.createElement("p");
      description.className = "byte-exercise-description";
      description.textContent = block.instruction || block.props.instruction;
      card.append(description);
    } else if (block.type === "reflect") {
      const description = document.createElement("p");
      description.className = "byte-exercise-description";
      description.textContent =
        "Respond to the prompt, then compare your answer with the example.";
      card.append(description);
    }

    const content = document.createElement("div");
    content.className = "byte-exercise-content";
    content.append(activity);
    card.append(content);
    return card;
  };

  lesson.sections.forEach((sectionData, sectionIndex) => {
    const sectionElement = sections[sectionIndex];
    if (!sectionElement) return;

    const children = [...sectionElement.children];
    const sectionLabelElement = children[0];
    const headingElement = children[1];
    const originalBlocks = children.slice(2);
    const sectionSteps = [];

    for (
      let blockIndex = 0;
      blockIndex < sectionData.blocks.length;
      blockIndex++
    ) {
      const block = sectionData.blocks[blockIndex];
      const original = originalBlocks[blockIndex];
      if (!original) continue;

      if (block.type === "text") {
        const paragraphs = [...original.querySelectorAll(":scope > p")];
        if (paragraphs.length) {
          const groups =
            paragraphGroups[sectionData.id]?.[blockIndex] ||
            paragraphs.map((_, index) => [index]);

          groups.forEach((indices) => {
            const content = document.createElement("div");
            content.className = original.className;
            indices.forEach((index) => {
              if (paragraphs[index]) content.append(paragraphs[index]);
            });
            sectionSteps.push({ content, block, activityId: null });
          });
          continue;
        }
      }

      if (isActivity(block)) {
        sectionSteps.push({
          content: makeExercise(sectionData, block, original),
          block,
          activityId: activityIdFor(block),
        });
      } else if (block.type === "next") {
        nextLessonTemplate = original.cloneNode(true);
        nextLessonBlock = block;
      } else {
        sectionSteps.push({ content: original, block, activityId: null });
      }
    }

    sectionElement.replaceChildren(sectionLabelElement, headingElement);
    sectionSteps.forEach(({ content, block, activityId }) => {
      const stepElement = document.createElement("div");
      stepElement.className = "byte-step";
      stepElement.hidden = true;
      stepElement.append(content);
      sectionElement.append(stepElement);

      steps.push({
        sectionElement,
        stepElement,
        sectionId: lesson.id,
        block,
        activityId: activityId ?? activityIdFor(block),
      });
    });
  });

  if (!steps.length) return;

  if (nextLessonTemplate) {
    const finalSection = sections[sections.length - 1];
    const nextLessonStep = document.createElement("div");
    nextLessonStep.className = "byte-step";
    nextLessonStep.hidden = true;
    nextLessonStep.append(nextLessonTemplate);
    finalSection.append(nextLessonStep);
    steps.push({
      sectionElement: finalSection,
      stepElement: nextLessonStep,
      sectionId: lesson.id,
      block: nextLessonBlock,
      activityId: null,
    });
  }

  main.classList.add("byte-reader-active");
  document.body.classList.toggle("lesson-reader-41", lesson.id === "4.1");
  document.querySelector("#prog")?.setAttribute("hidden", "");
  document.querySelector("#bar")?.setAttribute("hidden", "");
  sectionLabel.textContent = `Lesson ${lesson.id} | ${lesson.title}`;

  let current = 0;
  let completed = false;
  let activityPoll = null;

  const activityIsComplete = (id) => {
    if (!id) return true;
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey) || "{}");
      return Array.isArray(id)
        ? id.every((activityId) => saved[activityId])
        : Boolean(saved[id]);
    } catch {
      return false;
    }
  };

  const updateControls = () => {
    const step = steps[current];
    const activityDone = activityIsComplete(step.activityId);
    const atEnd = current === steps.length - 1;

    previous.disabled = current === 0;
    next.disabled = Boolean(step.activityId && !activityDone) || completed;
    next.textContent = completed
      ? "Completed"
      : atEnd
        ? "Complete lesson"
        : "Continue";

    if (completed) {
      status.textContent = `Lesson ${lesson.id} complete. Use the existing next-lesson link to continue.`;
    } else if (step.activityId && !activityDone) {
      status.textContent = "Complete the exercise above to continue.";
    } else {
      status.textContent = `Step ${current + 1} of ${steps.length}`;
    }
  };

  const showStep = (index) => {
    current = Math.max(0, Math.min(index, steps.length - 1));
    completed = false;
    if (activityPoll) clearInterval(activityPoll);

    sections.forEach((section) => {
      section.hidden = true;
    });
    steps.forEach((step) => {
      step.stepElement.hidden = true;
      step.stepElement.removeAttribute("aria-current");
    });

    const step = steps[current];
    step.sectionElement.hidden = false;
    step.stepElement.hidden = false;
    step.stepElement.setAttribute("aria-current", "step");
    document.body.classList.toggle("lesson-reader-subsequent", current > 0);
    document.body.classList.toggle(
      "lesson-reader-next-overview",
      step.block?.type === "next",
    );

    // The content region owns scrolling, so each newly rendered step starts at its top.
    requestAnimationFrame(() => {
      main.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });

    const ratio = (current + 1) / steps.length;
    countLabel.textContent = `Step ${current + 1} of ${steps.length}`;
    fill.style.width = `${ratio * 100}%`;
    reader
      .querySelector(".byte-reader-track")
      .setAttribute("aria-valuenow", String(Math.round(ratio * 100)));

    updateControls();
    if (step.activityId && !activityIsComplete(step.activityId)) {
      activityPoll = setInterval(() => {
        updateControls();
        if (activityIsComplete(step.activityId)) {
          clearInterval(activityPoll);
          activityPoll = null;
        }
      }, 250);
    }
  };

  previous.addEventListener("click", () => showStep(current - 1));
  next.addEventListener("click", () => {
    if (next.disabled) return;
    if (current === steps.length - 1) {
      completed = true;
      fill.style.width = "100%";
      reader
        .querySelector(".byte-reader-track")
        .setAttribute("aria-valuenow", "100");
      updateControls();
      return;
    }
    showStep(current + 1);
  });

  showStep(0);
})();
