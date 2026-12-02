window.enhanceRecoveryDrill = function (el, scenario, text) {
  if (!Array.isArray(scenario.rubric)) return;
  const plan = text.toLowerCase();
  const rows = scenario.rubric
    .map((r) => {
      const hit = r.keywords.some((k) => plan.includes(k.toLowerCase()));
      const state = hit ? "Mentioned" : "Not mentioned";
      return `<li data-result="${hit ? "good" : "bad"}"><b>${state}:</b> ${r.item} <span class="small">(${r.priority})</span></li>`;
    })
    .join("");
  const box = document.createElement("div");
  box.className = "note";
  box.innerHTML = `<p><b>Rough check of your plan</b> (matches keywords only, so read it against the model too):</p><ul>${rows}</ul>`;
  el.querySelector("[data-model]").after(box);
};
