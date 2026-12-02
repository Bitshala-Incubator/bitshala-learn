/* Shared renderer for Bitshala lesson pages.
   Reads #lesson-data (JSON) and window.LESSON_ASSETS (figures.js) from the page. */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const L = JSON.parse($("#lesson-data").textContent);
  const QB = Object.fromEntries(
    JSON.parse($("#quiz-bank")?.textContent || "[]").map((q) => [q.id, q]),
  );
  const escapeHTML = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const inline = (s) =>
    s
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\*(.+?)\*/g, "<i>$1</i>")
      .replace(/`(.+?)`/g, "<code>$1</code>")
      .replace(
        /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
      )
      .replace(/\[([^\]]+)\]\((\.\.\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  const md = (s) =>
    s
      .split("\n\n")
      .map((p) => `<p>${inline(p)}</p>`)
      .join("");
  const wrap = (h, c = "") => {
    const d = document.createElement("div");
    d.className = "blk " + c;
    d.innerHTML = h;
    return d;
  };
  const enough = (v) => v.trim().split(/\s+/).filter(Boolean).length >= 4;

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Authors list the right option first; shuffle so position gives nothing away.
  function shuffleOptions(o) {
    if (Array.isArray(o)) return o.forEach(shuffleOptions);
    if (!o || typeof o !== "object") return;
    const opts = o.options;
    if (Array.isArray(opts) && opts.length > 1 && !Array.isArray(opts[0])) {
      const right = typeof o.answer === "number" ? opts[o.answer] : null;
      shuffle(opts);
      if (right !== null) o.answer = opts.indexOf(right);
    }
    for (const k in o) if (k !== "options") shuffleOptions(o[k]);
  }

  const ASSETS = window.LESSON_ASSETS || {};

  const ACT = ["widget", "choice", "reflect"];
  let P = {};
  const KEY = "bitshala-learn:" + L.id;
  try {
    P = JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {}
  const total = () =>
    L.sections
      .flatMap((s) => s.blocks)
      .reduce(
        (n, b) =>
          n +
          (b.type === "quiz"
            ? b.questionIds.length
            : ACT.includes(b.type)
              ? 1
              : 0),
        0,
      );
  function prog() {
    const n = Object.keys(P).length,
      t = total();
    $("#prog").textContent = `${n} of ${t} activities`;
    $("#bar").style.width = (n / t) * 100 + "%";
  }
  function done(id) {
    if (P[id]) return;
    P[id] = 1;
    try {
      localStorage.setItem(KEY, JSON.stringify(P));
    } catch {}
    prog();
  }

  const ICON = {
    target:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 10h6M9 14h6"/></svg>',
    arrow:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h14M13 6l6 6-6 6"/></svg>',
    clock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    layers:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cross:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>',
  };
  const ico = (n) => `<span class="ico" aria-hidden="true">${ICON[n]}</span>`;
  const WIDGETS = {
    // Each round, every node that has the transaction passes it to its neighbours.
    SpreadSim(el, fin, p) {
      el.classList.add("try", "explorer");
      const names = Object.keys(p.nodes);
      const pos = p.nodes;
      let have = new Set([p.start]);
      let round = 0;
      const picture = () =>
        `<svg viewBox="0 0 580 260" role="img" aria-label="Spread of a transaction through the network">` +
        p.edges
          .map(
            ([a, b]) =>
              `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="var(--line)" stroke-width="2" />`,
          )
          .join("") +
        names
          .map((n) => {
            const has = have.has(n);
            return (
              `<circle cx="${pos[n][0]}" cy="${pos[n][1]}" r="22" fill="${has ? "var(--acc)" : "var(--bg)"}" stroke="var(--ink)" stroke-width="2" />` +
              `<text x="${pos[n][0]}" y="${pos[n][1] + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="${has ? "#fff" : "var(--ink)"}">${n}</text>`
            );
          })
          .join("") +
        `</svg>`;
      el.innerHTML =
        `<span class="label">${ico("layers")}${p.label}</span>` +
        `<p>${p.intro}</p>` +
        `<div data-svg>${picture()}</div>` +
        `<div class="ctl"><button type="button" data-next>${ico("arrow")}Next round</button></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite"></p>`;
      const render = () => {
        el.querySelector("[data-svg]").innerHTML = picture();
        const status = $("[data-status]", el);
        if (have.size === names.length) {
          status.dataset.result = "good";
          status.innerHTML =
            ico("check") +
            `Every node has it after ${round} round${round === 1 ? "" : "s"}.`;
          $("[data-next]", el).disabled = true;
          fin();
        } else {
          status.dataset.result = "";
          status.innerHTML =
            ico("target") +
            `Round ${round}: ${have.size} of ${names.length} nodes have it.`;
        }
      };
      $("[data-next]", el).onclick = () => {
        const next = new Set(have);
        p.edges.forEach(([a, b]) => {
          if (have.has(a)) next.add(b);
          if (have.has(b)) next.add(a);
        });
        have = next;
        round++;
        render();
      };
      render();
    },
    // Tap the steps in the order they happen. A wrong tap is explained, not counted.
    SequenceTap(el, fin, p) {
      el.classList.add("try", "explorer");
      const placed = [];
      el.innerHTML =
        `<span class="label">${ico(p.icon || "layers")}${p.label}</span>` +
        `<p>${p.intro}</p>` +
        `<div class="bids" role="group" aria-label="Steps">` +
        p.shown
          .map(
            (s, i) =>
              `<button type="button" class="bid" data-step="${i}"><span class="stamp">?</span><span>${s}</span></button>`,
          )
          .join("") +
        `</div>` +
        `<div class="queue" data-queue><span class="small">In order:</span></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite">${ico("target")}Tap the step that happens first.</p>`;
      const status = $("[data-status]", el);
      el.querySelectorAll("[data-step]").forEach((card) => {
        card.onclick = () => {
          const text = p.shown[Number(card.dataset.step)];
          if (placed.includes(text)) return;
          if (text !== p.correct[placed.length]) {
            status.dataset.result = "bad";
            status.innerHTML =
              ico("cross") +
              "Not yet. Think about what has to happen before this.";
            return;
          }
          placed.push(text);
          card.classList.add("placed");
          card.disabled = true;
          card.querySelector(".stamp").textContent = placed.length;
          $("[data-queue]", el).insertAdjacentHTML(
            "beforeend",
            `<span class="tile in">${ico("check")}${placed.length}</span>`,
          );
          status.dataset.result = "good";
          if (placed.length === p.correct.length) {
            status.innerHTML = ico("check") + p.done;
            fin();
          } else {
            status.innerHTML = ico("check") + "Correct. What comes next?";
          }
        };
      });
    },
    // Inspect realistic block cases and identify the one rule violation.
    BlockInspector(el, fin, p) {
      el.classList.add("try", "explorer");
      let roundIndex = 0;
      const render = () => {
        const round = p.rounds[roundIndex];
        el.innerHTML =
          `<span class="label">${p.label}</span>` +
          `<div class="case-heading"><h3>${round.title}</h3><p>${round.context}</p></div>` +
          `<div class="case-pow">Proof of work: valid</div>` +
          `<p class="case-source">${round.source}</p>` +
          `<div class="block-inspector-cards" role="group" aria-label="Transactions in the candidate block">` +
          round.txs
            .map(
              (tx, i) =>
                `<button type="button" class="block-inspector-tx" data-tx="${i}"><b>${tx.id}</b><span>${tx.text}</span></button>`,
            )
            .join("") +
          `</div><p class="activity-status" data-status role="status" aria-live="polite">Click the transaction line that makes this block invalid.</p>` +
          `<div class="case-result" data-explain hidden></div><button type="button" data-next hidden>Next case</button>`;
        el.querySelectorAll("[data-tx]").forEach((button) => {
          button.addEventListener("click", () => {
            if (button.disabled) return;
            const tx = round.txs[Number(button.dataset.tx)];
            const status = $(`[data-status]`, el);
            if (!tx.invalid) {
              button.dataset.result = "valid";
              status.dataset.result = "";
              status.textContent =
                "This line passes the check. Inspect the other transactions.";
              return;
            }
            button.dataset.result = "invalid";
            el.querySelectorAll("[data-tx]").forEach(
              (item) => (item.disabled = true),
            );
            $(`[data-explain]`, el).hidden = false;
            $(`[data-explain]`, el).textContent = tx.why;
            status.dataset.result = "good";
            status.textContent = `Correct. Case found: ${roundIndex + 1} of ${p.rounds.length}.`;
            const next = $(`[data-next]`, el);
            next.hidden = false;
            next.textContent =
              roundIndex === p.rounds.length - 1
                ? "Finish case files"
                : "Open next case";
            next.onclick = () => {
              roundIndex++;
              if (roundIndex < p.rounds.length) render();
              else {
                el.innerHTML = `<span class="label">${p.label}</span><p class="activity-status" data-result="good">${p.done}</p>`;
                fin();
              }
            };
          });
        });
      };
      render();
    },
    // Add blocks to competing valid branches and watch confirmations change.
    ReorgSimulator(el, fin, p) {
      el.classList.add("try", "explorer");
      let workA = p.workA,
        workB = p.workB;
      let blocksA = p.blocksA,
        blocksB = p.blocksB;
      let best = "A";
      const render = (message = "") => {
        const maxWork = Math.max(workA, workB, 1);
        const active = workA === workB ? best : workA > workB ? "A" : "B";
        const confirmations = active === "A" ? 1 + (blocksA - p.blocksA) : 0;
        const bars = (name, work, count, hasPayment) =>
          `<div class="reorg-branch ${active === name ? "active" : ""}"><div class="reorg-branch-head"><b>Branch ${name}</b><span>${work} work units</span></div><div class="reorg-blocks">${Array.from({ length: count }, (_, i) => `<span class="reorg-block ${hasPayment && i === p.blocksA - 1 ? "payment-block" : ""}">${hasPayment && i === p.blocksA - 1 ? "Aarav payment" : "Block"}</span>`).join("")}</div><div class="reorg-meter"><span style="width:${Math.max(2, (work / maxWork) * 100)}%"></span></div></div>`;
        el.innerHTML =
          `<span class="label">${p.label}</span><p>${p.intro}</p>` +
          `<div class="reorg-status"><b>Best chain: ${active}</b><span>Aarav's payment: ${confirmations} confirmation${confirmations === 1 ? "" : "s"}</span></div>` +
          `<div class="reorg-map">${bars("A", workA, blocksA, true)}${bars("B", workB, blocksB, false)}</div>` +
          `<div class="ctl"><button type="button" data-mine="A">Mine next block on A</button><button type="button" class="ghost" data-mine="B">Mine next block on B</button><button type="button" class="ghost" data-reset>${p.reset}</button></div>` +
          `<p class="activity-status" data-status role="status" aria-live="polite">${message || `Branch A leads by ${workA - workB} work units. Choose where the next block is found.`}</p>`;
        el.querySelectorAll("[data-mine]").forEach((button) =>
          button.addEventListener("click", () => {
            const previous = active;
            if (button.dataset.mine === "A") {
              workA += p.stepWork;
              blocksA++;
            } else {
              workB += p.stepWork;
              blocksB++;
            }
            const nextBest =
              workA === workB ? previous : workA > workB ? "A" : "B";
            const change = previous !== nextBest;
            best = nextBest;
            if (change && nextBest === "B") {
              render(
                "Reorganization: B now has more work. Aarav's payment leaves Meera's active chain and drops from one confirmation to zero.",
              );
              fin();
            } else if (change)
              render(`Branch ${nextBest} now has more accumulated work.`);
            else
              render(
                `Branch ${nextBest} remains ahead. Aarav's payment has ${nextBest === "A" ? 1 + (blocksA - p.blocksA) : 0} confirmation${nextBest === "A" && blocksA > p.blocksA ? "s" : ""}.`,
              );
          }),
        );
        $(`[data-reset]`, el).onclick = () => {
          workA = p.workA;
          workB = p.workB;
          blocksA = p.blocksA;
          blocksB = p.blocksB;
          best = "A";
          render();
        };
      };
      render();
    },
    // Compare solo luck with a simplified proportional pool payout over 30 days.
    PoolIncomeSim(el, fin, p) {
      el.classList.add("try", "explorer");
      let runNumber = 0;
      const run = (userClick) => {
        runNumber++;
        const slider = $(`[data-hash-share]`, el);
        const shareHundredths = Number(slider.value);
        const share = shareHundredths / 10000;
        const percent = (shareHundredths / 100).toFixed(2);
        const dailyMean = p.blocksPerDay * share;
        let seed = (9137 + runNumber * 7919 + shareHundredths * 101) >>> 0;
        const random = () => {
          seed = (1664525 * seed + 1013904223) >>> 0;
          return seed / 4294967296;
        };
        let soloTotal = 0,
          poolTotal = 0;
        const solo = [0],
          pool = [0];
        for (let day = 0; day < p.days; day++) {
          const limit = Math.exp(-dailyMean);
          let product = 1,
            found = 0;
          do {
            found++;
            product *= random();
          } while (product > limit);
          const soloBlocks = found - 1;
          soloTotal += soloBlocks;
          poolTotal += dailyMean;
          solo.push(soloTotal);
          pool.push(poolTotal);
        }
        const max = Math.max(1, ...solo, ...pool) * 1.12;
        const x = (day) => 42 + (day / p.days) * 530;
        const y = (value) => 166 - (value / max) * 130;
        const stair = solo
          .map((value, i) => `${i ? "L" : "M"}${x(i)} ${y(value)}`)
          .join(" ");
        const smooth = pool
          .map((value, i) => `${i ? "L" : "M"}${x(i)} ${y(value)}`)
          .join(" ");
        $(`[data-chart]`, el).innerHTML =
          `<svg viewBox="0 0 600 205" role="img" aria-label="Cumulative solo and pool block reward units over thirty days"><path d="M42 36V166H572" fill="none" stroke="var(--line)"/><path d="M42 101H572M42 56H572" stroke="var(--line)" stroke-dasharray="3 5"/><path d="${stair}" fill="none" stroke="#d66a3f" stroke-width="3"/><path d="${smooth}" fill="none" stroke="#43836a" stroke-width="3"/><text x="42" y="190">Day 0</text><text x="572" y="190" text-anchor="end">Day ${p.days}</text><text x="54" y="28" fill="#d66a3f">Solo</text><text x="110" y="28" fill="#43836a">Pool estimate</text></svg>`;
        $(`[data-solo-total]`, el).textContent = soloTotal.toFixed(0);
        $(`[data-pool-total]`, el).textContent = poolTotal.toFixed(2);
        $(`[data-share-label]`, el).textContent =
          `${percent}% of network hash power`;
        $(`[data-mean]`, el).textContent =
          `${dailyMean.toFixed(3)} block rewards per day on average`;
        $(`[data-result]`, el).textContent =
          `At ${percent}% hash power, the solo run found ${soloTotal} blocks. The proportional pool estimate paid ${poolTotal.toFixed(2)} block rewards over ${p.days} days.`;
        if (userClick) fin();
      };
      el.innerHTML =
        `<span class="label">${p.label}</span><p>${p.intro}</p>` +
        `<label class="slider"><span>Miner's hash power: <b data-share-label></b></span><input type="range" min="1" max="100" step="1" value="${p.startShare}" data-hash-share aria-label="Hash power share in hundredths of a percent" /></label>` +
        `<div class="dash"><div class="stat"><b data-solo-total>0</b><span>Solo blocks found</span></div><div class="stat"><b data-pool-total>0.00</b><span>Pool reward estimate</span></div><div class="stat"><b data-mean></b><span>Expected solo rate</span></div></div>` +
        `<div class="pool-chart" data-chart></div><p class="small">The pool line is an idealized proportional payout before fees and payout thresholds. Real pool methods vary.</p>` +
        `<div class="ctl"><button type="button" data-run>Run 30 days again</button></div><p class="activity-status" data-result role="status" aria-live="polite"></p>`;
      $(`[data-run]`, el).onclick = run;
      run();
    },
    // Practice making node decisions on blocks backed by different hash power.
    NodeJudge(el, fin, p) {
      el.classList.add("try", "explorer");
      let index = 0,
        accepted = 0,
        rejected = 0;
      const render = (
        message = "Choose whether Meera's node accepts this block.",
      ) => {
        const block = p.rounds[index];
        el.innerHTML =
          `<span class="label">${p.label}</span><div class="case-heading"><h3>${block.title}</h3><p>Hash-power backing: ${block.backing}</p></div>` +
          `<ul class="node-facts">${block.facts.map((fact) => `<li>${fact}</li>`).join("")}</ul>` +
          `<div class="ctl"><button type="button" data-choice="accept">Accept block</button><button type="button" class="ghost" data-choice="reject">Reject block</button></div>` +
          `<p class="activity-status" data-status role="status" aria-live="polite">${message}</p><div class="case-result" data-why hidden></div><button type="button" data-next hidden>Next block</button>`;
        el.querySelectorAll("[data-choice]").forEach((button) =>
          button.addEventListener("click", () => {
            const choice = button.dataset.choice;
            const correct = choice === (block.valid ? "accept" : "reject");
            const status = $(`[data-status]`, el);
            $(`[data-why]`, el).hidden = false;
            $(`[data-why]`, el).textContent = block.why;
            if (!correct) {
              status.dataset.result = "bad";
              status.textContent = `Not quite. Meera's node would ${block.valid ? "accept" : "reject"} this block.`;
              return;
            }
            if (block.valid) accepted++;
            else rejected++;
            status.dataset.result = "good";
            status.textContent = `Correct. Block ${index + 1} of ${p.rounds.length} checked.`;
            el.querySelectorAll("[data-choice]").forEach(
              (item) => (item.disabled = true),
            );
            const next = $(`[data-next]`, el);
            next.hidden = false;
            next.textContent =
              index === p.rounds.length - 1
                ? "Finish the review"
                : "Next block";
            next.onclick = () => {
              index++;
              if (index < p.rounds.length) render();
              else {
                el.innerHTML = `<span class="label">${p.label}</span><div class="dash"><div class="stat"><b>${accepted}</b><span>valid blocks accepted</span></div><div class="stat"><b>${rejected}</b><span>invalid blocks rejected</span></div></div><p class="activity-status" data-result="good">${p.done}</p>`;
                fin();
              }
            };
          }),
        );
      };
      render();
    },
    // Let a miner test the effect of a tighter rule on two candidate blocks.
    SoftForkLab(el, fin, p) {
      el.classList.add("try", "explorer");
      const inspected = new Set();
      el.innerHTML =
        `<span class="label">${p.label}</span><p>${p.intro}</p>` +
        `<p class="soft-fork-note">Practice limits: the old rule allows ${p.oldLimit} units; the new rule allows ${p.newLimit}. These are made-up units for this simulation.</p>` +
        `<div class="soft-fork-templates" role="group" aria-label="Choose a miner's candidate block">${p.candidates.map((candidate) => `<button type="button" class="soft-fork-template" data-template="${candidate.id}" aria-pressed="false"><b>${candidate.title}</b><span>${candidate.weight} units</span></button>`).join("")}</div>` +
        `<div class="soft-fork-verdict" data-verdict hidden aria-live="polite"></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite">Inspect both candidate templates. Then write a pool instruction that keeps the upgraded and old-rule nodes on one chain.</p>` +
        `<div class="soft-fork-response" data-response hidden><label for="${p.key}-instruction">What limit should Meera tell miners to follow, and what would happen if they exceed it?</label><textarea id="${p.key}-instruction" data-instruction placeholder="Write the pool's block-template instruction"></textarea><button type="button" class="ghost" data-compare>Compare with one possible instruction</button><p class="soft-fork-model" data-model hidden>${p.model}</p></div>`;
      const inspect = (candidate) => {
        inspected.add(candidate.id);
        el.querySelectorAll("[data-template]").forEach((button) =>
          button.setAttribute(
            "aria-pressed",
            String(button.dataset.template === candidate.id),
          ),
        );
        const newAccepts = candidate.weight <= p.newLimit;
        $(`[data-verdict]`, el).hidden = false;
        $(`[data-verdict]`, el).innerHTML =
          `<h3>${candidate.title}: ${candidate.weight} units</h3>` +
          `<div class="soft-fork-verdicts"><div><b>Old-rule node</b><span>${candidate.weight <= p.oldLimit ? "Accepts this block" : "Rejects this block"}</span></div><div><b>Upgraded node</b><span>${newAccepts ? "Accepts this block" : "Rejects this block"}</span></div></div>` +
          `<p>${newAccepts ? "Both nodes accept it, so they can continue on the same chain." : "The old node accepts it, but the upgraded node rejects it. If miners extend this block, the nodes can follow different histories."}</p>`;
        const status = $(`[data-status]`, el);
        status.dataset.result = "good";
        status.textContent = `${inspected.size} of ${p.candidates.length} templates inspected.`;
        if (inspected.size === p.candidates.length)
          $(`[data-response]`, el).hidden = false;
      };
      el.querySelectorAll("[data-template]").forEach((button) =>
        button.addEventListener("click", () => {
          inspect(
            p.candidates.find(
              (candidate) => candidate.id === button.dataset.template,
            ),
          );
        }),
      );
      $(`[data-compare]`, el).onclick = () => {
        const instruction = $(`[data-instruction]`, el);
        const status = $(`[data-status]`, el);
        if (inspected.size !== p.candidates.length) {
          status.dataset.result = "bad";
          status.textContent =
            "Inspect both templates before writing the pool instruction.";
          return;
        }
        if (!enough(instruction.value)) {
          status.dataset.result = "bad";
          status.textContent =
            "Write your instruction before comparing it with the example.";
          instruction.focus();
          return;
        }
        $(`[data-model]`, el).hidden = false;
        status.dataset.result = "good";
        status.textContent = p.done;
        $(`[data-compare]`, el).disabled = true;
        fin();
      };
    },
    // Let a node operator apply a hard-fork rule change to a concrete payment scenario.
    ForkIncident(el, fin, p) {
      el.classList.add("try", "explorer");
      let choice = "";
      let validated = false;
      el.innerHTML =
        `<span class="label">${p.label}</span><p>${p.intro}</p>` +
        `<div class="fork-history"><div class="fork-shared"><b>Last shared block</b><span>478,558</span></div><div class="fork-paths"><div class="fork-path btc"><b>Bitcoin rules</b><span>Blocks up to 1 MB in this example</span></div><div class="fork-path bch"><b>Bitcoin Cash rules</b><span>Blocks up to 8 MB</span></div></div></div>` +
        `<div class="fork-candidate"><div><b>New candidate block</b><span>2 MB, with other checks passing</span></div><p>This block fits the Bitcoin Cash size limit. It exceeds the Bitcoin limit.</p></div>` +
        `<fieldset class="fork-choice"><legend>Which network should Aarav's shop accept?</legend><div class="fork-choice-options"><button type="button" data-choice="btc" aria-pressed="false"><b>Bitcoin (BTC)</b><span>Keep the Bitcoin rule set</span></button><button type="button" data-choice="bch" aria-pressed="false"><b>Bitcoin Cash (BCH)</b><span>Use the 8 MB rule set</span></button></div></fieldset>` +
        `<div class="ctl"><button type="button" data-validate disabled>Check the candidate</button></div>` +
        `<p class="activity-status" data-verdict role="status" aria-live="polite">Choose the network Aarav intends to accept, then check the block against that node's rules.</p>` +
        `<div class="fork-response" data-response hidden><label for="${p.key}-notice">Write a short message to Aarav's customers. Say what this node did and why another network's node may reach a different result.</label><textarea id="${p.key}-notice" data-notice placeholder="Write the shop's update in your own words"></textarea><button type="button" class="ghost" data-compare>Compare with one possible update</button><p class="fork-model" data-model hidden></p></div>`;
      el.querySelectorAll("[data-choice]").forEach((button) =>
        button.addEventListener("click", () => {
          choice = button.dataset.choice;
          validated = false;
          el.querySelectorAll("[data-choice]").forEach((item) =>
            item.setAttribute("aria-pressed", String(item === button)),
          );
          $(`[data-validate]`, el).disabled = false;
          $(`[data-response]`, el).hidden = true;
          const verdict = $(`[data-verdict]`, el);
          verdict.removeAttribute("data-result");
          verdict.textContent =
            choice === "btc"
              ? "Bitcoin selected. Check whether its node accepts this larger block."
              : "Bitcoin Cash selected. Check whether its node accepts this block under the larger limit.";
        }),
      );
      $(`[data-validate]`, el).onclick = () => {
        if (!choice) return;
        validated = true;
        const verdict = $(`[data-verdict]`, el);
        verdict.dataset.result = "good";
        verdict.textContent =
          choice === "btc"
            ? "Rejected by this Bitcoin node: the 2 MB block exceeds its 1 MB limit. It cannot follow a chain that builds on this block."
            : "Accepted by this Bitcoin Cash node on the size rule: 2 MB is within its 8 MB limit. Other consensus checks still apply. A Bitcoin node rejects this block.";
        $(`[data-response]`, el).hidden = false;
      };
      $(`[data-compare]`, el).onclick = () => {
        if (!validated) return;
        const notice = $(`[data-notice]`, el);
        const verdict = $(`[data-verdict]`, el);
        if (!enough(notice.value)) {
          verdict.dataset.result = "bad";
          verdict.textContent =
            "Write the shop's update before comparing it with the example.";
          notice.focus();
          return;
        }
        $(`[data-model]`, el).textContent = p.model[choice];
        $(`[data-model]`, el).hidden = false;
        $(`[data-compare]`, el).disabled = true;
        verdict.dataset.result = "good";
        verdict.textContent = p.done;
        fin();
      };
    },
    // Ask learners to revise claims in their own words, without exact-match grading.
    FixTweet(el, fin, p) {
      el.classList.add("try", "explorer");
      const reviewed = new Set();
      el.innerHTML =
        `<span class="label">${p.label}</span><p>${p.intro}</p>` +
        p.claims
          .map(
            (item, i) =>
              `<article class="tweet-fix"><blockquote>${item.claim}</blockquote><label for="${p.key}-${i}">Your correction</label><textarea id="${p.key}-${i}" data-answer="${i}" placeholder="Explain what the claim gets wrong"></textarea><button type="button" class="ghost" data-compare="${i}">Compare explanations</button><p class="tweet-example" data-example="${i}" hidden>${item.correction}</p></article>`,
          )
          .join("") +
        `<p class="activity-status" data-status role="status" aria-live="polite">Write a correction for each claim, then compare.</p>`;
      el.querySelectorAll("[data-compare]").forEach((button) =>
        button.addEventListener("click", () => {
          const i = button.dataset.compare;
          const answer = $(`[data-answer="${i}"]`, el);
          const status = $(`[data-status]`, el);
          if (!enough(answer.value)) {
            status.dataset.result = "bad";
            status.textContent = "Add your own correction before comparing.";
            answer.focus();
            return;
          }
          $(`[data-example="${i}"]`, el).hidden = false;
          button.disabled = true;
          reviewed.add(i);
          status.dataset.result = "good";
          status.textContent =
            reviewed.size === p.claims.length
              ? p.done
              : `${reviewed.size} of ${p.claims.length} claims revised. Continue with the others.`;
          if (reviewed.size === p.claims.length) fin();
        }),
      );
    },
    // Two sliders set the two kinds of bytes. Weight, vbytes and fee update live.
    WeightCalc(el, fin, p) {
      el.classList.add("try", "explorer");
      const fmt = (n) => n.toLocaleString("en-US");
      el.innerHTML =
        `<span class="label">${ico("layers")}${p.label}</span>` +
        `<p>${p.intro}</p>` +
        `<label class="slider"><span>${ico("box")}Non-witness bytes: <b data-nwv></b></span><input type="range" min="0" max="400" step="1" value="${p.start.nw}" data-s="nw" aria-label="Non-witness bytes" /></label>` +
        `<label class="slider"><span>${ico("layers")}Witness bytes: <b data-wv></b></span><input type="range" min="0" max="300" step="1" value="${p.start.w}" data-s="w" aria-label="Witness bytes" /></label>` +
        `<div class="dash"><div class="stat"><b data-weight></b><span>weight (WU)</span></div><div class="stat"><b data-vb></b><span>vbytes</span></div><div class="stat"><b data-fee></b><span>fee at ${p.rate} sat/vB</span></div></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite"></p>`;
      const update = () => {
        const nw = Number(el.querySelector('[data-s="nw"]').value);
        const w = Number(el.querySelector('[data-s="w"]').value);
        const weight = nw * 4 + w;
        const vb = Math.ceil(weight / 4);
        $("[data-nwv]", el).textContent = fmt(nw) + " bytes";
        $("[data-wv]", el).textContent = fmt(w) + " bytes";
        $("[data-weight]", el).textContent = fmt(weight);
        $("[data-vb]", el).textContent = fmt(vb);
        $("[data-fee]", el).textContent = fmt(vb * p.rate) + " sat";
        const status = $("[data-status]", el);
        if (vb === p.target) {
          status.dataset.result = "good";
          status.innerHTML = ico("check") + p.done;
          fin();
        } else {
          status.dataset.result = "";
          status.innerHTML =
            ico("target") + `Now ${fmt(vb)} vB. Goal: ${fmt(p.target)} vB.`;
        }
      };
      el.querySelectorAll("[data-s]").forEach((r) => (r.oninput = update));
      update();
    },
    // Numbered steps. Each answer gets a tick or cross; hints appear one at a time on request.
    Checks(el, fin, p) {
      el.classList.add("try", "lab");
      const steps = p.steps,
        id = p.key || "ck" + Math.random().toString(36).slice(2, 8);
      let wrong = [];
      const shown = new Set();
      el.innerHTML =
        `<span class="label">${ico(p.icon || "target")}${p.label}</span>` +
        (p.intro ? `<p>${p.intro}</p>` : "") +
        (p.grid ? `<div class="hexgrid" data-grid></div>` : "") +
        `<ol class="mission-steps">` +
        steps
          .map(
            (st, i) =>
              `<li class="match-item${st.wide ? " wide" : ""}"><label for="${id}-${i}">${st.label}</label><span class="field">` +
              (st.options
                ? `<select id="${id}-${i}">${st.options.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>`
                : `<input id="${id}-${i}" ${st.type === "number" ? 'type="number" min="1"' : ""} inputmode="${st.type === "number" ? "numeric" : "text"}" autocomplete="off" />`) +
              `<span class="mark" data-mark="${i}"></span></span></li>`,
          )
          .join("") +
        `</ol>` +
        `<div class="ctl"><button type="button" data-check>${p.button}</button><button type="button" class="ghost" data-hint hidden>${ico("bulb")}Hint</button></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite"></p>` +
        `<ul class="hints" data-hints></ul>` +
        `<div data-reveal class="note" hidden>${p.reveal}</div>`;
      const grid = $("[data-grid]", el);
      if (p.grid) {
        const per = p.grid.perRow;
        p.grid.hex.match(/../g).forEach((byte, i) => {
          if (i % per === 0) {
            const label = document.createElement("span");
            label.className = "row-label";
            label.textContent = `${i + 1}–${i + per}`;
            grid.append(label);
          }
          const cell = document.createElement("span");
          cell.className = `byte ${i < p.grid.split ? "r" : "s"}`;
          cell.textContent = byte;
          cell.title = `byte ${i + 1}`;
          grid.append(cell);
        });
      }
      $("[data-hint]", el).onclick = () => {
        const next = wrong.find((i) => !shown.has(i));
        if (next === undefined) return;
        shown.add(next);
        const li = document.createElement("li");
        li.textContent = steps[next].hint;
        $("[data-hints]", el).append(li);
        $("[data-hint]", el).hidden = wrong.every((i) => shown.has(i));
      };
      $("[data-check]", el).onclick = () => {
        wrong = [];
        steps.forEach((st, i) => {
          const field = $(`#${id}-${i}`, el);
          const userInput = field.value
            .trim()
            .toLowerCase()
            .replace(/[\s,]+/g, "");
          const expectedAnswer = String(st.answer)
            .trim()
            .toLowerCase()
            .replace(/[\s,]+/g, "");
          const ok = userInput === expectedAnswer;
          field.setAttribute("aria-invalid", String(!ok));
          const mark = $(`[data-mark="${i}"]`, el);
          mark.innerHTML = ico(ok ? "check" : "cross");
          mark.className = "mark " + (ok ? "ok" : "no");
          if (!ok) wrong.push(i);
        });
        const solved = wrong.length === 0;
        const status = $("[data-status]", el);
        status.dataset.result = solved ? "good" : "bad";
        status.textContent = solved
          ? p.done
          : `${steps.length - wrong.length} of ${steps.length} correct`;
        $("[data-hint]", el).hidden =
          solved || wrong.every((i) => shown.has(i));
        $("[data-reveal]", el).hidden = !solved;
        if (p.grid) grid.classList.toggle("revealed", solved);
        if (solved) fin();
      };
    },

    // Tap a choice. Only the right one completes the question.
    PathToggle(el, fin, p) {
      el.classList.add("try", "explorer");
      const paths = shuffle(Object.entries(p.paths));
      el.innerHTML =
        `<span class="label">${ico(p.icon || "clock")}${p.label}</span><p>${p.question}</p>` +
        `<div class="choices" role="group">` +
        paths
          .map(
            ([k, c]) =>
              `<button type="button" class="choice" data-path="${k}" aria-pressed="false">${ico(c.icon || "layers")}<span>${c.button}</span></button>`,
          )
          .join("") +
        `</div><p class="activity-status" data-status role="status" aria-live="polite"></p>`;
      el.querySelectorAll("[data-path]").forEach((button) => {
        button.onclick = () => {
          const c = p.paths[button.dataset.path];
          el.querySelectorAll("[data-path]").forEach((o) =>
            o.setAttribute("aria-pressed", String(o === button)),
          );
          const status = $("[data-status]", el);
          if (!c.correct) {
            status.innerHTML =
              ico("cross") +
              "Not quite. Think it through and try another option.";
            status.dataset.result = "bad";
            return;
          }
          // Right answer: show the reasoning for every option, so the learner sees why the others fail.
          const others = Object.entries(p.paths)
            .filter(([k]) => k !== button.dataset.path)
            .map(([, o]) => `<li>${o.feedback}</li>`)
            .join("");
          status.innerHTML =
            ico("check") +
            c.feedback +
            (others ? `<ul class="small">${others}</ul>` : "");
          status.dataset.result = "good";
          fin();
        };
      });
    },

    // Set two outputs; the fee is whatever they leave behind.
    FeeBuilder(el, fin, p) {
      el.classList.add("try", "explorer");
      const fmt = (n) => n.toLocaleString("en-US");
      el.innerHTML =
        `<span class="label">${ico("target")}${p.label}</span>` +
        (p.intro ? `<p>${p.intro}</p>` : "") +
        `<div class="goal">${ico("coin")}${fmt(p.inputs)} sat in · ${ico("target")}${fmt(p.target)} sat fee</div>` +
        p.outputs
          .map(
            (o, i) =>
              `<label class="slider"><span>${ico(o.icon)}<b data-val="${i}"></b> sat</span><input type="range" min="0" max="${p.inputs}" step="100" value="${o.start}" data-out="${i}" aria-label="${o.label}" /></label>`,
          )
          .join("") +
        `<div class="split"><span class="sub" data-outbar></span><span class="fee" data-feebar></span></div>` +
        `<div class="dash"><div class="stat"><b data-total></b><span>outputs</span></div><div class="stat"><b data-fee></b><span>fee</span></div></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite"></p>`;
      const update = () => {
        const vals = [...el.querySelectorAll("[data-out]")].map((r) =>
          Number(r.value),
        );
        const total = vals.reduce((a, b) => a + b, 0);
        const fee = p.inputs - total;
        vals.forEach(
          (v, i) => ($(`[data-val="${i}"]`, el).textContent = fmt(v)),
        );
        $("[data-total]", el).textContent = fmt(total);
        $("[data-fee]", el).textContent = fmt(fee);
        const share = Math.max(0, Math.min(100, (total / p.inputs) * 100));
        $("[data-outbar]", el).style.width = share + "%";
        $("[data-feebar]", el).style.width = 100 - share + "%";
        const status = $("[data-status]", el);
        if (fee < 0) {
          status.dataset.result = "bad";
          status.innerHTML = ico("warn") + "Outputs exceed inputs";
        } else if (fee > p.target) {
          status.dataset.result = "bad";
          status.innerHTML = ico("arrow") + "Fee too high: raise an output";
        } else if (fee < p.target) {
          status.dataset.result = "bad";
          status.innerHTML = ico("arrow") + "Fee too low: lower an output";
        } else {
          status.dataset.result = "good";
          status.innerHTML = ico("check") + p.done;
          fin();
        }
      };
      el.querySelectorAll("[data-out]").forEach((r) => (r.oninput = update));
      update();
    },

    // Add or remove transactions to fill the block.
    BlockFill(el, fin, p) {
      el.classList.add("try", "explorer");
      const fmt = (n) => n.toLocaleString("en-US");
      const chosen = new Set();
      el.innerHTML =
        `<span class="label">${ico("layers")}${p.label}</span>` +
        (p.intro ? `<p>${p.intro}</p>` : "") +
        `<div class="goal">${ico("target")}${fmt(p.goal)} sat · ${ico("layers")}${fmt(p.capacity)} vB</div>` +
        `<ul class="txlist">` +
        p.txs
          .map(
            (t, i) =>
              `<li><button type="button" class="ghost" data-tx="${i}" aria-pressed="false">${ico("box")}<b>${t.id}</b><span>${fmt(t.fee)} sat</span><span>${t.vsize} vB</span><span class="rate">${t.fee / t.vsize}/vB</span></button></li>`,
          )
          .join("") +
        `</ul>` +
        `<div class="split"><span class="fee" data-used></span></div>` +
        `<div class="dash"><div class="stat"><b data-space></b><span>space</span></div><div class="stat"><b data-earn></b><span>fees</span></div></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite"></p>`;
      const used = () => [...chosen].reduce((a, i) => a + p.txs[i].vsize, 0);
      const earned = () => [...chosen].reduce((a, i) => a + p.txs[i].fee, 0);
      const update = () => {
        el.querySelectorAll("[data-tx]").forEach((b) =>
          b.setAttribute(
            "aria-pressed",
            String(chosen.has(Number(b.dataset.tx))),
          ),
        );
        $("[data-used]", el).style.width =
          Math.min(100, (used() / p.capacity) * 100) + "%";
        $("[data-space]", el).textContent = `${used()} vB`;
        $("[data-earn]", el).textContent = fmt(earned()) + " sat";
        const status = $("[data-status]", el);
        if (earned() >= p.goal) {
          status.dataset.result = "good";
          status.innerHTML = ico("check") + p.done;
          fin();
        } else {
          status.dataset.result = "";
          status.innerHTML =
            ico("target") + `${fmt(p.goal - earned())} sat to go`;
        }
      };
      el.querySelectorAll("[data-tx]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.tx);
          const status = $("[data-status]", el);
          if (chosen.has(i)) {
            chosen.delete(i);
          } else if (used() + p.txs[i].vsize > p.capacity) {
            status.dataset.result = "bad";
            status.innerHTML = ico("warn") + `No room for ${p.txs[i].id}`;
            return;
          } else {
            chosen.add(i);
          }
          update();
        };
      });
      update();
    },

    // Pick a fee rate: at least the clearing rate, no more than twice it.
    TargetRate(el, fin, p) {
      el.classList.add("try", "explorer");
      const fmt = (n) => n.toLocaleString("en-US");
      el.innerHTML =
        `<span class="label">${ico("clock")}${p.label}</span>` +
        (p.intro ? `<p>${p.intro}</p>` : "") +
        `<div class="goal">${ico("clock")}${p.clearing} sat/vB clears · ${ico("box")}${p.vsize} vB</div>` +
        `<label class="slider"><span><b data-rate></b> sat/vB</span><input type="range" min="1" max="40" step="1" value="${p.start}" data-r aria-label="Fee rate" /></label>` +
        `<div class="dash"><div class="stat"><b data-cost></b><span>fee</span></div></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite"></p>`;
      const r = el.querySelector("[data-r]");
      const update = () => {
        const rate = Number(r.value);
        $("[data-rate]", el).textContent = rate;
        $("[data-cost]", el).textContent = fmt(rate * p.vsize) + " sat";
        const status = $("[data-status]", el);
        if (rate < p.clearing) {
          status.dataset.result = "bad";
          status.innerHTML = ico("cross") + "Too low: misses the next block";
        } else if (rate > 2 * p.clearing) {
          status.dataset.result = "bad";
          status.innerHTML = ico("warn") + "Overpaying: lower the rate";
        } else {
          status.dataset.result = "good";
          status.innerHTML = ico("check") + p.done;
          fin();
        }
      };
      r.oninput = update;
      update();
    },
    // Greedy block builder: highest fee rate first, skip what does not fit.
    BlockRace(el, fin, p) {
      el.classList.add("try", "explorer");
      const fmt = (n) => n.toLocaleString("en-US");
      const run = (rate) => {
        const items = p.others
          .map((o) => ({
            name: o.name,
            rate: o.rate,
            vsize: o.vsize,
            you: false,
          }))
          .concat([{ name: "Aarav", rate, vsize: p.size, you: true }]);
        items.sort((a, b) => b.rate - a.rate || Number(a.you) - Number(b.you));
        let used = 0;
        const inside = [],
          outside = [];
        items.forEach((it) => {
          if (used + it.vsize <= p.capacity) {
            used += it.vsize;
            inside.push(it);
          } else {
            outside.push(it);
          }
        });
        return {
          inside,
          outside,
          used,
          you: inside.some((i) => i.you),
          minerFees: inside.reduce((a, i) => a + i.rate * i.vsize, 0),
        };
      };
      let threshold = null;
      for (let r = 1; r <= 40; r++) {
        if (run(r).you) {
          threshold = r;
          break;
        }
      }
      const seen = new Set();
      el.innerHTML =
        `<span class="label">${ico(p.icon)}${p.label}</span>` +
        `<p>${p.lead}</p>` +
        `<div class="howto">` +
        (p.howto || [])
          .map(
            (h, i) =>
              `<div class="step">${ico(h.icon)}<b>${i + 1}. ${h.title}</b><span>${h.text}</span></div>`,
          )
          .join("") +
        `</div>` +
        `<div class="choices" role="group" aria-label="Aarav’s fee rate">` +
        p.choices
          .map(
            (r) =>
              `<button type="button" class="choice" data-r="${r}" aria-pressed="false">${ico("clock")}<span>${r} sat/vB</span></button>`,
          )
          .join("") +
        `</div><div data-block></div><div data-result class="result" role="status" aria-live="polite"></div>`;
      const show = (rate) => {
        el.querySelectorAll("[data-r]").forEach((b) =>
          b.setAttribute("aria-pressed", String(Number(b.dataset.r) === rate)),
        );
        const res = run(rate);
        const tiles = [
          ...res.inside.map((i) => ({ ...i, got: true })),
          ...res.outside.map((i) => ({ ...i, got: false })),
        ]
          .map(
            (i) =>
              `<span class="tile ${i.you ? "you" : ""} ${i.got ? "in" : "out"}">${ico(i.got ? "check" : "cross")}${i.name} · ${i.rate}/vB</span>`,
          )
          .join("");
        const bar = res.inside
          .map(
            (i) =>
              `<span class="${i.you ? "you" : ""}" style="width:${(i.vsize / p.capacity) * 100}%" title="${i.name}"></span>`,
          )
          .join("");
        el.querySelector("[data-block]").innerHTML =
          `<p class="small">Next block: ${fmt(res.used)} of ${fmt(p.capacity)} vB used</p>` +
          `<div class="blockbar">${bar}</div>` +
          `<p class="small">Grey: other people’s payments waiting to be mined. Orange: Aarav.</p>` +
          `<div class="tiles">${tiles}</div>`;
        const aarav = rate * p.size;
        const result = el.querySelector("[data-result]");
        if (res.you) {
          seen.add("in");
          const extra = (rate - threshold) * p.size;
          result.dataset.result = "good";
          result.innerHTML =
            ico("check") +
            `Aarav is in the next block and pays ${fmt(aarav)} sat.` +
            (extra > 0
              ? `<br>${ico("warn")}Only ${fmt(threshold * p.size)} sat was needed. The extra ${fmt(extra)} sat goes to the miner, and it does not bring the next block sooner.`
              : `<br>This is the cheapest rate that gets in now.`) +
            `<br>The miner collects ${fmt(res.minerFees)} sat from this block.`;
        } else {
          seen.add("out");
          result.dataset.result = "bad";
          result.innerHTML =
            ico("cross") +
            `Aarav misses the next block and waits in the mempool.` +
            `<br>The cheapest rate that gets in now is ${threshold} sat/vB.`;
        }
        if (seen.size === 2) fin();
      };
      el.querySelectorAll("[data-r]").forEach(
        (b) => (b.onclick = () => show(Number(b.dataset.r))),
      );
      show(p.choices[0]);
    },
    // Projected blocks, like a mempool block view: highest rate first, skip what does not fit.
    Mempool(el, fin, p) {
      el.classList.add("try", "explorer");
      const fmt = (n) => n.toLocaleString("en-US");
      const project = (pool) => {
        const rest = [...pool].sort(
          (a, b) => b.rate - a.rate || Number(a.you) - Number(b.you),
        );
        const blocks = [];
        let left = rest;
        while (left.length) {
          let used = 0;
          const inBlock = [],
            skipped = [];
          left.forEach((t) => {
            if (used + t.vsize <= p.capacity) {
              used += t.vsize;
              inBlock.push(t);
            } else {
              skipped.push(t);
            }
          });
          blocks.push({ txs: inBlock, used });
          left = skipped;
        }
        return blocks;
      };
      const base = project(p.queue.map((t) => ({ ...t, you: false })));
      const seen = new Set();
      let yourRate = null;
      el.innerHTML =
        `<span class="label">${ico("layers")}${p.label}</span>` +
        `<p>${p.intro}</p>` +
        `<div class="choices" role="group" aria-label="Your fee rate">` +
        p.choices
          .map(
            (r) =>
              `<button type="button" class="choice" data-r="${r}" aria-pressed="false">${ico("clock")}<span>${r} sat/vB</span></button>`,
          )
          .join("") +
        `</div><div class="blocks" data-blocks></div>` +
        `<div class="result" data-result role="status" aria-live="polite">${ico("target")}Tap a block to see what is in it.</div>`;
      const render = () => {
        const pool = p.queue.map((t) => ({ ...t, you: false }));
        if (yourRate !== null)
          pool.push({ name: "You", rate: yourRate, vsize: p.size, you: true });
        const blocks = project(pool);
        el.querySelectorAll("[data-r]").forEach((b) =>
          b.setAttribute(
            "aria-pressed",
            String(Number(b.dataset.r) === yourRate),
          ),
        );
        el.querySelector("[data-blocks]").innerHTML = blocks
          .map((b, i) => {
            const lo = Math.min(...b.txs.map((t) => t.rate));
            const hasYou = b.txs.some((t) => t.you);
            return (
              `<button type="button" class="blk-card${hasYou ? " you" : ""}" data-blk="${i}" aria-pressed="${seen.has(i)}">` +
              `${ico("layers")}<b>Block ${i + 1}${i === 0 ? " · next" : ""}</b>` +
              `<span class="small">${fmt(b.used)} of ${fmt(p.capacity)} vB</span>` +
              `<span class="small">${b.txs.length} payments</span>` +
              `<span class="small">lowest rate ${lo} sat/vB</span></button>`
            );
          })
          .join("");
        el.querySelectorAll("[data-blk]").forEach((card) => {
          card.onclick = () => {
            const i = Number(card.dataset.blk);
            const b = blocks[i];
            seen.add(i);
            const hi = Math.max(...b.txs.map((t) => t.rate));
            const lo = Math.min(...b.txs.map((t) => t.rate));
            const names = b.txs.map((t) => (t.you ? "You" : t.name)).join(", ");
            $("[data-result]", el).innerHTML =
              ico("box") +
              `Block ${i + 1} holds ${b.txs.length} payments, rates ${hi} down to ${lo} sat/vB.<br><span class="small">${names}</span>`;
            card.setAttribute("aria-pressed", "true");
            if (seen.size >= base.length) fin();
          };
        });
        if (yourRate !== null) {
          const idx = blocks.findIndex((b) => b.txs.some((t) => t.you));
          $("[data-result]", el).innerHTML =
            ico("target") +
            `Your ${p.size} vB payment at ${yourRate} sat/vB lands in <b>block ${idx + 1}</b>.`;
        }
      };
      el.querySelectorAll("[data-r]").forEach((b) => {
        b.onclick = () => {
          yourRate = Number(b.dataset.r);
          render();
        };
      });
      render();
    },

    // Be the miner: tap the payments in the order a miner should take them, best fee per vbyte first.
    SortBids(el, fin, p) {
      el.classList.add("try", "explorer");
      const fmt = (n) => n.toLocaleString("en-US");
      const rate = (b) => b.fee / b.vsize;
      const order = [...p.bids]
        .sort((a, b) => rate(b) - rate(a))
        .map((b) => b.id);
      const placed = [];
      el.innerHTML =
        `<span class="label">${ico("layers")}${p.label}</span>` +
        `<p>${p.intro}</p>` +
        `<div class="bids" role="group" aria-label="Payments">` +
        p.bids
          .map(
            (b) =>
              `<button type="button" class="bid" data-id="${b.id}"><span class="stamp">${b.id}</span><b>${fmt(b.fee)} sat</b><span>${b.vsize} vB</span></button>`,
          )
          .join("") +
        `</div>` +
        `<div class="queue" data-queue><span class="small">Miner’s queue:</span></div>` +
        `<p class="activity-status" data-status role="status" aria-live="polite">${ico("target")}Tap the best deal per vbyte first.</p>`;
      const status = $("[data-status]", el);
      el.querySelectorAll("[data-id]").forEach((card) => {
        card.onclick = () => {
          const id = card.dataset.id;
          if (placed.includes(id)) return;
          if (id !== order[placed.length]) {
            status.dataset.result = "bad";
            status.innerHTML =
              ico("cross") +
              "Not that one yet. Compare fee per vbyte, not the total.";
            return;
          }
          const bid = p.bids.find((b) => b.id === id);
          placed.push(id);
          card.classList.add("placed");
          card.disabled = true;
          card.insertAdjacentHTML(
            "beforeend",
            `<span class="rate">${rate(bid)} sat/vB</span>`,
          );
          $("[data-queue]", el).insertAdjacentHTML(
            "beforeend",
            `<span class="tile in">${ico("check")}${placed.length}. ${id}</span>`,
          );
          status.dataset.result = "good";
          if (placed.length === order.length) {
            status.innerHTML = ico("check") + p.done;
            fin();
          } else {
            status.innerHTML = ico("check") + "Correct. Who is next?";
          }
        };
      });
    },

    ScamChat(el, fin, p) {
      el.classList.add("try", "explorer");
      let step = 0,
        slips = 0;
      const render = () => {
        const scene = p.steps[step];
        el.innerHTML = `<span class="label">${p.label}</span><p>${p.intro}</p><p class="scam-meter" role="status">Risky choices: ${slips} of ${p.steps.length}</p><article class="scam-message"><strong>${scene.sender}</strong><p>${scene.message}</p><div class="scam-options" role="group" aria-label="Choose Aarav's reply">${scene.options.map((option, index) => `<button type="button" class="ghost" data-option="${index}">${option.text}</button>`).join("")}</div><p data-feedback class="scam-feedback" hidden></p></article><button type="button" data-next hidden>${step === p.steps.length - 1 ? "End the chat safely" : "Continue the chat"}</button>`;
        const status = $(".scam-meter", el),
          feedback = $(`[data-feedback]`, el);
        el.querySelectorAll("[data-option]").forEach(
          (button) =>
            (button.onclick = () => {
              const option = scene.options[Number(button.dataset.option)];
              if (!option.safe) {
                slips++;
                status.textContent = `Risky choices: ${slips} of ${p.steps.length}`;
              }
              feedback.hidden = false;
              feedback.textContent = option.result;
              el.querySelectorAll("[data-option]").forEach(
                (item) => (item.disabled = true),
              );
              const next = $("[data-next]", el);
              next.hidden = false;
              next.onclick = () => {
                if (step < p.steps.length - 1) {
                  step++;
                  render();
                } else {
                  const result = slips ? p.slipDone : p.done;
                  el.innerHTML = `<span class="label">${p.label}</span><p class="activity-status" data-result="good">${result}</p>`;
                  fin();
                }
              };
            }),
        );
      };
      render();
    },

    RestoreLab(el, fin, p) {
      el.classList.add("try", "explorer");
      el.innerHTML = `<span class="label">${p.label}</span><p>${p.intro}</p><section class="restore-terminal"><div><strong>Backup</strong><span>Fictional recovery backup: loaded</span></div><div><strong>Passphrase</strong><span>Hidden for safety</span></div><div><strong>Wallet result</strong><span data-wallet-result>Not restored yet</span></div><p data-restore-status aria-live="polite">Choose a recovery note. No recovery words are shown or requested.</p><div class="restore-actions">${p.options.map((option, index) => `<button type="button" class="ghost" data-try="${option.id}">${option.label}</button>`).join("")}</div><button type="button" data-reset hidden>Try another recovery note</button></section>`;
      const result = $("[data-wallet-result]", el),
        status = $("[data-restore-status]", el),
        reset = $("[data-reset]", el);
      el.querySelectorAll("[data-try]").forEach(
        (button) =>
          (button.onclick = () => {
            const option = p.options.find(
              (item) => item.id === button.dataset.try,
            );
            el.querySelectorAll("[data-try]").forEach(
              (option) => (option.disabled = true),
            );
            if (!option.correct) {
              result.textContent = option.result;
              status.dataset.result = "bad";
              status.textContent = option.feedback;
            } else {
              result.textContent = option.result;
              status.dataset.result = "good";
              status.textContent = option.feedback;
              fin();
            }
            reset.hidden = false;
          }),
      );
      reset.onclick = () => {
        result.textContent = "Not restored yet";
        status.removeAttribute("data-result");
        status.textContent =
          "Choose a recovery note. No recovery words are shown or requested.";
        el.querySelectorAll("[data-try]").forEach(
          (option) => (option.disabled = false),
        );
        reset.hidden = true;
      };
    },

    DecisionTrail(el, fin, p) {
      el.classList.add("try", "explorer");
      let index = 0;
      const render = () => {
        const item = p.steps[index];
        el.innerHTML = `<span class="label">${p.label}</span><p>${p.intro}</p><p class="triage-count">Decision ${index + 1} of ${p.steps.length}</p><article class="triage-item"><h3>${item.title}</h3><p>${item.prompt}</p><div class="triage-options">${item.options.map((o) => `<button type="button" class="ghost" data-choice="${o.id}">${o.text}</button>`).join("")}</div><p data-explain class="triage-explanation" hidden></p></article><p class="activity-status" data-status role="status">Choose the next action.</p><button type="button" data-next hidden>Next decision</button>`;
        el.querySelectorAll("[data-choice]").forEach(
          (button) =>
            (button.onclick = () => {
              const choice = item.options.find(
                  (o) => o.id === button.dataset.choice,
                ),
                status = $("[data-status]", el);
              if (!choice.correct) {
                status.dataset.result = "bad";
                status.textContent = choice.feedback;
                return;
              }
              el.querySelectorAll("[data-choice]").forEach(
                (b) => (b.disabled = true),
              );
              $("[data-explain]", el).hidden = false;
              $("[data-explain]", el).textContent = choice.feedback;
              status.dataset.result = "good";
              status.textContent =
                item.successText || "That choice fits this situation.";
              const next = $("[data-next]", el);
              next.textContent =
                index === p.steps.length - 1
                  ? "Finish the response"
                  : "Next decision";
              next.hidden = false;
              next.onclick = () => {
                if (++index < p.steps.length) render();
                else {
                  el.innerHTML = `<span class="label">${p.label}</span><p class="activity-status" data-result="good">${p.done}</p>`;
                  fin();
                }
              };
            }),
        );
      };
      render();
    },

    // Rehearse recovery choices without collecting real wallet secrets.
    RecoveryDrill(el, fin, p) {
      el.classList.add("try", "explorer");
      let index = 0;
      const render = () => {
        const scenario = p.scenarios[index];
        el.innerHTML = `<span class="label">${p.label}</span><div class="recovery-scenario"><p class="recovery-count">Incident ${index + 1} of ${p.scenarios.length}</p><h3>${scenario.title}</h3><p>${scenario.story}</p><label for="${p.key}-${index}">${scenario.prompt}</label><textarea id="${p.key}-${index}" data-plan placeholder="Write a recovery plan in your own words"></textarea><button type="button" class="ghost" data-review>Compare with a safe plan</button><div class="recovery-model" data-model hidden>${scenario.model}</div></div><p class="activity-status" data-status role="status" aria-live="polite">Do not enter real recovery words or private keys here.</p><button type="button" data-next hidden>${index === p.scenarios.length - 1 ? "Finish the drill" : "Next incident"}</button>`;
        $(`[data-review]`, el).onclick = () => {
          const plan = $(`[data-plan]`, el);
          const status = $(`[data-status]`, el);
          if (!enough(plan.value)) {
            status.dataset.result = "bad";
            status.textContent =
              "Write your plan before reviewing the example. Never type a real recovery phrase here.";
            plan.focus();
            return;
          }
          $(`[data-model]`, el).hidden = false;
          $(`[data-review]`, el).disabled = true;
          if (
            p.enableRubric &&
            typeof window.enhanceRecoveryDrill === "function"
          ) {
            window.enhanceRecoveryDrill(el, scenario, plan.value);
          }
          status.dataset.result = "good";
          status.textContent =
            "Compare your plan with the example, then continue.";
          const next = $(`[data-next]`, el);
          next.hidden = false;
          next.onclick = () => {
            index++;
            if (index < p.scenarios.length) render();
            else {
              el.innerHTML = `<span class="label">${p.label}</span><p class="activity-status" data-result="good">${p.done}</p>`;
              fin();
            }
          };
        };
      };
      render();
    },

    // Build a non-secret continuity card for an unavailable shop owner.
    SecurityCard(el, fin, p) {
      el.classList.add("try", "explorer", "security-card-builder");
      let index = 0;
      const chosen = [];
      const render = () => {
        const line = p.lines[index];
        el.innerHTML = `<span class="label">${p.label}</span><p>${p.intro}</p><p class="security-card-warning">This card may contain procedures, never a seed phrase, private key, PIN, passphrase, or exact backup location.</p><p class="triage-count">Card line ${index + 1} of ${p.lines.length}</p><article class="triage-item"><h3>${line.label}</h3><div class="triage-options">${line.options.map((o, i) => `<button type="button" class="ghost" data-pick="${i}">${o.text}</button>`).join("")}</div><p data-explain class="triage-explanation" hidden></p></article><p class="activity-status" data-status role="status">Choose the procedure Meera can safely follow.</p><button type="button" data-next hidden>${index === p.lines.length - 1 ? "Build the Security Card" : "Next card line"}</button><article class="security-card-preview" data-preview hidden><h3>Aarav and Meera's Friday Security Card</h3><p>Shop continuity plan</p><dl data-card-content></dl></article>`;
        el.querySelectorAll("[data-pick]").forEach(
          (button) =>
            (button.onclick = () => {
              const option = line.options[Number(button.dataset.pick)],
                status = $("[data-status]", el);
              if (!option.safe) {
                status.dataset.result = "bad";
                status.textContent = option.feedback;
                return;
              }
              chosen[index] = { label: line.label, text: option.text };
              button.classList.add("decision-selected");
              el.querySelectorAll("[data-pick]").forEach(
                (b) => (b.disabled = true),
              );
              $("[data-explain]", el).hidden = false;
              $("[data-explain]", el).textContent = option.feedback;
              status.dataset.result = "good";
              status.textContent = "Safe procedure selected.";
              const next = $("[data-next]", el);
              next.hidden = false;
              next.onclick = () => {
                if (++index < p.lines.length) {
                  render();
                  return;
                }
                el.innerHTML = `<span class="label">${p.label}</span><article class="security-card-preview"><h3>Aarav and Meera's Friday Security Card</h3><p>Shop continuity plan</p><dl data-card-content></dl></article><p class="activity-status" data-result="good">${p.done}</p>`;
                const list = $("[data-card-content]", el);
                chosen.forEach((entry) => {
                  const dt = document.createElement("dt"),
                    dd = document.createElement("dd");
                  dt.textContent = entry.label;
                  dd.textContent = entry.text;
                  list.append(dt, dd);
                });
                fin();
              };
            }),
        );
      };
      render();
    },

    // Review the transaction on the signer, then explain its trust boundary.
    SignerReview(el, fin, p) {
      el.classList.add("try", "explorer");
      let round = 0;
      const renderFollowup = () => {
        const status = $(`[data-status]`, el);
        el.insertAdjacentHTML(
          "beforeend",
          `<div class="signer-followup"><label for="${p.key}-review">What did the hardware signer protect, and what still had to be checked by Aarav?</label><textarea id="${p.key}-review" data-review placeholder="Explain what the signer can and cannot verify"></textarea><button type="button" class="ghost" data-compare>Compare with one explanation</button><p class="signer-model" data-model hidden>${p.model}</p></div>`,
        );
        $(`[data-compare]`, el).onclick = () => {
          const review = $(`[data-review]`, el);
          if (!review.value.trim()) {
            status.dataset.result = "bad";
            status.textContent =
              "Write your explanation before comparing it with the example.";
            review.focus();
            return;
          }
          $(`[data-model]`, el).hidden = false;
          $(`[data-compare]`, el).disabled = true;
          status.dataset.result = "good";
          status.textContent = p.done;
          fin();
        };
      };
      const renderRound = () => {
        const scenario = p.rounds[round];
        const changed = (field) => {
          if (field === "Fee") {
            const limit = Number(
              (scenario.invoiceFee.match(/[\d,]+/) || ["0"])[0].replaceAll(
                ",",
                "",
              ),
            );
            const fee = Number(
              (scenario.deviceFee.match(/[\d,]+/) || ["0"])[0].replaceAll(
                ",",
                "",
              ),
            );
            return fee > limit;
          }
          const expected = {
            Recipient: scenario.invoiceAddress,
            Amount: `${scenario.invoiceAmount} BTC`,
            Change: scenario.invoiceChange,
          }[field];
          const actual = {
            Recipient: scenario.deviceAddress,
            Amount: `${scenario.deviceAmount} BTC`,
            Change: scenario.deviceChange,
          }[field];
          return actual !== expected;
        };
        const deviceValue = (field, value) =>
          `<span class="sign-value" data-field="${field}">${value}</span>`;
        el.innerHTML =
          `<span class="label">${p.label}</span><p>${p.intro}</p><p class="signing-round">Payment review ${round + 1} of ${p.rounds.length}: ${scenario.title}</p>` +
          `<div class="sign-review-grid"><section><h3>Trusted invoice and plan</h3><dl><dt>Wallet input</dt><dd>${scenario.inputAmount}</dd><dt>Recipient</dt><dd>${scenario.invoiceAddress}</dd><dt>Amount</dt><dd>${scenario.invoiceAmount} BTC</dd><dt>Fee limit</dt><dd>${scenario.invoiceFee}</dd><dt>Expected change</dt><dd>${scenario.invoiceChange}</dd></dl></section><section><h3>Computer screen</h3><dl><dt>Recipient</dt><dd>${scenario.desktopAddress}</dd><dt>Amount</dt><dd>${scenario.desktopAmount} BTC</dd><dt>Fee</dt><dd>${scenario.desktopFee}</dd><dt>Change</dt><dd>${scenario.desktopChange}</dd></dl></section><section class="device-screen"><h3>Hardware signer display</h3><dl><dt>Recipient</dt><dd>${deviceValue("Recipient", scenario.deviceAddress)}</dd><dt>Amount</dt><dd>${deviceValue("Amount", `${scenario.deviceAmount} BTC`)}</dd><dt>Fee</dt><dd>${deviceValue("Fee", scenario.deviceFee)}</dd><dt>Change</dt><dd>${deviceValue("Change", scenario.deviceChange)}</dd></dl></section></div>` +
          `<div class="signer-actions"><button type="button" class="ghost" data-action="approve">Approve and sign</button><button type="button" class="ghost" data-action="cancel">Cancel signing</button></div>` +
          `<p class="activity-status" data-status role="status" aria-live="polite">Compare the trusted invoice with the details on the hardware signer.</p><button type="button" data-next hidden>${round === p.rounds.length - 1 ? "Explain the signer" : "Review the next payment"}</button>`;
        const status = $(`[data-status]`, el);
        const revealDifferences = () => {
          el.querySelectorAll(".device-screen [data-field]").forEach(
            (value) => {
              if (changed(value.dataset.field)) value.classList.add("mismatch");
            },
          );
        };
        const resolve = (action) => {
          if (action !== scenario.correctAction) {
            status.dataset.result = "bad";
            status.textContent =
              "That choice does not fit the details shown. Recheck the trusted plan, computer, and signer before trying again.";
            return;
          }
          // Show the mismatching fields only after the learner has made the right decision.
          // Highlighting them after a wrong guess would disclose the answer and invite retries by elimination.
          revealDifferences();
          status.dataset.result = "good";
          status.textContent = scenario.explanation;
          $(`[data-action="${action}"]`, el).classList.add("decision-selected");
          el.querySelectorAll("[data-action]").forEach(
            (button) => (button.disabled = true),
          );
          const next = $(`[data-next]`, el);
          next.hidden = false;
          next.onclick = () => {
            round++;
            if (round < p.rounds.length) renderRound();
            else renderFollowup();
          };
        };
        el.querySelectorAll("[data-action]").forEach((button) =>
          button.addEventListener("click", () =>
            resolve(button.dataset.action),
          ),
        );
      };
      renderRound();
    },
  };

  const BLOCKS = {
    text: (b) => wrap(md(b.md)),
    aside: (b) => wrap(inline(b.md).replace(/\n\n/g, "<br><br>"), "aside"),
    heading: (b) => {
      const h = document.createElement("h3");
      h.textContent = b.text;
      return h;
    },
    table: (b) =>
      wrap(
        `<table><thead><tr>${b.headers.map((h) => `<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>` +
          b.rows
            .map(
              (r) =>
                `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`,
            )
            .join("") +
          `</tbody></table>`,
      ),
    figure: (b) => {
      const el = document.createElement("figure");
      const a =
        typeof ASSETS[b.asset] === "function"
          ? ASSETS[b.asset]()
          : ASSETS[b.asset];
      el.innerHTML =
        (/^(https?:|data:)/.test(a)
          ? `<img src="${a}" alt="${escapeHTML(b.caption)}" style="max-width:100%">`
          : a) + `<figcaption>${inline(b.caption)}</figcaption>`;
      return el;
    },
    timeline: (b) =>
      wrap(
        b.items.map((i) => `<div><b>${i.when}</b>${i.text}</div>`).join(""),
        "tl",
      ),
    code: (b) =>
      wrap(
        `<div class="termbox">${b.lines.map((l) => `<div class="tline"><span class="tprompt">$</span>${escapeHTML(l.cmd)}</div><div class="tout">${escapeHTML(l.out)}</div>`).join("")}</div>`,
      ),
    widget: (b) => {
      const el = wrap("");
      WIDGETS[b.name](el, () => done(b.id), b.props || {});
      return el;
    },
    choice: (b) => {
      const el = wrap(
        `<div class="try"><span class="label">Your turn</span>${md(b.prompt)}${b.options.map((o) => `<button class="opt" data-k="${o.key}"><b>${o.title}.</b> ${o.desc}</button>`).join("")}<textarea placeholder="${b.ask}"></textarea><button data-go>Show me</button><div class="out" style="margin-top:14px"></div></div>`,
      );
      let k = null;
      el.querySelectorAll(".opt").forEach(
        (x) =>
          (x.onclick = () => {
            k = x.dataset.k;
            el.querySelectorAll(".opt").forEach((y) =>
              y.classList.toggle("right", y === x),
            );
          }),
      );
      $("[data-go]", el).onclick = () => {
        const o = b.options.find((o) => o.key === k);
        $(".out", el).innerHTML = o
          ? `<p><b>${o.feedback}</b></p><p>${b.after}</p>`
          : "<p><i>Choose a design first.</i></p>";
        if (o) done(b.id);
      };
      return el;
    },
    quiz: (b) => {
      const el = wrap(
        b.questionIds
          .map((id) => {
            const q = QB[id];
            return `<div class="q"><b>${q.prompt}</b>${q.options.map((t, j) => `<button class="opt" data-q="${id}" data-j="${j}">${t}</button>`).join("")}<div class="msg" id="f-${id}"></div></div>`;
          })
          .join(""),
      );
      el.querySelectorAll("[data-q]").forEach(
        (x) =>
          (x.onclick = () => {
            const q = QB[x.dataset.q],
              ok = +x.dataset.j === q.answer;
            x.classList.add(ok ? "right" : "wrong");
            $("#f-" + q.id, el).textContent = ok ? q.right : q.wrong;
            if (ok) done("q:" + q.id);
          }),
      );
      return el;
    },
    reflect: (b) => {
      const el = wrap(
        `<div class="try"><span class="label">Write your note</span><p>${b.prompt}</p><textarea placeholder="${b.placeholder}"></textarea><button data-go>Compare with an example</button><div class="out"></div></div>`,
      );
      $("[data-go]", el).onclick = () => {
        const note = $("textarea", el);
        if (!enough(note.value)) {
          $(".out", el).innerHTML =
            "<p><i>Write a few words of your own first, then compare.</i></p>";
          note.focus();
          return;
        }
        $(".out", el).innerHTML =
          `<p>${inline(b.model)}</p><p class="small">Use this as a comparison, not something you need to copy word for word.</p>`;
        done(b.id);
      };
      return el;
    },
    next: () => {
      const n = L.next;
      if (!n)
        return wrap(
          `<div class="label">End of ${L.module}</div><h3>${L.title} is complete</h3><p>Return to the course overview to review the module.</p>`,
          "next",
        );
      return wrap(
        `<div class="label">Next lesson</div><h3>${n.id} ${n.title}</h3><p>${n.teaser}</p>`,
        "next",
      );
    },
  };

  function start(extra = {}) {
    const wrapWidget = (fn) =>
      extra.widgetArgs === "el-p-fin" ? (el, fin, p) => fn(el, p, fin) : fn;
    for (const [name, fn] of Object.entries(extra.widgets || {}))
      WIDGETS[name] = wrapWidget(fn);
    Object.assign(ASSETS, extra.assets);

    shuffleOptions(Object.values(QB));
    L.sections.forEach((s) =>
      s.blocks.forEach((b) => b.type === "widget" && shuffleOptions(b.props)),
    );

    const errs = [];
    L.sections.forEach((s) =>
      s.blocks.forEach((b) => {
        if (!BLOCKS[b.type]) errs.push(`${s.id}: unknown block "${b.type}"`);
        if (b.type === "widget" && !WIDGETS[b.name])
          errs.push(`${s.id}: unknown widget "${b.name}"`);
        if (b.type === "figure" && !ASSETS[b.asset])
          errs.push(`${s.id}: missing asset "${b.asset}"`);
        if (b.type === "quiz")
          b.questionIds.forEach((q) => {
            if (!QB[q]) errs.push(`${s.id}: missing question "${q}"`);
          });
      }),
    );
    if (errs.length) {
      const w = $("#warn");
      w.style.display = "block";
      w.textContent = errs.join("\n");
    }

    $("#head").innerHTML =
      `<div class="kicker">${L.phase} · ${L.module}</div><h1>${L.title}</h1><p class="sub">${L.subtitle}</p><div class="meta">Lesson ${L.id} · about ${L.minutes} minutes · ${L.level}</div>`;
    const main = $("#lesson");
    L.sections.forEach((s) => {
      const sec = document.createElement("section");
      sec.id = s.id;
      sec.innerHTML = `<div class="label">${s.label}</div><h2>${s.title}</h2>`;
      s.blocks.forEach((b) => {
        if (BLOCKS[b.type]) sec.appendChild(BLOCKS[b.type](b));
      });
      main.appendChild(sec);
    });
    fitFigures();
    prog();
  }

  // Figures whose text would render under 8px get a minimum width and scroll sideways instead.
  function fitFigures() {
    document.querySelectorAll("figure > svg").forEach((svg) => {
      const vbW = svg.viewBox.baseVal.width;
      let min = Infinity;
      svg.querySelectorAll("text").forEach((t) => {
        if (t.textContent.trim())
          min = Math.min(min, parseFloat(getComputedStyle(t).fontSize) || min);
      });
      if (!vbW || min === Infinity) return;
      if ((svg.getBoundingClientRect().width * min) / vbW < 8) {
        svg.style.minWidth = Math.ceil((vbW * 9) / min) + "px";
        svg.parentElement.style.overflowX = "auto";
      }
    });
  }

  // Lessons with their own widgets set LESSON_MANUAL_START and call start() themselves.
  window.LessonEngine = {
    helpers: {
      $,
      L,
      QB,
      inline,
      inl: inline,
      md,
      wrap,
      escapeHTML,
      done,
      prog,
    },
    start,
  };
  if (!window.LESSON_MANUAL_START) start();
})();
