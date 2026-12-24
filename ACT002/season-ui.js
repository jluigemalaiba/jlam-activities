(function initializeSeasonUI() {
  "use strict";
  const E = window.DRSeason;
  const LABELS = {
    relationships: "Connections",
    mini: "Mini",
    maxi: "Maxi",
    runway: "Runway",
    untucked: "Untucked",
    judging: "Judging 1",
    deliberation: "Judging 2",
    lipsync: "Lipsync",
    tournament: "LaLaPaRuZa",
    lipstick: "Lipstick Reveal",
    returnReveal: "The Comeback",
    returnSwap: "The Spot Swap",
    outcome: "Results",
    track: "Track Record",
    return: "Return",
    qualification: "Qualification",
    reunion: "The Queens Return",
    finalists: "Finalists",
    congeniality: "Miss Congeniality",
    pairings: "Pairings",
    crowning: "Crowning",
    summary: "Season Summary",
  };
  const badge = (status, blocked = false, displayLabel = null) => {
    const tournament = ["WIN-RND", "LOST-RND", "WIN-LAST-BTM2"].includes(status);
    const round = tournament
      ? /(?:Final|Last) RND/i.test(displayLabel || "")
        ? "final"
        : displayLabel?.match(/\b(\d+)(?:st|nd|rd|th)\s+RND\b/i)?.[1] || "1"
      : null;
    return `<span class="sim-status is-${String(status)
      .toLowerCase()
      .replace(
        /[^a-z0-9_-]/g,
        "-",
      )}${blocked ? " is-blocked" : ""}"${round ? ` data-round="${round}"` : ""}${blocked ? ' title="Blocked This Episode"' : status === "LOW" ? ' title="Negative critiques, but safe from the bottom two"' : ""}>${displayLabel ? esc(displayLabel) : status === "RUNNERUP" ? "RUNNER-UP" : status === "GUEST" ? "GUEST" : status === "TOP2" ? "TOP 2" : esc(status)}${blocked ? "/BLCK" : ""}</span>`;
  };
  const legendaryStar = () =>
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.8 1.2 6.9-6.2-3.3-6.2 3.3L7 14.1 2 9.3l6.9-1z"/></svg>';

  function steps(ep) {
    if (ep.tournament)
      return ["tournament", ...(ep.kind === "return" ? ["returnReveal"] : []), "outcome", "track"];
    if (ep.kind === "return")
      return [
        "return",
        "untucked",
        ...(ep.lipSyncs.length ? ["lipsync"] : []),
        "returnReveal",
        "outcome",
        "track",
      ];
    if (ep.kind === "qualifier") return ["untucked", "qualification", "outcome", "track"];
    if (ep.kind === "finale")
      return [
        "reunion",
        "finalists",
        "runway",
        "untucked",
        "congeniality",
        "pairings",
        "lipsync",
        "crowning",
        "track",
        "summary",
      ];
    return [
      "mini",
      "maxi",
      "runway",
      "judging",
      "untucked",
      "deliberation",
      "lipsync",
      ...(ep.lipstick ? ["lipstick"] : []),
      "outcome",
      "track",
    ];
  }
  function ordinalRank(rank) {
    const ending =
      rank % 100 >= 11 && rank % 100 <= 13
        ? "th"
        : { 1: "st", 2: "nd", 3: "rd" }[rank % 10] || "th";
    return `${rank}${ending}`;
  }
  function rankLabel(rank, ranks) {
    if (!rank) return "TBA";
    const count = Object.values(ranks).filter((value) => value === rank).length || 1;
    return Array.from({ length: count }, (_, index) => ordinalRank(rank + index)).join("/");
  }
  function seasonRanks(s) {
    const ranks = {};
    const remaining = new Set(s.queens.map((queen) => queen.id));
    const exits = [];
    let finale;
    for (const ep of s.episodes) {
      const eliminated = (ep.eliminated || []).filter((id) => remaining.has(id));
      eliminated.forEach((id) => remaining.delete(id));
      if (ep.kind === "qualifier") {
        [...ep.order.slice(s.finaleSize)].reverse().forEach((id) => exits.push([id]));
      } else if (eliminated.length) exits.push(eliminated);
      for (const id of ep.returned || []) {
        remaining.add(id);
        exits.forEach((group) => {
          const index = group.indexOf(id);
          if (index !== -1) group.splice(index, 1);
        });
      }
      if (ep.kind === "finale") finale = ep;
    }
    let nextRank = remaining.size + 1;
    for (const group of [...exits].reverse()) {
      group.forEach((id) => {
        ranks[id] = nextRank;
      });
      nextRank += group.length;
    }
    if (finale)
      finale.participants.forEach((id) => {
        ranks[id] = id === finale.winner ? 1 : id === finale.runnerUp ? 2 : 3;
      });
    return ranks;
  }
  function trackRecordOrder(s, ranks) {
    const order =
      s.status === "complete" ? [...s.standings] : [...s.active, ...[...s.eliminated].reverse()];
    if (s.options.season === "All Winners") {
      order.sort((a, b) => (ranks[a] || 0) - (ranks[b] || 0));
    }
    return order.filter((id) => s.introducedIds.includes(id));
  }
  let spotifyApiPromise;
  function spotifyAPI() {
    if (spotifyApiPromise) return spotifyApiPromise;
    spotifyApiPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = setTimeout(() => reject(new Error("Spotify embed API unavailable")), 10000);
      window.onSpotifyIframeApiReady = (api) => {
        clearTimeout(timeout);
        resolve(api);
      };
      script.src = "https://open.spotify.com/embed/iframe-api/v1";
      script.async = true;
      script.onerror = () => {
        clearTimeout(timeout);
        reject(new Error("Spotify embed API unavailable"));
      };
      document.head.append(script);
    });
    return spotifyApiPromise;
  }
  function saveSeason(s) {
    try {
      localStorage.setItem("drph-season", JSON.stringify(s));
      return true;
    } catch {
      return false;
    }
  }
  function loadSeason() {
    try {
      const s = JSON.parse(localStorage.getItem("drph-season"));
      if (!(
        s?.version === 1 &&
        Array.isArray(s.queens) &&
        s.queens.length >= 4 &&
        Array.isArray(s.episodes) &&
        s.options &&
        s.relationships &&
        s.stars
      ))
        return null;
      s.options = E.normalizeOptions(s.options, s.queens.length);
      return s;
    } catch {
      return null;
    }
  }
  const TRACK_RECORD_PNG = Object.freeze({
    fileName: "DragRaceFilipinasSimulator.png",
    maxPixels: 16000000,
    maxDimension: 16000,
    pixelRatio: 2,
    timeout: 60000,
  });

  function createTrackRecordExport(source, season, winnerName) {
    const sourceTable = source.querySelector(".sim-track");
    const tableWidth = Math.ceil(Math.max(sourceTable.scrollWidth, sourceTable.offsetWidth));
    const theme = themes.find((theme) => theme.id === season.theme) || currentTheme();
    const stage = document.createElement("section");
    stage.className = "sim-app sim-track-export";
    stage.dataset.theme = season.theme;
    stage.setAttribute("aria-hidden", "true");
    stage.inert = true;
    stage.style.width = tableWidth + "px";
    stage.innerHTML = `<header class="sim-track-export-header"><div><span class="sim-eyebrow">${esc(theme.name)} / ${esc(season.options.season)}</span><h1>Season Track Record</h1><p>Drag Race Filipinas Simulator</p></div><div class="sim-track-export-stats"><span><strong>${season.queens.length}</strong> Queens</span><span><strong>${season.episodes.length}</strong> Episodes</span></div></header>`;
    const copy = source.cloneNode(true);
    copy.removeAttribute("data-track-export-target");
    copy.querySelectorAll("img").forEach((image) => {
      image.loading = "eager";
    });
    stage.append(copy);
    const footer = document.createElement("footer");
    footer.className = "sim-track-export-footer";
    footer.innerHTML = `<span>Winner: <strong>${winnerName}</strong></span><span>Drag Race Filipinas Simulator</span>`;
    stage.append(footer);
    document.body.append(stage);
    const stageStyle = getComputedStyle(stage);
    const tableStyle = getComputedStyle(copy.querySelector(".sim-table-scroll"));
    const horizontalInset = [
      stageStyle.paddingLeft,
      stageStyle.paddingRight,
      stageStyle.borderLeftWidth,
      stageStyle.borderRightWidth,
      tableStyle.borderLeftWidth,
      tableStyle.borderRightWidth,
    ].reduce((total, value) => total + (parseFloat(value) || 0), 0);
    stage.style.width = Math.ceil(tableWidth + horizontalInset) + "px";
    return stage;
  }

  async function waitForTrackRecordAssets(stage) {
    await document.fonts?.ready;
    await Promise.all(
      Array.from(stage.querySelectorAll("img"), (image) => image.decode().catch(() => {})),
    );
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }

  function captureTrackRecordExport(stage, signal) {
    const width = Math.ceil(stage.offsetWidth);
    const height = Math.ceil(stage.offsetHeight);
    const pixelRatio = Math.min(
      TRACK_RECORD_PNG.pixelRatio,
      Math.sqrt(TRACK_RECORD_PNG.maxPixels / (width * height)),
      TRACK_RECORD_PNG.maxDimension / width,
      TRACK_RECORD_PNG.maxDimension / height,
    );
    return window.trackRecordRenderer().toBlob(stage, {
      width,
      height,
      pixelRatio,
      signal,
      timeout: TRACK_RECORD_PNG.timeout,
      preferredFontFormat: "woff2",
      style: {
        position: "relative",
        left: "0",
        top: "0",
        right: "auto",
        bottom: "auto",
        margin: "0",
        transform: "none",
      },
    });
  }

  function saveTrackRecordPng(blob) {
    if (!blob || blob.type !== "image/png") throw new Error("PNG export failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = TRACK_RECORD_PNG.fileName;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function launch(session, content, shell, onClose) {
    const s =
      session.version === 1
        ? session
        : E.createSeason(
            session.cast,
            session.options,
            crypto.getRandomValues(new Uint32Array(1))[0],
          );
    s.options = E.normalizeOptions(s.options, s.queens.length);
    for (const episode of s.episodes) {
      if (episode.kind === "return" && episode.method === "LaLaPaRuZa")
        episode.title = E.RETURN_LALAPARUZA_TITLE;
    }
    if (s.current) E.ensureTournament(s, s.current);
    if (s.current?.kind === "return" && !s.current.completed && !E.returnEligible(s)) {
      const nextEpisode = E.prepareEpisode(s);
      s.returnChoice = null;
      s.uiStep = steps(nextEpisode)[0];
    }
    s.introducedIds =
      s.introducedIds ||
      (session.version === 1 ? s.queens.map((queen) => queen.id) : [...session.arrived]);
    if (s.judgingFlowVersion !== 2) {
      if (s.current?.kind === "competition" && s.uiStep === "untucked") s.uiStep = "judging";
      s.judgingFlowVersion = 2;
    }
    if (
      s.current?.tournament &&
      !s.current.completed &&
      s.uiStep !== "relationships" &&
      s.uiStep !== "returnSwap" &&
      !steps(s.current).includes(s.uiStep)
    )
      s.uiStep = "tournament";
    if (s.current && !s.current.completed) {
      E.ensureDialogue(s, s.current);
      E.ensureFinaleJudging(s, s.current);
      E.ensureStarAwards(s, s.current);
      E.ensureLipstickChoices(s, s.current);
    }
    s.theme = s.theme || app.theme;
    document.documentElement.dataset.theme = s.theme;
    let historyIndex = null;
    shell.classList.add("is-season");
    shell.setAttribute("aria-label", "Drag Race season simulator");
    const q = (id) => E.queen(s, id);
    const name = (id) => esc(q(id)?.name || "Queen");
    const face = (id, classes = "") =>
      `<span class="sim-face ${classes}">${queenArt(q(id), undefined, true)}</span>`;
    const identity = (id, detail = esc(seasonLabel(q(id)?.season || "custom"))) =>
      `<div class="sim-identity">${face(id)}<span><strong>${name(id)}</strong>${detail ? `<small>${detail}</small>` : ""}</span></div>`;
    const persist = () => {
      if (saveSeason(s)) syncStartBarSeason();
    };
    const pageTitle = (eyebrow, title, description = "") =>
      `<header class="sim-page-title"><span class="sim-eyebrow">${esc(eyebrow)}</span><h2 tabindex="-1">${esc(title)}</h2>${description ? `<p>${esc(description)}</p>` : ""}</header>`;
    const note = (text) =>
      text && !text.startsWith("A non-elimination showcase")
        ? `<p class="sim-note">${esc(text)}</p>`
        : "";
    const cards = (values) => `<div class="sim-card-grid">${values.join("")}</div>`;
    const connectionIds = () => s.active.filter((id) => s.introducedIds.includes(id));
    function relationshipsPage() {
      const ids = connectionIds();
      return (
        pageTitle(
          `BEFORE EPISODE ${s.episodes.length + 1}`,
          "The connections are forming.",
          "Set the connections that shape Untucked, confessionals, votes, and strategic choices.",
        ) +
        `<section class="sim-relationships" aria-label="Queen relationships"><div class="sim-matrix-toolbar d-flex flex-wrap align-items-center justify-content-between gap-3"><div><h3>Connection Map</h3><p>Hover or focus for details. Click or tap a cell to change it.</p></div><div class="d-flex flex-wrap gap-2"><button type="button" class="sim-secondary" data-relationships-reset="clear">Clear all</button><button type="button" class="sim-primary" data-relationships-reset="random">${icon("shuffle", "icon-sm")} Randomize all</button></div></div><div class="sim-matrix-scroll table-responsive" tabindex="0" aria-label="Relationships; scroll to see every queen"><table class="sim-matrix"><caption class="visually-hidden">Mutual relationships between the queens. Row and column headers identify each pair.</caption><thead><tr><th scope="col"><span>QUEENS</span></th>${ids.map((id) => `<th scope="col"><div class="sim-matrix-column" title="${name(id)}">${face(id)}<span>${name(id)}</span></div></th>`).join("")}</tr></thead><tbody>${ids
          .map(
            (a, row) =>
              `<tr><th scope="row" title="${name(a)}">${identity(a)}</th>${ids
                .map((b, column) => {
                  if (a === b)
                    return '<td class="sim-matrix-self"><span aria-label="Same queen">&mdash;</span></td>';
                  const type = E.relationshipType(E.relationship(s, a, b));
                  return `<td><button type="button" class="sim-relation is-${type.id}" data-relationship-pair="${row},${column}" tabindex="${row === 0 && column === 1 ? "0" : "-1"}" aria-haspopup="dialog" aria-label="${name(a)} and ${name(b)}: ${type.label}. Edit relationship.">${type.short}</button></td>`;
                })
                .join("")}</tr>`,
          )
          .join(
            "",
          )}</tbody></table></div><div class="sim-matrix-legend d-flex flex-wrap gap-2">${E.RELATIONSHIPS.map((type) => `<span class="sim-relation is-${type.id}">${type.label}</span>`).join("")}</div><p class="sim-matrix-help">Relationships are mutual. Clear all sets every visible pair to Neutral.</p><p class="visually-hidden" role="status" data-relationship-status></p></section>` +
        `<div class="sim-format-strip">${optionGroups.map(([key, label]) => `<span><small>${label}</small><strong>${esc(s.options[key])}</strong></span>`).join("")}</div>`
      );
    }
    function bindRelationships() {
      const table = content.querySelector(".sim-matrix-scroll");
      if (!table) return;
      const ids = connectionIds();
      let popover = null,
        anchor = null,
        editing = false,
        skipFocus = false,
        popoverObserver = null;
      const hide = (restore = false) => {
        const previous = anchor;
        popoverObserver?.disconnect();
        popoverObserver = null;
        popover?.remove();
        previous?.removeAttribute("aria-describedby");
        previous?.removeAttribute("aria-expanded");
        popover = null;
        anchor = null;
        editing = false;
        if (restore && previous?.isConnected) {
          skipFocus = document.activeElement !== previous;
          previous.focus({ preventScroll: true });
        }
      };
      const refresh = (selector, message = "") => {
        const left = table.scrollLeft,
          top = table.scrollTop;
        persist();
        render(false, true);
        const nextTable = content.querySelector(".sim-matrix-scroll");
        nextTable.scrollLeft = left;
        nextTable.scrollTop = top;
        content.querySelector(selector)?.focus({ preventScroll: true });
        content.querySelector("[data-relationship-status]").textContent = message;
      };
      const positionPopover = () => {
        if (!popover || !anchor?.isConnected) return;
        const bounds = shell.getBoundingClientRect(),
          cell = anchor.getBoundingClientRect();
        const viewport = window.visualViewport;
        const screenLeft = viewport?.offsetLeft || 0,
          screenTop = viewport?.offsetTop || 0;
        const screenRight = screenLeft + (viewport?.width || window.innerWidth);
        const screenBottom = screenTop + (viewport?.height || window.innerHeight);
        const leftEdge = Math.max(screenLeft, bounds.left) + 12,
          rightEdge = Math.min(screenRight, bounds.right) - 12;
        const topEdge = Math.max(screenTop, bounds.top) + 12,
          bottomEdge = Math.min(screenBottom, bounds.bottom) - 12;
        popover.style.maxWidth = `${Math.max(0, rightEdge - leftEdge)}px`;
        popover.style.maxHeight = `${Math.max(0, bottomEdge - topEdge)}px`;
        const rect = popover.getBoundingClientRect();
        const preferredLeft =
          cell.right + 12 + rect.width <= rightEdge ? cell.right + 12 : cell.left - rect.width - 12;
        popover.style.left = `${Math.max(leftEdge, Math.min(preferredLeft, rightEdge - rect.width))}px`;
        popover.style.top = `${Math.max(topEdge, Math.min(cell.top - 12, bottomEdge - rect.height))}px`;
      };
      const show = (button, edit = false) => {
        if (editing || (!edit && popover && anchor === button)) return;
        hide();
        anchor = button;
        editing = edit;
        const [row, column] = button.dataset.relationshipPair.split(",").map(Number);
        const a = ids[row],
          b = ids[column],
          score = E.relationship(s, a, b),
          type = E.relationshipType(score);
        const signed = score > 0 ? `+${score}` : String(score);
        popover = document.createElement("div");
        popover.id = "sim-relationship-details";
        popover.className = `sim-relationship-popover ${edit ? "is-editing" : ""}`;
        popover.setAttribute("role", edit ? "dialog" : "tooltip");
        if (edit)
          popover.setAttribute("aria-label", `Edit ${q(a).name} and ${q(b).name}'s relationship`);
        popover.innerHTML = `<div class="sim-relationship-popover-head"><div class="sim-relationship-faces">${face(a)}${face(b)}</div><strong>${name(a)} &amp; ${name(b)}</strong>${edit ? `<button type="button" class="sim-relationship-close" aria-label="Close relationship editor">${icon("x", "icon-sm")}</button>` : ""}</div><span class="sim-relation is-${type.id}">${type.label}</span><div class="sim-relationship-directions"><div><span>${name(a)} to ${name(b)}</span><b>${signed}</b></div><div><span>${name(b)} to ${name(a)}</span><b>${signed}</b></div></div>${edit ? `<div class="sim-relationship-options" role="group" aria-label="Relationship type">${E.RELATIONSHIPS.map((option) => `<button type="button" class="sim-relation is-${option.id}" data-set-relationship="${option.id}" aria-pressed="${option.id === type.id}">${option.label}${option.id === type.id ? icon("check", "icon-xs") : ""}</button>`).join("")}</div>` : "<p>Click or tap to change</p>"}`;
        content.querySelector(".sim-app").append(popover);
        button.setAttribute("aria-describedby", popover.id);
        if (edit) button.setAttribute("aria-expanded", "true");
        positionPopover();
        if (typeof ResizeObserver !== "undefined") {
          popoverObserver = new ResizeObserver(positionPopover);
          popoverObserver.observe(popover);
        }
        popover
          .querySelector(".sim-relationship-close")
          ?.addEventListener("click", () => hide(true));
        popover.querySelectorAll("[data-set-relationship]").forEach((option) =>
          option.addEventListener("click", () => {
            if (!E.setRelationship(s, a, b, option.dataset.setRelationship)) return;
            refresh(
              `[data-relationship-pair="${row},${column}"]`,
              `${q(a).name} and ${q(b).name}: ${E.relationshipType(E.relationship(s, a, b)).label}.`,
            );
          }),
        );
        if (edit)
          popover
            .querySelector(`[data-set-relationship="${type.id}"]`)
            .focus({ preventScroll: true });
      };
      const focusCell = (button) => {
        table
          .querySelectorAll("[data-relationship-pair]")
          .forEach((cell) => (cell.tabIndex = cell === button ? 0 : -1));
      };
      table.querySelectorAll("[data-relationship-pair]").forEach((button) => {
        button.addEventListener("pointerenter", (event) => {
          if (event.pointerType !== "touch") show(button);
        });
        button.addEventListener("pointerleave", () => {
          if (!editing && anchor === button) hide();
        });
        button.addEventListener("focus", () => {
          focusCell(button);
          if (skipFocus) {
            skipFocus = false;
            return;
          }
          show(button);
        });
        button.addEventListener("blur", () => {
          if (!editing && anchor === button) hide();
        });
        button.addEventListener("click", () => show(button, true));
        button.addEventListener("keydown", (event) => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
          event.preventDefault();
          let [row, column] = button.dataset.relationshipPair.split(",").map(Number);
          const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
          const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
          do {
            if (vertical) row += direction;
            else column += direction;
          } while (row === column);
          const next = table.querySelector(`[data-relationship-pair="${row},${column}"]`);
          if (next) {
            hide();
            focusCell(next);
            next.focus({ preventScroll: true });
            next.scrollIntoView({ block: "nearest", inline: "nearest" });
          }
        });
      });
      content.querySelectorAll("[data-relationships-reset]").forEach((button) =>
        button.addEventListener("click", () => {
          const random = button.dataset.relationshipsReset === "random";
          const changed = random ? E.randomizeRelationships(s, ids) : E.clearRelationships(s, ids);
          if (changed)
            refresh(
              `[data-relationships-reset="${button.dataset.relationshipsReset}"]`,
              random
                ? "Visible relationships randomized."
                : "Visible relationships cleared to Neutral.",
            );
        }),
      );
      const outside = (event) => {
        if (popover && !popover.contains(event.target) && !anchor?.contains(event.target)) hide();
      };
      const key = (event) => {
        if (popover && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          hide(true);
        }
      };
      const dismiss = () => hide();
      table.addEventListener("scroll", dismiss, { passive: true });
      content.querySelector(".sim-page").addEventListener("scroll", dismiss, { passive: true });
      shell.addEventListener("pointerdown", outside);
      shell.addEventListener("keydown", key);
      window.addEventListener("resize", positionPopover, { passive: true });
      window.visualViewport?.addEventListener("resize", positionPopover, { passive: true });
      window.visualViewport?.addEventListener("scroll", positionPopover, { passive: true });
      shell.disposeRelationships = () => {
        hide();
        shell.removeEventListener("pointerdown", outside);
        shell.removeEventListener("keydown", key);
        window.removeEventListener("resize", positionPopover);
        window.visualViewport?.removeEventListener("resize", positionPopover);
        window.visualViewport?.removeEventListener("scroll", positionPopover);
      };
    }
    function miniPage(ep) {
      const m = ep.mini;
      return (
        pageTitle(
          `EPISODE ${ep.number} / WERK ROOM`,
          m.title,
          m.description ||
            E.MINI_CHALLENGES.find((challenge) => challenge.title === m.title)?.description ||
            "Complete a short performance task in the Werk Room. Creativity, confidence, and comic timing decide the winner.",
        ) +
        (m.reading
          ? cards(
              m.reads.map(
                (read) =>
                  `<article class="sim-panel sim-read">${identity(read.id, `Reading ${name(read.target)}`)}<blockquote>${esc(read.line)}</blockquote></article>`,
              ),
            )
          : `<div class="sim-participant-row">${ep.participants.map((id) => `<div>${face(id)}<span>${name(id)}</span></div>`).join("")}</div>`) +
        `<div class="sim-spotlight-result"><span class="sim-eyebrow">MINI-CHALLENGE WINNER</span>${face(m.winner, "is-large")}<h3>${name(m.winner)}</h3><p>A small confidence boost for tonight's maxi performance.</p></div>`
      );
    }
    function maxiPage(ep) {
      const heading = pageTitle(
        `EPISODE ${ep.number} / ${ep.challenge.label}`,
        ep.title,
        ep.challenge.brief,
      );
      if (ep.challenge.id === "girlgroup") {
        const teams = [...new Set(ep.casting.map((row) => row.role))];
        const names = E.girlGroupTeams(ep.title);
        return (
          heading +
          `<div class="sim-girl-groups d-flex flex-wrap gap-3">${teams
            .map((team, index) => {
              const members = ep.casting.filter((row) => row.role === team);
              return `<article class="sim-panel sim-girl-team"><header><h3>${esc(names.includes(team) ? team : names[index] || team)}</h3><small>${members.length} members</small></header><ul class="list-unstyled mb-0">${members.map((row) => `<li>${identity(row.id, ep.guestIds?.includes(row.id) ? "Encore guest" : "")}</li>`).join("")}</ul></article>`;
            })
            .join("")}</div>`
        );
      }
      const labels = {
        rusical: "Starring As",
        snatch: "Impersonating",
        acting: "Playing",
        design: "Creating",
        advert: "Selling",
        makeover: "Drag Family",
        dance: "Dance Assignment",
        talent: "Performing",
        improv: "Hosting",
        roast: "Comedy Set",
        lalaparuza: "Competing In",
      };
      const listTitle =
        ep.challenge.id === "design"
          ? "The Looks"
          : ep.challenge.id === "advert"
            ? "The Products"
            : "The Cast";
      return (
        heading +
        `<section class="sim-panel sim-cast-list"><header class="d-flex flex-wrap align-items-center justify-content-between gap-2"><h3>${listTitle}</h3><span class="sim-chip">${ep.casting.length} Queens</span></header><ol class="list-unstyled mb-0">${ep.casting
          .map((row, index) => {
            const choices = E.CHALLENGE_ASSIGNMENTS[ep.challenge.id] || [];
            const role = row.role === "The assignment" ? choices[index % choices.length] : row.role;
            return `<li class="sim-cast-member"><span class="sim-cast-number" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>${identity(row.id, "")}<div class="sim-cast-role"><span>${labels[ep.challenge.id] || "Performing"}</span><strong>${esc(role || ep.challenge.label)}</strong></div></li>`;
          })
          .join("")}</ol></section>`
      );
    }
    function runwayPage(ep) {
      return (
        pageTitle(`EPISODE ${ep.number} / MAIN STAGE`, "Category is...", ep.runway) +
        cards(
          ep.participants.map((id) => {
            const score = ep.scores?.find((row) => row.id === id)?.runway;
            const rating =
              score >= 85
                ? "superb"
                : score >= 70
                  ? "great"
                  : score >= 50
                    ? "good"
                    : "bottom-worthy";
            return `<article class="sim-panel sim-runway">${face(id, "is-runway")}<p>${name(id)} ${score === undefined ? "presented a coronation runway." : `had a ${rating} runway.`}</p></article>`;
          }),
        )
      );
    }
    function untuckedPage(ep) {
      E.ensureDialogue(s, ep);
      return (
        pageTitle(
          `EPISODE ${ep.number} / BACKSTAGE`,
          "Untucked!",
          "The challenge is over. The conversation is just beginning.",
        ) +
        `<div class="sim-dialogue-list">${ep.dialogue.scenes.map((scene) => `<article class="sim-panel"><div class="sim-conversation-heading"><span class="sim-chip">${scene.tone}</span><small>Connection: ${E.relationship(s, scene.a, scene.b) > 0 ? "+" : ""}${E.relationship(s, scene.a, scene.b)}</small></div><div class="sim-dialogue">${identity(scene.a)}<blockquote>${esc(scene.lines[0])}</blockquote></div><div class="sim-dialogue is-reply">${identity(scene.b)}<blockquote>${esc(scene.lines[1])}</blockquote></div></article>`).join("")}</div>` +
        `<h3 class="sim-section-title">In the confessional</h3>` +
        cards(
          ep.dialogue.confessionals.map(
            (c) =>
              `<article class="sim-panel sim-confessional">${identity(c.id, c.target ? `Confessional / about ${name(c.target)}` : "Confessional")}<blockquote>${esc(c.line)}</blockquote></article>`,
          ),
        )
      );
    }
    function judgingCards(values) {
      return `<div class="sim-judging-grid">${values.join("")}</div>`;
    }
    function judgingLineup(ep) {
      const ranking =
        ep.ranking ||
        ep.scores
          .filter((row) => ep.placements[row.id] !== "GUEST")
          .sort((a, b) => b.total - a.total)
          .map((row) => row.id);
      const critiqued =
        ranking.length <= 6 || ep.challenge.id === "lalaparuza"
          ? ranking
          : [...ranking.slice(0, 3), ...ranking.slice(-3)];
      const order = E.ensureCritiqueOrder(s, ep);
      return {
        critiqued: order.filter((id) => critiqued.includes(id)),
        safe: order.filter((id) => ranking.includes(id) && !critiqued.includes(id)),
      };
    }
    function judgingPage(ep) {
      const { critiqued, safe } = judgingLineup(ep);
      const tournament = ep.challenge.id === "lalaparuza";
      const safeCall = safe.length
        ? `<section class="sim-panel sim-safe-call"><span class="sim-eyebrow">SAFE THIS WEEK</span><div class="sim-judging-roster">${safe.map((id) => identity(id, "")).join("")}</div><p>You are safe. You may UNTUCK in the Werk Room.</p></section>`
        : "";
      const announcement = tournament
        ? "Every queen will compete in the survival lip-sync tournament. These critiques do not decide who stays."
        : safe.length
          ? "The queens remaining onstage represent the tops and bottoms of the week. It is time for your critiques."
          : "Every competing queen will receive critiques this week. Please remain onstage.";
      return (
        pageTitle(
          `EPISODE ${ep.number} / JUDGING PART 1`,
          "The shade is constructive.",
          "The spotlight stays on, and the gloves come off. Who delivered the performance, and whose runway needs a little reworking?",
        ) +
        safeCall +
        `<section class="sim-panel sim-judging-announcement"><p>${announcement}</p></section>` +
        judgingCards(
          critiqued.map((id) => {
            const feedback = E.critique(ep, id);
            return `<article class="sim-panel sim-critique">${identity(id, "")}<div class="sim-critique-section"><h4>Performance</h4><p>${esc(feedback.performance)}</p></div><div class="sim-critique-section"><h4>Runway</h4><p>${esc(feedback.runway)}</p></div>${feedback.overall ? `<div class="sim-critique-section"><h4>Overall</h4><p>${esc(feedback.overall)}</p></div>` : ""}</article>`;
          }),
        )
      );
    }
    function deliberationPage(ep) {
      const tournament = ep.challenge.id === "lalaparuza";
      const forWin = ep.nonElimination || s.options.season !== "Regular";
      const descriptions = {
        WIN: "Condragulations! Your combined challenge and runway result rose above the rest. You are the winner of this week's challenge.",
        TOP2: "You stood out for all the right reasons. You are one of the top two queens and will Lip Sync for the Win.",
        HIGH: "Your overall showing earned a place among the strongest of the week. You are safe.",
        SAFE: "You have earned another week in the competition. Keep sharpening your point of view and turn a solid showing into a standout moment.",
        LOW: "Your overall result fell below most of the cast. You are safe from elimination, but the judges need a more complete showing next week.",
        BTM2:
          s.options.season === "Lipsync For Your Legacy"
            ? "Your combined challenge and runway result left you vulnerable. You are up for elimination, and the winner of the Lip Sync for the Win will decide your fate."
            : "Your combined result placed you in the bottom two. This is your chance to fight for your place in the Lip Sync for Your Life.",
        GUEST:
          "Thank you for bringing your energy back to the stage. This encore appearance is not scored toward your track record.",
      };
      const labels = {
        WIN: "WIN",
        TOP2: "TOP 2",
        HIGH: "HIGH",
        SAFE: "SAFE",
        LOW: "LOW",
        BTM2: "BOTTOM 2",
        GUEST: "ENCORE GUEST",
      };
      const order = [...ep.ranking, ...ep.participants.filter((id) => !ep.ranking.includes(id))];
      const placementCards = order.map((id) => {
        const row = ep.scores.find((row) => row.id === id);
        const placement = ep.placements[id];
        const status = tournament
          ? "PENDING"
          : placement === "ELIM"
            ? "BTM2"
            : forWin && placement === "WIN"
              ? "TOP2"
              : placement;
        const description = tournament
          ? "Your placement will be decided in the survival tournament. Prepare to Lip Sync for Your Life; no queen has been eliminated yet."
          : descriptions[status] || descriptions.SAFE;
        return `<article class="sim-panel sim-verdict-card"><div class="sim-verdict-summary"><span class="sim-status is-${status.toLowerCase()}">${labels[status] || "AWAITING LIP SYNC"}</span>${face(id, "is-verdict")}<h3>${name(id)}</h3><p>${esc(description)}</p></div><div class="sim-verdict-scores" ${ep.scoresRevealed ? "" : "hidden"}><h4>The Scores</h4><div class="sim-score-bars"><span>Performance <b>${row.performance}</b></span><i style="--score:${row.performance}%"></i><span>Runway <b>${row.runway}</b></span><i style="--score:${row.runway}%"></i></div><p class="sim-score-total">Combined Score <strong>${row.total.toFixed(1)}</strong></p></div></article>`;
      });
      return (
        pageTitle(
          `EPISODE ${ep.number} / JUDGING PART 2`,
          "Welcome back, queens!",
          tournament
            ? "The critiques are complete. The survival tournament will decide who stays."
            : "The deliberations are over. Here are your placements for the week.",
        ) +
        `<div class="sim-score-action"><button type="button" class="sim-primary sim-reveal-scores" data-reveal-scores aria-expanded="${Boolean(ep.scoresRevealed)}" aria-controls="sim-judging-scores">${ep.scoresRevealed ? "Hide Scores" : "Reveal Scores"} ${icon(ep.scoresRevealed ? "x" : "check", "icon-sm")}</button></div>` +
        `<section id="sim-judging-scores" class="sim-judging-grid" aria-label="Placements and judging scores">${placementCards.join("")}</section>` +
        (s.options.season === "All Winners" ? legendaryAwards(ep) : "")
      );
    }
    function spotifyPlayer(track) {
      const canonical =
        E.SONGS.find(
          (song) =>
            song.spotify === track.spotify || song.spotifyAlternates?.includes(track.spotify),
        ) || track;
      const tracks = [
        ...new Set(
          [
            canonical.spotify,
            ...(canonical.spotifyAlternates || []),
            track.spotify,
            ...(track.spotifyAlternates || []),
          ].filter(Boolean),
        ),
      ];
      const player = track.spotify
        ? `<div class="sim-spotify-frame" data-spotify-track="${esc(tracks[0])}" data-spotify-tracks="${esc(JSON.stringify(tracks))}" data-spotify-title="${esc(`Spotify: ${track.title} by ${track.artist}`)}" tabindex="0" role="group" aria-label="Spotify player; scroll horizontally if needed"><div data-spotify-mount></div></div>`
        : `<p class="sim-player-note">${esc(track.title)} &mdash; ${esc(track.artist)}</p>`;
      return `<section class="sim-lipsync-music w-100" aria-label="Lip-sync song">${player}<p class="sim-player-note">Used in ${esc(track.source)}</p></section>`;
    }
    function bindSpotifyPlayers() {
      const frames = [...content.querySelectorAll("[data-spotify-track]")];
      if (!frames.length) return;
      let disposed = false;
      const controllers = new Set();
      const timers = new Set();
      const generations = new WeakMap();
      const playerWidth = (frame) => Math.max(280, frame.clientWidth);
      const resize = (frame) => {
        const player = frame.querySelector("iframe");
        if (!player) return;
        player.width = String(playerWidth(frame));
        player.height = "152";
        player.style.width = `${playerWidth(frame)}px`;
        player.style.height = "152px";
        player.title = frame.dataset.spotifyTitle;
        player.setAttribute("scrolling", "no");
      };
      const fallback = (frame) => {
        if (disposed || !frame.isConnected) return;
        const player = document.createElement("iframe");
        player.width = String(playerWidth(frame));
        player.height = "152";
        player.title = frame.dataset.spotifyTitle;
        player.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
        player.allowFullscreen = true;
        player.setAttribute("scrolling", "no");
        frame.replaceChildren(player);
        resize(frame);
        player.src = `https://open.spotify.com/embed/track/${frame.dataset.spotifyTrack}?theme=0`;
      };
      const observer =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver((entries) => entries.forEach((entry) => resize(entry.target)));
      frames.forEach((frame) => observer?.observe(frame));
      const onResize = () => frames.forEach(resize);
      if (!observer) window.addEventListener("resize", onResize);
      spotifyAPI()
        .then((api) => {
          const mount = (frame, attempt = 0) => {
            if (disposed || !frame.isConnected) return;
            const tracks = JSON.parse(frame.dataset.spotifyTracks || "[]");
            const track = tracks[attempt] || frame.dataset.spotifyTrack;
            frame.dataset.spotifyTrack = track;
            const generation = (generations.get(frame) || 0) + 1;
            generations.set(frame, generation);
            const element = document.createElement("div");
            frame.replaceChildren(element);
            let controller;
            const current = () =>
              !disposed && frame.isConnected && generations.get(frame) === generation;
            const timer = setTimeout(() => {
              timers.delete(timer);
              if (!current()) return;
              if (controller && controllers.delete(controller)) controller.destroy();
              if (attempt + 1 < tracks.length) mount(frame, attempt + 1);
              else {
                generations.set(frame, generation + 1);
                fallback(frame);
              }
            }, 8000);
            timers.add(timer);
            try {
              api.createController(
                element,
                {
                  url: `https://open.spotify.com/track/${track}?theme=0`,
                  width: playerWidth(frame),
                  height: 152,
                },
                (created) => {
                  if (!current()) {
                    created.destroy();
                    return;
                  }
                  controller = created;
                  controllers.add(controller);
                  resize(frame);
                  controller.addListener("ready", () => {
                    if (!current()) return;
                    clearTimeout(timer);
                    timers.delete(timer);
                    resize(frame);
                  });
                },
              );
            } catch {
              clearTimeout(timer);
              timers.delete(timer);
              if (controller && controllers.delete(controller)) controller.destroy();
              if (attempt + 1 < tracks.length) mount(frame, attempt + 1);
              else {
                generations.set(frame, generation + 1);
                fallback(frame);
              }
            }
          };
          frames.forEach((frame) => mount(frame));
        })
        .catch(() => frames.forEach(fallback));
      shell.disposePlayers = () => {
        disposed = true;
        timers.forEach((timer) => clearTimeout(timer));
        timers.clear();
        observer?.disconnect();
        if (!observer) window.removeEventListener("resize", onResize);
        controllers.forEach((controller) => controller.destroy());
        controllers.clear();
      };
    }
    function lipSyncType(match, ep) {
      if (ep?.tournament && match.isTournamentFinal) return match.type;
      if (ep?.kind === "finale" || /crown|semi-final|showdown/i.test(match.type))
        return "Lip Sync For The Crown";
      if (/for the win/i.test(match.type)) return "Lip Sync For The Win";
      if (ep?.kind === "return") return "Lip Sync For Your Return";
      return "Lip Sync For Your Life";
    }
    function performanceMarkup(match) {
      return `<div class="sim-lipsync-performance ${match.participants.length === 3 ? "is-three-way" : ""}" style="--performers:${Math.min(match.participants.length, 3)}" aria-label="The queens are lip syncing">${match.participants.map((id, index) => `<div class="sim-performing-queen" data-performer="${esc(id)}" style="--travel-one:${(((index + 1) % 3) - index) * 100}%;--travel-two:${(((index + 2) % 3) - index) * 100}%;--travel:${(Math.min(3, match.participants.length - Math.floor(index / 3) * 3) - 1 - 2 * (index % 3)) * 100}%"><span class="sim-lipsync-crown" aria-hidden="true">${icon("crown")}</span>${face(id, "is-match")}<strong>${name(id)}</strong></div>`).join("")}</div><div class="sim-lipsync-copy" data-lipsync-copy aria-live="polite" aria-atomic="true"><div class="sim-lipsync-caption"><span class="sim-lipsync-equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span><small>Lip Sync in Progress</small><strong>The Stage Is Yours</strong></span></div></div>`;
    }
    function isCrownMatch(match, ep) {
      return ep.kind === "finale" && match === ep.lipSyncs.at(-1);
    }
    function revealMarkup(match, phase, ep) {
      if (phase === "winner-exit") return "";
      if (match.outcome === "double-shantay" || match.outcome === "double-sashay") {
        const stay = match.outcome === "double-shantay";
        return `<div class="sim-lipsync-reveal ${stay ? "is-winner" : "is-loser"}"><h3>${stay ? "Double Shantay!" : "Double Sashay!"}</h3><p>${match.participants.map(name).join(" &amp; ")}, ${stay ? "Shantay, You Both Stay!" : "Sashay Away."}</p><strong class="sim-lipsync-twist">${stay ? "No Queen Is Eliminated." : "Both Queens Leave The Competition."}</strong></div>`;
      }
      if (phase === "crown-intro")
        return '<div class="sim-crown-announcement"><h3>The Winner of Drag Race Philippines...</h3></div>';
      if (phase === "superstar")
        return '<div class="sim-crown-announcement"><h3>You Are the Philippines&#39; Next Drag Superstar...</h3></div>';
      const winning = phase === "winner",
        finale = ep.kind === "finale",
        crown = isCrownMatch(match, ep);
      const ids = winning ? match.winners : match.losers;
      if (ep.tournament?.mode === "return") {
        const final = match.isTournamentFinal;
        const title = winning
          ? `Condragulations, ${ids.map(name).join(" &amp; ")}!`
          : "Your Tournament Run Ends Here";
        const results = ids
          .map((id) => {
            const eliminated = ep.candidates.includes(id);
            const message = winning
              ? final
                ? eliminated
                  ? "You Have Won The Comeback!"
                  : "Your Place Is Secured. No Eliminated Queen Returns."
                : "You're Moving On To The Next Round!"
              : eliminated
                ? "Your Comeback Ends Here."
                : "You're Safe To Slay Another Day! You Remain In The Race.";
            return `<p class="sim-return-match-message"><strong>${name(id)}</strong><span>${message}</span></p>`;
          })
          .join("");
        return `<div class="sim-lipsync-reveal ${winning ? "is-winner" : "is-loser"}"><h3>${title}</h3>${results}</div>`;
      }
      const title = winning
        ? `Condragulations, ${ids.map(name).join(" &amp; ")}!`
        : `${ids.map(name).join(" &amp; ")},`;
      let message;
      if (ep.tournament && !match.isTournamentFinal) {
        message =
          ep.tournament.mode === "return"
            ? winning
              ? "You're Moving On To The Next Round!"
              : "Your Comeback Run Ends Here."
            : winning
              ? "Shantay, You Stay! You Are Safe From Elimination."
              : "Your Fight Continues. You Will Lip Sync Again In The Next Round.";
      } else if (crown) message = winning ? "" : "You Are This Season's 1st Runner-Up!";
      else if (finale)
        message = winning
          ? "You're Moving Forward to the Lip Sync For The Crown!"
          : "It's Not Your Time Yet. Sashay Away.";
      else {
        const forWin = /for the win/i.test(match.type),
          forLife = /for (?:your|the) life/i.test(match.type);
        const result = winning
          ? `You${ids.length > 1 ? " have" : "'ve"} won the ${lipSyncType(match, ep)}!`
          : `You${ids.length > 1 ? " have" : "'ve"} lost the ${lipSyncType(match, ep)}.`;
        const farewell = forLife
          ? winning
            ? "Shantay, You Stay!"
            : "Sashay Away."
          : forWin && !winning
            ? "You're Safe to Slay Another Day!"
            : "";
        message = `${result}${farewell ? ` ${farewell}` : ""}`;
      }
      const twist =
        match.outcome === "double-shantay"
          ? "Double Shantay! Both Queens Stay."
          : match.outcome === "double-sashay"
            ? "Double Sashay. Both Queens Leave."
            : "";
      return `<div class="sim-lipsync-reveal ${winning ? "is-winner" : "is-loser"} ${crown && winning ? "is-superstar" : ""}"><h3>${title}</h3>${message ? `<p>${message}</p>` : ""}${twist ? `<strong class="sim-lipsync-twist">${twist}</strong>` : ""}</div>`;
    }
    function matchCard(match, index, revealed) {
      return `<article class="sim-panel sim-match"><div class="sim-match-top"><span class="sim-chip">${esc(match.type.replace(/\bfor\b/g, "For").replace(/\bthe\b/g, "The"))}</span><span class="sim-eyebrow">${String(index + 1).padStart(2, "0")}</span></div><div class="sim-versus">${match.participants.map((id) => `<div>${face(id, "is-match")}<strong>${name(id)}</strong></div>`).join('<span class="sim-vs">VS</span>')}</div>${spotifyPlayer(match.song)}${revealed ? `<div class="sim-match-result"><strong>${match.outcome === "double-shantay" ? "Double Shantay!" : match.outcome === "double-sashay" ? "Double Sashay." : `Win: ${match.winners.map(name).join(" &amp; ")}`}</strong><span>${match.losers.length ? `Lost This Lip Sync: ${match.losers.map(name).join(", ")}` : "Both Queens Stay."}</span></div>` : ""}</article>`;
    }
    function lipSyncPlayback(ep) {
      if (!ep.lipSyncPlayback)
        ep.lipSyncPlayback = {
          index: Math.min(s.revealedMatches || 0, ep.lipSyncs.length),
          phase: "performing",
        };
      return ep.lipSyncPlayback;
    }
    function lipSyncPage(ep) {
      const playback = lipSyncPlayback(ep),
        match = ep.lipSyncs[playback.index];
      const finale = ep.kind === "finale",
        crown = match && isCrownMatch(match, ep);
      const round = ep.tournament
        ? match?.isTournamentFinal
          ? match.type
          : `LaLaPaRuZa / Round ${match?.tournamentRound}`
        : finale && !crown
          ? `Round ${playback.index + 1} Finale`
          : match
            ? lipSyncType(match, ep)
            : "Lip Sync";
      const heading = pageTitle(
        `EPISODE ${ep.number} / ${ep.tournament ? `ROUND ${match?.tournamentRound}` : finale ? round.toUpperCase() : "LIP SYNC"}`,
        crown && playback.phase === "pairing" ? "The Final Two" : "Good luck, at dapat pakak!",
        crown
          ? "One last lip sync. The crown is on the line."
          : finale
            ? "Win this round for a place in the final lip sync."
            : "Know every word. Hit every beat. Leave nothing on the stage.",
      );
      if (!match) return heading;
      return (
        heading +
        `<div class="sim-matches"><article class="sim-panel sim-match is-live-match ${crown ? "is-crown-match" : ""}"><div class="sim-match-top"><span class="sim-chip">${esc(round)}</span><span class="sim-eyebrow">${String(playback.index + 1).padStart(2, "0")} / ${String(ep.lipSyncs.length).padStart(2, "0")}</span></div><div class="sim-lipsync-stage" data-lipsync-stage data-phase="performing">${performanceMarkup(match)}</div></article>${spotifyPlayer(match.song)}</div>`
      );
    }
    function bindLipSync(ep) {
      const playback = lipSyncPlayback(ep);
      const timings = {
        pairing: 2800,
        performing: 8000,
        "crown-intro": 2800,
        superstar: 2800,
        winner: 5000,
        "winner-exit": 900,
        loser: 4400,
      };
      let timer = null,
        disposed = false;
      const cleanup = () => {
        disposed = true;
        clearTimeout(timer);
      };
      shell.disposeLipSync = cleanup;
      const schedule = (delay) => {
        timer = setTimeout(advance, delay);
      };
      const finish = () => {
        if (ep.tournament) {
          tournamentState(ep).phase = "recap";
          persist();
          render();
          return;
        }
        s.revealedMatches = ep.lipSyncs.length;
        const path = steps(ep);
        const nextStep = path[path.indexOf("lipsync") + 1];
        if (!["lipstick", "returnReveal"].includes(nextStep)) E.completeEpisode(s);
        s.uiStep = nextStep;
        persist();
        render();
      };
      function showPhase(initial = false) {
        const stage = content.querySelector("[data-lipsync-stage]");
        const match = ep.lipSyncs[playback.index];
        if (!stage || !match) return;
        const description = content.querySelector(".sim-page-title p");
        if (description)
          description.hidden =
            isCrownMatch(match, ep) && !["pairing", "performing"].includes(playback.phase);
        if (playback.phase === "performing" || playback.phase === "pairing") {
          stage.dataset.phase = playback.phase;
          const caption = stage.querySelector(".sim-lipsync-caption");
          if (caption) caption.hidden = playback.phase === "pairing";
          return;
        }
        const arena = stage.querySelector(".sim-lipsync-performance");
        if (!arena) return;
        const actors = [...arena.querySelectorAll("[data-performer]")];
        const bounds = arena.getBoundingClientRect();
        if (!stage.dataset.positioned) {
          actors.forEach((actor) => {
            actor.style.animation = "none";
          });
          actors.forEach((actor) => {
            const id = actor.dataset.performer;
            const result = match.winners.includes(id) ? "winner" : "loser";
            const group = result === "winner" ? match.winners : match.losers;
            const rect = actor.getBoundingClientRect();
            const columns = Math.min(3, group.length),
              position = group.indexOf(id);
            const rowSize = Math.min(
              columns,
              group.length - Math.floor(position / columns) * columns,
            );
            const spacing = Math.min(150, bounds.width / Math.max(columns, 1));
            const center =
              bounds.left + bounds.width / 2 + ((position % columns) - (rowSize - 1) / 2) * spacing;
            const centerY =
              bounds.top +
              bounds.height / 2 +
              (Math.floor(position / columns) - (Math.ceil(group.length / columns) - 1) / 2) * 160;
            actor.style.setProperty("--center-x", `${center - rect.left - rect.width / 2}px`);
            actor.style.setProperty("--center-y", `${centerY - rect.top - rect.height / 2}px`);
            actor.style.setProperty(
              "--exit-x",
              `${rect.left + rect.width / 2 < bounds.left + bounds.width / 2 ? -1 : 1}00cqw`,
            );
            actor.dataset.result = result;
          });
          stage.dataset.positioned = "true";
        }
        if (initial && playback.phase === "loser") stage.dataset.phase = "winner-exit";
        else if (initial && playback.phase === "winner-exit") stage.dataset.phase = "winner";
        void stage.offsetWidth;
        stage.dataset.phase = playback.phase;
        actors.forEach((actor) => {
          actor.setAttribute(
            "aria-hidden",
            String(actor.dataset.result !== (playback.phase === "loser" ? "loser" : "winner")),
          );
          actor
            .querySelector(".sim-lipsync-crown")
            ?.setAttribute(
              "aria-hidden",
              String(playback.phase !== "winner" || actor.dataset.result !== "winner"),
            );
        });
        const copy = stage.querySelector("[data-lipsync-copy]");
        if (copy) copy.innerHTML = revealMarkup(match, playback.phase, ep);
      }
      function advance() {
        if (disposed || !["lipsync", "tournament"].includes(s.uiStep) || historyIndex !== null)
          return;
        const match = ep.lipSyncs[playback.index];
        if (!match) {
          finish();
          return;
        }
        if (playback.phase === "pairing") playback.phase = "performing";
        else if (playback.phase === "performing")
          playback.phase = isCrownMatch(match, ep)
            ? "crown-intro"
            : match.winners.length
              ? "winner"
              : "loser";
        else if (playback.phase === "crown-intro") playback.phase = "superstar";
        else if (playback.phase === "superstar") playback.phase = "winner";
        else if (playback.phase === "winner") playback.phase = "winner-exit";
        else if (playback.phase === "winner-exit" && match.losers.length) playback.phase = "loser";
        else {
          playback.index++;
          playback.phase =
            ep.kind === "finale" && playback.index === ep.lipSyncs.length - 1
              ? "pairing"
              : "performing";
          s.revealedMatches = playback.index;
          if (ep.tournament) {
            const ui = tournamentState(ep);
            if (!ep.tournament.rounds[ui.round].matchIndexes.includes(playback.index))
              ui.phase = "recap";
            persist();
            render();
            return;
          }
          persist();
          if (playback.index >= ep.lipSyncs.length) finish();
          else render();
          return;
        }
        showPhase();
        persist();
        schedule(timings[playback.phase]);
      }
      showPhase(true);
      if (playback.index >= ep.lipSyncs.length) schedule(0);
      else schedule(timings[playback.phase] || 8000);
    }
    function tournamentState(ep) {
      ep.tournamentUI ||= {
        phase: ep.tournament.mode === "return" ? "entrants" : "songs",
        round: 0,
        selection: 0,
        chosenSongs: [],
      };
      return ep.tournamentUI;
    }
    function tournamentSongPool(ep) {
      const selected = new Set(tournamentState(ep).chosenSongs);
      return `<div class="sim-tournament-songs">${ep.tournament.pool.map((song, index) => `<article class="sim-tournament-song ${selected.has(index) ? "is-used" : ""}"><header><span class="sim-eyebrow">${String(index + 1).padStart(2, "0")}</span><span class="sim-chip">${selected.has(index) ? "Used" : "Available"}</span></header><h3>${esc(song.title)}</h3><p>${esc(song.artist)}</p><small>Used In ${esc(song.source)}</small></article>`).join("")}</div>`;
    }
    function tournamentPairing(match, showSong = false) {
      return `<article class="sim-panel sim-tournament-pairing"><div class="sim-tournament-performers" aria-label="${match.participants.map(name).join(" Versus ")}">${match.participants.map((id) => `<div>${face(id, "is-match")}<strong>${name(id)}</strong></div>`).join("")}</div>${showSong ? `<div class="sim-tournament-chosen-song"><span class="sim-eyebrow">Chosen By ${name(match.selection.songChooser)}</span><h3>${esc(match.song.title)}</h3><p>${esc(match.song.artist)}</p></div>` : ""}</article>`;
    }
    function tournamentRoster(ids) {
      return `<div class="sim-tournament-queen-list">${ids.map((id) => `<div>${identity(id, "")}</div>`).join("")}</div>`;
    }
    function tournamentAction(action, text) {
      return `<div class="sim-tournament-actions"><button type="button" class="sim-primary" data-tournament-action="${action}">${text}${icon("play", "icon-sm")}</button></div>`;
    }
    function returnRoundExits(ep, round) {
      const defenders = round.losers.filter((id) => !ep.candidates.includes(id));
      const eliminated = round.losers.filter((id) => ep.candidates.includes(id));
      return (
        (defenders.length
          ? `<section class="sim-panel"><span class="sim-eyebrow">Out Of The Tournament, Still In The Race</span><h3>Safe To Slay Another Day</h3>${tournamentRoster(defenders)}</section>`
          : "") +
        (eliminated.length
          ? `<section class="sim-panel"><span class="sim-eyebrow">Eliminated Contenders</span><h3>The Comeback Ends Here</h3>${tournamentRoster(eliminated)}</section>`
          : "")
      );
    }
    function returnEntrantsPage(ep) {
      const defenders = ep.defenders || [];
      const waiting = ep.activeBefore.filter((id) => !ep.returnEntrants.includes(id));
      return (
        pageTitle(
          `EPISODE ${ep.number} / MEET THE TOURNAMENT CAST`,
          E.RETURN_LALAPARUZA_TITLE,
          "The eliminated queens are back. One tournament can change who stays in the race.",
        ) +
        `<div class="sim-return-introduction"><section class="sim-panel sim-return-rules"><h3>A Comeback Has A Price</h3><p>${waiting.length ? "If an eliminated queen wins, she chooses a non-competing active queen to replace." : "An eliminated winner earns a place back in the race."} If a defender wins, nobody returns. A defender who loses a match stays in the race.</p></section><section class="sim-return-entrants-group"><header class="sim-panel"><span class="sim-eyebrow">Fighting For A Second Chance</span><h3>The Eliminated Queens</h3><p>Win the tournament to earn a place in the race. Lose a match, and the comeback ends.</p></header>${returnCandidateCards(ep)}</section>${defenders.length ? `<section class="sim-return-entrants-group"><header class="sim-panel"><span class="sim-eyebrow">Selected From The Active Cast</span><h3>The Defending Queens</h3><p>These queens complete the tournament field. Winning protects the active cast; losing only ends their tournament run.</p></header><div class="sim-return-candidates">${defenders.map((id) => `<article class="sim-panel sim-return-candidate"><span class="sim-return-stamp">Selected Defender</span>${face(id, "is-return-candidate")}<h3>${name(id)}</h3><span class="sim-chip">Still In The Race</span></article>`).join("")}</div></section>` : ""}${waiting.length ? `<section class="sim-panel sim-return-waiting"><span class="sim-eyebrow">Not Competing In This Tournament</span><h3>Waiting In The Werk Room</h3><p>A returning winner must choose one of these queens to replace.</p>${tournamentRoster(waiting)}</section>` : ""}</div>` +
        tournamentAction("show-songs", "See The Song Pool")
      );
    }
    function tournamentRecap(ep, round) {
      const returning = ep.tournament.mode === "return";
      const winnerTitle = returning
        ? round.final
          ? ep.returnWinner
            ? "The Comeback Is Yours"
            : "The Door Stays Closed"
          : "Through To The Next Round"
        : "Shantay, You Stay";
      const loserTitle = returning
        ? "Out Of The Comeback"
        : round.final
          ? "Sashay Away"
          : "Lip Syncing Again";
      return (
        pageTitle(
          `EPISODE ${ep.number} / ROUND ${round.number} RECAP`,
          round.final ? "The Last Beat Has Dropped" : "The Round Is Over",
          round.final
            ? "The final lip sync has been decided."
            : returning
              ? "The winners move closer to a second chance."
              : "The winners are safe. The remaining queens must fight again.",
        ) +
        `<div class="sim-tournament-recap"><section class="sim-panel is-winning"><span class="sim-eyebrow">${returning ? (round.final ? "Tournament Winner" : "Winners Advance") : "Safe This Round"}</span><h3>${winnerTitle}</h3>${tournamentRoster(round.winners)}${round.byes.length ? `<p class="sim-tournament-bye">${round.byes.map(name).join(", ")} Advanced With A Bye.</p>` : ""}</section>${returning ? returnRoundExits(ep, round) : `<section class="sim-panel"><span class="sim-eyebrow">${round.final ? "The Result" : `Next: Round ${round.number + 1}`}</span><h3>${loserTitle}</h3>${tournamentRoster(round.losers)}</section>`}</div>` +
        tournamentAction(
          round.final ? "finish" : "next-round",
          round.final
            ? returning
              ? "Reveal The Comeback"
              : "Continue To Results"
            : `Continue To Round ${round.number + 1}`,
        )
      );
    }
    function tournamentPage(ep) {
      const ui = tournamentState(ep);
      const tournament = ep.tournament;
      const round = tournament.rounds[ui.round];
      const match = ep.lipSyncs[round.matchIndexes[ui.selection]];
      const returning = tournament.mode === "return";
      const roundLabel = round.final ? "The Ultimate Lip Sync" : `Round ${round.number}`;
      if (ui.phase === "performing") return lipSyncPage(ep);
      if (ui.phase === "recap") return tournamentRecap(ep, round);
      if (ui.phase === "entrants") return returnEntrantsPage(ep);
      if (ui.phase === "songs") {
        return (
          pageTitle(
            `EPISODE ${ep.number} / LALAPARUZA`,
            returning ? E.RETURN_LALAPARUZA_TITLE : "LaLaPaRuZa: Todo Na Twooh!",
            returning
              ? "Winners advance. An eliminated winner claims a spot; a defending winner keeps the race unchanged."
              : "Win your lip sync to stay safe. Lose, and you will have to fight again.",
          ) +
          `<section class="sim-panel sim-tournament-brief"><div><span class="sim-eyebrow">The Song Pool</span><h3>${tournament.pool.length} Songs. No Repeats.</h3><p>The wheel picks a queen. She chooses her opponent, and her opponent chooses the song. Once a song is chosen, it leaves the pool.</p></div><span class="sim-chip">${tournament.rounds[0].entrants.length} Queens</span></section>` +
          tournamentSongPool(ep) +
          tournamentAction("start", "Begin Round 1")
        );
      }
      const heading = pageTitle(
        `EPISODE ${ep.number} / ${roundLabel.toUpperCase()}`,
        ui.phase === "round-ready"
          ? "The Matchups Are Set"
          : ui.phase === "song"
            ? "Her Opponent. Her Song Choice."
            : ui.phase === "choice"
              ? "Consider The Stage Claimed"
              : "Let The Wheel Decide",
        round.final
          ? `The final ${round.entrants.length} queens. One last song.${returning ? " One comeback." : " One queen goes home."}`
          : `${returning ? "Winners Advance" : "Losers Lip Sync Again"} / ${round.entrants.length} Queens / ${round.matchIndexes.length} Matchups`,
      );
      if (ui.phase === "round-ready") {
        return (
          heading +
          `<div class="sim-tournament-matchups">${round.matchIndexes.map((index) => tournamentPairing(ep.lipSyncs[index], true)).join("")}</div>` +
          tournamentAction("play", `Start ${roundLabel}`)
        );
      }
      if (ui.phase === "draw" || ui.phase === "spinning") {
        return (
          heading +
          `<section class="sim-panel sim-tournament-draw ${ui.phase === "spinning" ? "is-spinning" : ""}"><span class="sim-eyebrow">Draw ${ui.selection + 1} Of ${round.matchIndexes.length}</span><div class="sim-tournament-wheel" aria-hidden="true"><span class="sim-tournament-pointer"></span><div data-wheel-portrait>${icon("crown")}</div></div><h3 data-wheel-name>${ui.phase === "spinning" ? "Who Gets The Pick?" : "The Next Name Is..."}</h3><p>${match.selection.availableQueens.length === 2 ? "The queen drawn chooses the only remaining opponent. Her opponent chooses the song." : match.participants.length === 3 ? "All Three Queens Will Take The Stage. The Chosen Opponent Picks The Song." : "Every remaining queen has a chance to get the pick."}</p>${ui.phase === "draw" ? tournamentAction("spin", "Spin The Wheel") : '<span class="sim-tournament-spinning" role="status">The Wheel Is Turning...</span>'}</section><section class="sim-panel sim-tournament-waiting"><h3>Still In The Draw</h3>${tournamentRoster(match.selection.availableQueens)}</section>`
        );
      }
      if (ui.phase === "opponent") {
        return (
          heading +
          `<section class="sim-panel sim-tournament-picker"><span class="sim-eyebrow">The Wheel Has Spoken</span>${face(match.selection.drawn, "is-large")}<h3>${name(match.selection.drawn)}</h3><p>${match.participants.length === 3 ? "All Three Queens Will Lip Sync. Her Chosen Opponent Will Pick The Song." : "The Choice Is Hers. Who Will She Take On?"}</p></section>` +
          tournamentAction("opponent", "Reveal Her Opponent")
        );
      }
      if (ui.phase === "song") {
        return (
          heading +
          tournamentPairing(match) +
          `<section class="sim-panel sim-tournament-song-picker"><span class="sim-eyebrow">The Song Choice Belongs To</span>${identity(match.selection.songChooser, "")}<p>${tournament.pool.length - ui.chosenSongs.length === 1 ? "One Song Remains. This Is The Ultimate Lip Sync." : "Pick a track from the remaining songs. Once chosen, it cannot be used again."}</p></section>` +
          tournamentSongPool(ep) +
          tournamentAction("song", "Reveal The Song Choice")
        );
      }
      return (
        heading +
        tournamentPairing(match, true) +
        `<p class="sim-note sim-tournament-song-notice">${esc(match.song.title)} Is Locked In And Removed From The Song Pool.</p>` +
        tournamentAction(
          "next-draw",
          ui.selection + 1 < round.matchIndexes.length
            ? "Draw The Next Queen"
            : "See The Round Matchups",
        )
      );
    }
    function bindTournament(ep) {
      const ui = tournamentState(ep);
      const round = ep.tournament.rounds[ui.round];
      const match = ep.lipSyncs[round.matchIndexes[ui.selection]];
      content.querySelectorAll("[data-tournament-action]").forEach((button) => {
        button.addEventListener("click", () => {
          if (s.uiStep !== "tournament" || historyIndex !== null) return;
          const action = button.dataset.tournamentAction;
          if (action === "show-songs") ui.phase = "songs";
          else if (action === "start") ui.phase = "draw";
          else if (action === "spin") ui.phase = "spinning";
          else if (action === "opponent") ui.phase = "song";
          else if (action === "song") {
            if (!ui.chosenSongs.includes(match.poolIndex)) ui.chosenSongs.push(match.poolIndex);
            ui.phase = "choice";
          } else if (action === "next-draw") {
            if (ui.selection + 1 < round.matchIndexes.length) {
              ui.selection++;
              ui.phase = "draw";
            } else ui.phase = "round-ready";
          } else if (action === "play") {
            ui.phase = "performing";
            ep.lipSyncPlayback = { index: round.matchIndexes[0], phase: "performing" };
          } else if (action === "next-round") {
            ui.round++;
            ui.selection = 0;
            ui.phase = "draw";
          } else if (action === "finish") {
            if (ep.kind === "return") s.uiStep = "returnReveal";
            else {
              E.completeEpisode(s);
              s.uiStep = "outcome";
            }
          }
          persist();
          render();
        });
      });
      if (ui.phase !== "spinning") return;
      let cursor = 0;
      const queens = match.selection.availableQueens;
      const interval = setInterval(() => {
        const id = queens[cursor++ % queens.length];
        const portrait = content.querySelector("[data-wheel-portrait]");
        const label = content.querySelector("[data-wheel-name]");
        if (portrait) portrait.innerHTML = face(id, "is-large");
        if (label) label.textContent = q(id).name;
      }, 95);
      const timer = setTimeout(() => {
        clearInterval(interval);
        ui.phase = "opponent";
        persist();
        render();
      }, 1900);
      shell.disposeTournament = () => {
        clearInterval(interval);
        clearTimeout(timer);
      };
    }
    function returnCandidateCards(ep) {
      const recent =
        ep.latestEliminated ||
        [...s.episodes].reverse().find((row) => row.kind === "competition" && row.eliminated.length)
          ?.eliminated ||
        [];
      const candidates = [...ep.candidates].sort(
        (a, b) => Number(recent.includes(b)) - Number(recent.includes(a)),
      );
      return `<div class="sim-return-candidates">${candidates
        .map((id) => {
          const eliminated = [...s.episodes].reverse().find((row) => row.eliminated.includes(id));
          const interactive = Boolean(ep.needsChoice),
            selected = s.returnChoice === id;
          const tag = interactive ? "label" : "article";
          return `<${tag} class="sim-panel sim-return-candidate ${interactive ? "is-selectable" : ""} ${recent.includes(id) ? "is-recent" : ""}">${interactive ? `<input type="radio" name="returning-queen" value="${esc(id)}" ${selected ? "checked" : ""}><span class="sim-return-selected" aria-hidden="true">${icon("check")}</span>` : ""}<span class="sim-return-stamp">${recent.includes(id) ? "Latest Eliminated" : eliminated ? `Eliminated / EP ${eliminated.number}` : "Returning Contender"}</span>${face(id, "is-return-candidate")}<h3>${name(id)}</h3><dl class="sim-finalist-stats"><div><dt>Wins</dt><dd>${E.wins(s, id)}</dd></div><div><dt>PPE</dt><dd>${E.ppe(s, id).toFixed(2)}</dd></div></dl>${interactive ? '<span class="sim-return-pick">Choose This Queen</span>' : ""}</${tag}>`;
        })
        .join("")}</div>`;
    }
    function returnPage(ep) {
      const choice = ep.method === "Choose who returns",
        voting = ep.method === "Remaining Queens Vote";
      const titles = choice
        ? [
            "Your Call. Their Comeback.",
            "Choose One Queen to Rejoin the Race.",
            "The Comeback Pass",
          ]
        : voting
          ? [
              "The Werk Room Decides.",
              "The Remaining Queens Have Cast Their Ballots.",
              "The Werk Room Ballot",
            ]
          : [
              "Earn Your Way Back.",
              ep.soloReturn
                ? "One Queen. One Last Chance."
                : "Win the Stage. Win Another Entrance.",
              E.RETURN_LALAPARUZA_TITLE,
            ];
      const stages = choice
        ? ["Meet the Queens", "Make Your Choice", "Reveal the Returnee"]
        : voting
          ? ["The Contenders", "The Ballots", "The Comeback"]
          : ["The Contenders", "The Lip Syncs", "The Comeback"];
      const opening =
        ep.openingMatches ||
        ep.lipSyncs
          .filter((match) => /round 1/i.test(match.type))
          .map((match) => match.participants);
      const defenders =
        ep.defenders ||
        [...new Set(ep.lipSyncs.flatMap((match) => match.participants))].filter(
          (id) => !ep.candidates.includes(id),
        );
      return (
        pageTitle(`EPISODE ${ep.number} / THE RETURNING QUEENS`, titles[0], titles[1]) +
        `<section class="sim-panel sim-return-concept"><div class="d-flex flex-wrap justify-content-between align-items-center gap-3"><span class="sim-chip">${titles[2]}</span><span class="sim-eyebrow">${ep.candidates.length} ${ep.candidates.length === 1 ? "Contender" : "Contenders"}</span></div><ol class="sim-return-stages list-unstyled mb-0">${stages.map((stage, index) => `<li><span>${String(index + 1).padStart(2, "0")}</span><strong>${stage}</strong></li>`).join("")}</ol></section>` +
        returnCandidateCards(ep) +
        (voting
          ? `<section class="sim-panel sim-return-voters"><header><h3>The Voting Queens</h3><span class="sim-chip">${ep.votes.length} Ballots Cast</span></header><div class="sim-judging-roster">${ep.votes.map((vote) => identity(vote.voter, "")).join("")}</div></section>`
          : "") +
        (!choice && !voting && defenders.length
          ? `<section class="sim-panel sim-return-voters"><header><h3>Defending Their Place</h3></header><p>If a Defending Queen Wins, the Door Stays Closed.</p><div class="sim-judging-roster">${defenders.map((id) => identity(id, "")).join("")}</div></section>`
          : "") +
        (!choice && !voting && opening.length
          ? `<h3 class="sim-section-title">The Opening Matchups</h3><div class="sim-finale-pairings">${opening.map((ids, index) => `<article class="sim-panel sim-finale-pairing"><span class="sim-chip">Match ${index + 1}</span><div class="sim-versus">${ids.map((id) => `<div>${face(id, "is-match")}<strong>${name(id)}</strong></div>`).join('<span class="sim-vs">VS</span>')}</div></article>`).join("")}</div>${ep.openingByes?.length ? `<section class="sim-panel"><h3>Opening-Round Bye</h3><div class="sim-judging-roster">${ep.openingByes.map((id) => identity(id, "")).join("")}</div></section>` : ""}`
          : "")
      );
    }
    function returnRevealPage(ep) {
      const revealed = ep.returnRevealPhase === "revealed";
      if (!revealed)
        return `<section class="sim-panel sim-award-announcement" aria-live="polite" aria-atomic="true"><span class="sim-eyebrow">The Comeback</span><h2>${ep.method === "Remaining Queens Vote" ? "The Queens Have Spoken..." : ep.method === "Choose who returns" ? "The Comeback Pass Goes To..." : "The Final Spot Goes To..."}</h2></section>`;
      const id = ep.returnWinner || ep.defendingWinner;
      return `<section class="sim-panel sim-return-reveal" aria-live="polite" aria-atomic="true"><span class="sim-return-emblem" aria-hidden="true">${icon(ep.returnWinner ? "resume" : "crown")}</span><span class="sim-eyebrow">${ep.returnWinner ? "Back In The Race" : "The Door Stays Closed"}</span>${id ? face(id, "is-return-reveal") : ""}<h2>${ep.returnWinner ? `Welcome Back, ${name(id)}!` : id ? `${name(id)} Defends Her Place.` : "No Queen Returns."}</h2>${ep.returnWinner ? badge("RET") : ""}</section>`;
    }
    function bindReturnReveal(ep) {
      let disposed = false;
      const revealed = ep.returnRevealPhase === "revealed";
      const timer = setTimeout(
        () => {
          if (disposed || s.uiStep !== "returnReveal" || historyIndex !== null) return;
          if (revealed) {
            if (ep.returnSwap) s.uiStep = "returnSwap";
            else {
              E.completeEpisode(s);
              s.uiStep = "outcome";
            }
          } else ep.returnRevealPhase = "revealed";
          persist();
          render();
        },
        revealed ? 4200 : 2800,
      );
      shell.disposeAward = () => {
        disposed = true;
        clearTimeout(timer);
      };
    }
    function returnSwapCards(ep) {
      const swap = ep.returnSwap;
      return `<div class="sim-return-swap-cards"><article class="sim-panel is-returning"><span class="sim-eyebrow">Back In The Race</span>${face(swap.chooser, "is-large")}<h3>${name(swap.chooser)}</h3>${badge("WIN/RTRN")}</article><article class="sim-panel is-replaced"><span class="sim-eyebrow">Her Spot Goes To The Returning Queen</span>${face(swap.choice, "is-large")}<h3>${name(swap.choice)}</h3>${badge("ELIM")}<p>It's Not Your Time Yet. Sashay Away.</p></article></div>`;
    }
    function returnSwapPage(ep) {
      const swap = ep.returnSwap;
      if (swap.phase === "decision")
        return `<section class="sim-panel sim-award-announcement" aria-live="polite" aria-atomic="true"><span class="sim-eyebrow">${name(swap.chooser)} Has Made Her Choice</span><h2>The Queen Leaving The Race Is...</h2></section>`;
      if (swap.phase === "revealed")
        return (
          pageTitle(`EPISODE ${ep.number} / THE SPOT SWAP`, "One Queen In. One Queen Out.") +
          returnSwapCards(ep)
        );
      return (
        pageTitle(
          `EPISODE ${ep.number} / THE RETURNING QUEEN'S CHOICE`,
          "A Comeback Has A Price",
          `${q(swap.chooser).name} must choose an active queen who did not compete in the tournament. The chosen queen leaves; the returning winner takes her spot.`,
        ) +
        `<section class="sim-panel sim-return-swap-picker"><span class="sim-eyebrow">The Decision Belongs To</span>${identity(swap.chooser, "Tournament Winner")}</section><section class="sim-panel sim-return-waiting"><span class="sim-eyebrow">Did Not Compete In The Tournament</span><h3>The Queens She Can Replace</h3>${tournamentRoster(swap.candidates)}</section><div class="sim-tournament-actions"><button type="button" class="sim-primary" data-return-swap-reveal>Reveal Her Choice ${icon("play", "icon-sm")}</button></div>`
      );
    }
    function bindReturnSwap(ep) {
      const swap = ep.returnSwap;
      const button = content.querySelector("[data-return-swap-reveal]");
      if (button) {
        button.addEventListener("click", () => {
          if (s.uiStep !== "returnSwap" || swap.phase !== "intro") return;
          swap.phase = "decision";
          persist();
          render();
        });
        return;
      }
      let disposed = false;
      const timer = setTimeout(
        () => {
          if (disposed || s.uiStep !== "returnSwap" || historyIndex !== null) return;
          if (swap.phase === "revealed") {
            E.completeEpisode(s);
            s.uiStep = "outcome";
          } else swap.phase = "revealed";
          persist();
          render();
        },
        swap.phase === "revealed" ? 4500 : 2600,
      );
      shell.disposeAward = () => {
        disposed = true;
        clearTimeout(timer);
      };
    }
    function returnVoteBreakdown(ep) {
      const counts = new Map();
      ep.votes.forEach((vote) => counts.set(vote.choice, (counts.get(vote.choice) || 0) + 1));
      const highest = Math.max(...counts.values(), 1);
      return `<details class="sim-panel sim-mc-votes"><summary>The Return Vote</summary><div class="sim-mc-tally">${[
        ...counts,
      ]
        .sort((a, b) => b[1] - a[1])
        .map(
          ([id, count]) =>
            `<div class="sim-mc-tally-row ${id === ep.returnWinner ? "is-elected" : ""}">${identity(id, "")}<strong>${count} ${count === 1 ? "Vote" : "Votes"}</strong><span class="sim-mc-meter" style="--votes:${(count / highest) * 100}%" aria-hidden="true"></span></div>`,
        )
        .join(
          "",
        )}</div><h4>The Ballots</h4><ul class="sim-mc-ballots list-unstyled mb-0">${ep.votes.map((vote) => `<li><div class="sim-ballot-voter">${identity(vote.voter, "")}</div><div class="sim-ballot-choice"><span class="sim-ballot-arrow">Voted For</span>${identity(vote.choice, "")}</div></li>`).join("")}</ul></details>`;
    }
    function qualificationEntries(ep) {
      return ep.order.map((id, index) => ({
        id,
        rank: index + 1,
        stars: s.stars[id],
        ppe: E.ppe(s, id).toFixed(2),
        wins: E.wins(s, id),
      }));
    }
    function qualificationStats(entry) {
      return `<dl class="sim-qualification-stats"><div><dt>${entry.stars === 1 ? "Star" : "Stars"}</dt><dd>${entry.stars}</dd></div><div><dt>PPE</dt><dd>${entry.ppe}</dd></div><div><dt>${entry.wins === 1 ? "Win" : "Wins"}</dt><dd>${entry.wins}</dd></div></dl>`;
    }
    function qualificationPage(ep) {
      const entries = qualificationEntries(ep);
      const highest = Math.max(1, ...entries.map((entry) => entry.stars));
      const standing = (entry) =>
        `<li class="sim-qualification-standing ${entry.rank <= s.finaleSize ? "is-above-cutoff" : ""}" style="--star-progress:${(entry.stars / highest) * 100}%"><span class="sim-qualification-rank">${ordinalRank(entry.rank)}</span>${identity(entry.id, "")}${qualificationStats(entry)}<span class="sim-qualification-meter" aria-hidden="true"></span></li>`;
      return (
        pageTitle(
          `EPISODE ${ep.number} / THE STAR STANDINGS`,
          "The Stars Decide",
          `The stars are counted. Only ${s.finaleSize} queens can take the final stage.`,
        ) +
        `<section class="sim-panel sim-qualification-rules"><div><span class="sim-eyebrow">The Road To The Crown</span><h3>${s.finaleSize} Spots. One Crown.</h3><p>Ties go to PPE, then challenge wins. Exact ties go to a draw.</p></div></section><section class="sim-qualification-board" aria-label="Final Star Standings"><h3 class="sim-section-title">Final Star Standings</h3><ol class="sim-qualification-standings list-unstyled">${entries.slice(0, s.finaleSize).map(standing).join("")}</ol><div class="sim-qualification-cutoff"><span>Top ${s.finaleSize} Advance To The Finale</span></div><ol class="sim-qualification-standings list-unstyled" start="${s.finaleSize + 1}">${entries.slice(s.finaleSize).map(standing).join("")}</ol></section>`
      );
    }
    function qualificationResultsPage(ep) {
      const entries = qualificationEntries(ep);
      return (
        pageTitle(
          `EPISODE ${ep.number} / QUALIFICATION RESULTS`,
          "The Finale Is Calling",
          `Meet your Top ${s.finaleSize}. The stars brought them here; the crown is still up for grabs.`,
        ) +
        `<section class="sim-qualification-finalists" aria-label="Qualified Finalists"><header><span class="sim-eyebrow">Your Top ${s.finaleSize}</span><h3>The Crown Is Within Reach</h3></header><div class="sim-qualification-finalist-grid">${entries
          .slice(0, s.finaleSize)
          .map(
            (entry) =>
              `<article class="sim-panel sim-qualification-finalist"><span class="sim-qualification-ticket">${icon("crown", "icon-sm")}Grand Finale</span>${face(entry.id, "is-qualifier")}<h3>${name(entry.id)}</h3>${badge("FINALIST")}${qualificationStats(entry)}</article>`,
          )
          .join(
            "",
          )}</div></section><section class="sim-panel sim-qualification-farewell"><header><span class="sim-eyebrow">A Reign To Remember</span><h3>Thank You, Queens</h3><p>Your race ends here. Your reign continues.</p></header><ol class="sim-qualification-exits list-unstyled" start="${s.finaleSize + 1}">${entries
          .slice(s.finaleSize)
          .map(
            (entry) =>
              `<li><span class="sim-qualification-rank">${ordinalRank(entry.rank)}</span>${identity(entry.id, "")}<span class="sim-qualification-exit-stars">${entry.stars} ${entry.stars === 1 ? "Star" : "Stars"}</span>${badge("CUT")}</li>`,
          )
          .join("")}</ol></section>`
      );
    }
    function congenialityAward(ep, votes = true) {
      const counts = new Map();
      ep.mcVotes.forEach((vote) => counts.set(vote.choice, (counts.get(vote.choice) || 0) + 1));
      const ranking = [...counts].sort(
        (a, b) =>
          b[1] - a[1] ||
          Number(b[0] === ep.missCongeniality) - Number(a[0] === ep.missCongeniality),
      );
      const highest = Math.max(...counts.values(), 1);
      return (
        `<section class="sim-panel sim-mc-award"><span class="sim-award-emblem" aria-hidden="true">${icon("heart")}</span><span class="sim-eyebrow">Miss Congeniality</span>${face(ep.missCongeniality, "is-award")}<h3>${name(ep.missCongeniality)}</h3></section>` +
        (votes
          ? `<details class="sim-panel sim-mc-votes"><summary>Miss Congeniality Votes</summary><div class="sim-mc-tally">${ranking.map(([id, count]) => `<div class="sim-mc-tally-row ${id === ep.missCongeniality ? "is-elected" : ""}">${identity(id, "")}<strong>${count} ${count === 1 ? "Vote" : "Votes"}</strong><span class="sim-mc-meter" style="--votes:${(count / highest) * 100}%" aria-hidden="true"></span></div>`).join("")}</div><h4>The Ballots</h4><ul class="sim-mc-ballots list-unstyled mb-0">${ep.mcVotes.map((vote) => `<li><div class="sim-ballot-voter">${identity(vote.voter, "")}</div><div class="sim-ballot-choice"><span class="sim-ballot-arrow">Voted For</span>${identity(vote.choice, "")}</div></li>`).join("")}</ul></details>`
          : "")
      );
    }
    function congenialityPage(ep) {
      const phase = ep.congenialityPhase || "intro";
      if (phase === "revealed")
        return (
          pageTitle("THE GRAND FINALE / THE CAST AWARD", "Condragulations!") + congenialityAward(ep)
        );
      return `<section class="sim-panel sim-award-announcement" aria-live="polite" aria-atomic="true"><span class="sim-award-emblem" aria-hidden="true">${icon("heart")}</span><h2>${phase === "intro" ? "This Season's Miss Congeniality Is..." : "Condragulations..."}</h2></section>`;
    }
    function bindCongeniality(ep) {
      let disposed = false;
      const phase = ep.congenialityPhase || "intro";
      const timer = setTimeout(
        () => {
          if (disposed || s.uiStep !== "congeniality" || historyIndex !== null) return;
          ep.congenialityPhase = phase === "intro" ? "congratulations" : "revealed";
          persist();
          render();
        },
        phase === "intro" ? 2400 : 5000,
      );
      shell.disposeAward = () => {
        disposed = true;
        clearTimeout(timer);
      };
    }
    function reunionPage(ep) {
      const returning = s.queens
        .map((queen) => queen.id)
        .filter((id) => !ep.participants.includes(id));
      return (
        pageTitle("THE GRAND FINALE / THE QUEENS RETURN", "Welcome Back, Queens!") +
        (returning.length
          ? `<div class="sim-finale-cast">${returning.map((id) => `<article class="sim-panel sim-returning-queen">${face(id, "is-finale-queen")}<h3>${name(id)}</h3></article>`).join("")}</div>`
          : '<section class="sim-panel sim-finale-empty"><p>The full cast has made it to the finale.</p></section>')
      );
    }
    function finalistsPage(ep) {
      return (
        pageTitle("THE GRAND FINALE / YOUR FINALISTS", `Meet Your Top ${ep.participants.length}`) +
        `<div class="sim-finale-cast">${ep.participants.map((id) => `<article class="sim-panel sim-returning-queen is-finalist"><span class="sim-eyebrow">Finalist</span>${face(id, "is-finale-queen")}<h3>${name(id)}</h3><dl class="sim-finalist-stats"><div><dt>Wins</dt><dd>${E.wins(s, id)}</dd></div><div><dt>PPE</dt><dd>${E.ppe(s, id).toFixed(2)}</dd></div></dl></article>`).join("")}</div>`
      );
    }
    function pairingsPage(ep) {
      const rounds = ep.lipSyncs.slice(0, -1);
      return (
        pageTitle(
          "THE GRAND FINALE / THE MATCHUPS",
          "Meet Your Match",
          ep.participants.length === 4
            ? "Two pairings. Two places in the Lip Sync For The Crown."
            : "Three queens. Two places in the Lip Sync For The Crown.",
        ) +
        `<div class="sim-finale-pairings">${rounds.map((match, index) => `<article class="sim-panel sim-finale-pairing"><span class="sim-chip">Round ${index + 1} Finale</span><div class="sim-versus">${match.participants.map((id) => `<div>${face(id, "is-match")}<strong>${name(id)}</strong></div>`).join('<span class="sim-vs">VS</span>')}</div></article>`).join("")}</div>`
      );
    }
    function lipstickPage(ep) {
      const phase = ep.lipstickPhase || "intro";
      E.ensureLipstickChoices(s, ep);
      const chooser = ep.lipstick.chooser;
      const heading = pageTitle(
        `EPISODE ${ep.number} / LIP SYNC FOR YOUR LEGACY`,
        "The Lipstick Reveal",
      );
      if (phase === "other-choice") {
        const same = ep.lipstick.choice === ep.lipstick.loserChoice;
        return (
          heading +
          `<section class="sim-panel sim-lipstick-announcement sim-other-lipstick" aria-live="polite" aria-atomic="true"><span class="sim-eyebrow">The Other Lipstick</span><span class="sim-chip">${same ? "Same Choice" : "Different Choice"}</span><div class="sim-lipstick-choice-pair"><figure>${face(ep.lipstick.loserChooser, "is-lipstick-chooser")}<figcaption><small>Lip-Sync Runner-Up</small><strong>${name(ep.lipstick.loserChooser)}</strong></figcaption></figure><figure>${face(ep.lipstick.loserChoice, same ? "is-lipstick-choice" : "is-lipstick-alternate")}<figcaption><small>Chosen Lipstick</small><strong>${name(ep.lipstick.loserChoice)}</strong></figcaption></figure></div><h3>${name(ep.lipstick.loserChooser)} Chose ${name(ep.lipstick.loserChoice)}.</h3><p>Only The Winning Lipstick Sends A Queen Home.</p></section>`
        );
      }
      if (phase === "revealed")
        return (
          heading +
          `<section class="sim-panel sim-lipstick-announcement is-revealed" aria-live="polite" aria-atomic="true"><span class="sim-eyebrow">The Lipstick Says...</span>${face(ep.lipstick.choice, "is-lipstick-choice")}<h3>${name(ep.lipstick.choice)}</h3><p>${name(chooser)} Has Chosen Your Lipstick.</p><span class="sim-lipstick-verdict">Sashay Away.</span></section>`
        );
      return (
        heading +
        `<section class="sim-panel sim-lipstick-announcement" aria-live="polite" aria-atomic="true">${phase === "intro" ? `${face(chooser, "is-lipstick-chooser")}<span class="sim-eyebrow">${name(chooser)} Holds The Lipstick</span><h3>The Decision Has Been Made...</h3>` : `<div class="sim-lipstick-prop" aria-hidden="true"></div><span class="sim-eyebrow">One Lipstick. One Decision.</span><h3>The Queen I Have Chosen To Eliminate Is...</h3>`}</section>`
      );
    }
    function bindLipstick(ep) {
      let disposed = false;
      const phase = ep.lipstickPhase || "intro";
      const delay =
        phase === "intro"
          ? 2400
          : phase === "decision"
            ? 3000
            : phase === "other-choice"
              ? 5000
              : 3800;
      const timer = setTimeout(() => {
        if (disposed || s.uiStep !== "lipstick" || historyIndex !== null) return;
        if (phase === "revealed" && ep.lipstick.loserChooser && ep.lipstick.loserChoice)
          ep.lipstickPhase = "other-choice";
        else if (phase === "revealed" || phase === "other-choice") {
          E.completeEpisode(s);
          s.uiStep = "outcome";
        } else ep.lipstickPhase = phase === "intro" ? "decision" : "revealed";
        persist();
        render();
      }, delay);
      shell.disposeAward = () => {
        disposed = true;
        clearTimeout(timer);
      };
    }
    function deniedStars(ep) {
      return ep.deniedStars || (ep.deniedStar ? [ep.deniedStar] : []);
    }
    function blockTiming(ep) {
      const episodes = [...s.episodes];
      if (s.current && !episodes.some((episode) => episode.number === s.current.number))
        episodes.push(s.current);
      const applied = episodes.find(
        (episode) => episode.number > ep.number && E.blockedQueens(s, episode).includes(ep.blocked),
      );
      if (applied) return `Takes Effect In Episode ${applied.number}`;
      return ep.split ? "Takes Effect After The Premiere Merge" : "Next Scored Appearance";
    }
    function starsThrough(ep, id, includeBonus = true) {
      const episodes = s.episodes.filter((previous) => previous.number <= ep.number);
      if (!episodes.some((previous) => previous.number === ep.number)) episodes.push(ep);
      const total = episodes.reduce((sum, previous) => sum + E.starAward(previous, id), 0);
      return total - (includeBonus ? 0 : Math.max(0, E.starAward(ep, id) - 1));
    }
    function legendaryAwards(ep, results = false) {
      const topTwo = ep.ranking.slice(0, 2);
      return `<section class="sim-legendary-awards" aria-label="Legendary Extravaganza Stars"><header class="sim-legendary-heading"><span class="sim-eyebrow">${results ? "The Stars Have Landed" : "A Star Turn"}</span><h3>Legendary Extravaganza Stars</h3></header><div class="sim-legendary-grid">${topTwo
        .map((id) => {
          const denied = deniedStars(ep).includes(id);
          const earned = E.starAward(ep, id);
          const amount = results ? earned : Math.min(1, earned);
          return `<article class="sim-panel sim-star-award${denied ? " is-denied" : ""}"><span class="sim-star-emblem">${legendaryStar()}${denied ? `<i>${icon("x")}</i>` : ""}</span>${face(id, "is-star-recipient")}<span class="sim-eyebrow">${results ? (ep.placements[id] === "WIN" ? "Lip Sync Winner" : "Top Two") : "Top Two"}</span><h4>${name(id)}</h4><strong class="sim-star-grant">${amount ? `+${amount} ${amount === 1 ? "Star" : "Stars"}` : "0 Stars"}</strong>${results && amount === 2 ? '<span class="sim-star-bonus">1 Challenge Star + 1 Lip Sync Star</span>' : ""}<p>${denied ? "You made the top two, but your block prevents you from receiving a star." : amount === 2 ? "Condragulations! One star for your challenge performance, plus one for winning the lip sync." : "Condragulations! You have earned a Legendary Extravaganza Star."}</p><span class="sim-star-total">${legendaryStar()} ${starsThrough(ep, id, results)} Total ${starsThrough(ep, id, results) === 1 ? "Star" : "Stars"}</span>${denied ? '<span class="sim-block-tag">Star Blocked This Episode</span>' : ""}</article>`;
        })
        .join("")}</div></section>`;
    }
    function legendaryBlock(ep) {
      if (!ep.blocked) return "";
      const winner = ep.lipSyncs.find((match) => /for the win/i.test(match.type))?.winners[0];
      return `<section class="sim-panel sim-block-announcement"><div class="sim-block-heading"><span class="sim-eyebrow">The Next Move</span><h3>The Block Is In</h3></div><div class="sim-block-pair"><div>${face(winner, "is-block-player")}<strong>${name(winner)}</strong><small>Lip Sync Winner</small></div><span class="sim-block-divider" role="img" aria-label="Blocked"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-ban" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M4.929 4.929 19.07 19.071"/></svg></span><div>${face(ep.blocked, "is-block-player")}<strong>${name(ep.blocked)}</strong><small>${blockTiming(ep)}</small></div></div><p>${ep.split ? `${name(ep.blocked)} will be blocked at her first scored appearance after the merge.` : `${name(ep.blocked)} can still win her next scored challenge, but cannot receive a Legendary Extravaganza Star.`}</p></section>`;
    }
    function legendarySummary() {
      if (s.options.season !== "All Winners") return "";
      const episodes = s.episodes.filter((ep) => ep.kind === "competition");
      const leaders = [...s.queens].sort(
        (a, b) => s.stars[b.id] - s.stars[a.id] || E.ppe(s, b.id) - E.ppe(s, a.id),
      );
      return `<section class="sim-legendary-summary"><header class="sim-legendary-heading"><span class="sim-eyebrow">The Season In Stars</span><h3>Legendary Extravaganza Stars</h3></header><div class="sim-star-leaderboard">${leaders
        .map((queen) => {
          const denied = episodes.filter((ep) => deniedStars(ep).includes(queen.id)).length;
          const blocks = episodes.filter(
            (ep) =>
              ep.blocked &&
              ep.lipSyncs.some(
                (match) => /for the win/i.test(match.type) && match.winners.includes(queen.id),
              ),
          ).length;
          return `<article class="sim-panel sim-star-standing">${identity(queen.id, "")}<div class="sim-star-bank">${legendaryStar()}<strong>${s.stars[queen.id]}</strong><span>${s.stars[queen.id] === 1 ? "Star Earned" : "Stars Earned"}</span></div><div class="sim-star-history-stats"><span><strong>${denied}</strong> ${denied === 1 ? "Star Denied" : "Stars Denied"}</span><span><strong>${blocks}</strong> ${blocks === 1 ? "Block Given" : "Blocks Given"}</span></div></article>`;
        })
        .join(
          "",
        )}</div><div class="sim-table-scroll table-responsive" tabindex="0" aria-label="Star awards and blocks by episode"><table class="sim-star-history"><caption class="visually-hidden">Legendary Extravaganza Star awards, denied stars, and blocks by episode</caption><thead><tr><th scope="col">Episode</th><th scope="col">Star Recipients</th><th scope="col">Stars Denied</th><th scope="col">Block Target</th></tr></thead><tbody>${episodes
        .map(
          (ep) =>
            `<tr><th scope="row">EP ${ep.number}</th><td>${ep.starAwards.map((id) => `<div class="sim-star-history-queen">${identity(id, "")}<span class="sim-star-credit">+${E.starAward(ep, id)} ${E.starAward(ep, id) === 1 ? "Star" : "Stars"}</span></div>`).join("")}</td><td>${
              deniedStars(ep).length
                ? deniedStars(ep)
                    .map(
                      (id) =>
                        `<div class="sim-star-history-queen">${identity(id, "")}<span class="sim-star-debit">0 Stars &middot; Blocked</span></div>`,
                    )
                    .join("")
                : '<span class="sim-dash">None</span>'
            }</td><td>${ep.blocked ? `<div class="sim-star-history-queen">${identity(ep.blocked, "")}<small>${blockTiming(ep)}</small></div>` : '<span class="sim-dash">None</span>'}</td></tr>`,
        )
        .join("")}</tbody></table></div></section>`;
    }
    function trackCell(ep, id) {
      const placement = E.trackPlacement(ep, id);
      const status = placement.status;
      const blocked = status && status !== "GUEST" && E.blockedQueens(s, ep).includes(id);
      const earned = E.starAward(ep, id);
      const starRound =
        s.options.season === "All Winners" &&
        ep.kind === "competition" &&
        status &&
        status !== "GUEST";
      return `<td title="${esc(ep.title)}${placement.note ? ` / ${esc(placement.note)}` : ""}${blocked ? " / Blocked This Episode" : ""}${earned ? ` / Earned ${earned} ${earned === 1 ? "Star" : "Stars"}` : ""}">${status ? badge(status, blocked, placement.label) : '<span class="sim-dash">&mdash;</span>'}${starRound && earned ? `<small class="sim-star">+${earned} ${earned === 1 ? "Star" : "Stars"}</small>` : ""}</td>`;
    }
    function outcomePage(ep) {
      if (ep.returnSwap)
        return (
          pageTitle(
            `EPISODE ${ep.number} / THE COMEBACK RESULTS`,
            "The Race Has A New Face",
            "One queen returns. One queen leaves. Their challenge PPE stays unchanged.",
          ) + returnSwapCards(ep)
        );
      if (ep.kind === "return")
        return (
          pageTitle(
            `EPISODE ${ep.number} / THE COMEBACK`,
            ep.returned.length ? "One More Entrance." : "The Door Stays Closed.",
          ) +
          returnRevealPage({ ...ep, returnRevealPhase: "revealed" }) +
          (ep.votes?.length ? returnVoteBreakdown(ep) : "")
        );
      if (ep.tournament?.mode === "survival")
        return (
          pageTitle(`EPISODE ${ep.number} / LALAPARUZA RESULTS`, "Sashay Away") +
          `<div class="sim-outcome-grid">${ep.eliminated.map((id) => `<article class="sim-panel sim-tournament-eliminated">${face(id, "is-large")}<span class="sim-eyebrow">Eliminated</span><h3>${name(id)}</h3>${badge("ELIM")}</article>`).join("")}</div>`
        );
      if (ep.kind === "qualifier") return qualificationResultsPage(ep);
      if (s.options.season === "All Winners")
        return (
          pageTitle(`EPISODE ${ep.number} / RESULTS`, "Written In The Stars") +
          legendaryAwards(ep, true) +
          legendaryBlock(ep)
        );
      const winner = ep.participants.find((id) => ep.placements[id] === "WIN");
      const savedQueens =
        ep.lipSyncs.find((match) => match.outcome === "double-shantay")?.participants || [];
      const twistTitle =
        ep.twist === "Double shantay"
          ? "Double Shantay!"
          : ep.twist === "Double sashay"
            ? "Double Sashay!"
            : ep.twist;
      return (
        pageTitle(
          `EPISODE ${ep.number} / RESULTS`,
          twistTitle || (ep.eliminated.length ? "Shantay, you stay." : "Nobody is going home."),
          savedQueens.length
            ? "Both queens stay in the competition. Nobody is eliminated this week."
            : ep.twist === "Double sashay"
              ? "Both bottom queens have been eliminated from the competition."
              : ep.lipstick
                ? `${q(ep.lipstick.chooser).name} has chosen ${q(ep.lipstick.choice).name}'s lipstick.`
                : ep.note || "Another week in the competition.",
        ) +
        `<div class="sim-outcome-grid">${winner ? `<article class="sim-panel is-winning">${face(winner, "is-large")}<span class="sim-eyebrow">CHALLENGE WINNER</span><h3>${name(winner)}</h3>${badge("WIN")}</article>` : ""}${savedQueens.map((id) => `<article class="sim-panel">${face(id, "is-large")}<span class="sim-eyebrow">Shantay, You Stay</span><h3>${name(id)}</h3>${badge("BTM2")}</article>`).join("")}${ep.eliminated.map((id) => `<article class="sim-panel">${face(id, "is-large")}<span class="sim-eyebrow">SASHAY AWAY</span><h3>${name(id)}</h3>${badge("ELIM")}</article>`).join("")}</div>`
      );
    }
    function winnerAward(winner, runnerUp) {
      return `<section class="sim-winner-award"><div class="sim-crown-rays" aria-hidden="true"></div><span class="sim-grand-crown" aria-hidden="true">${icon("crown")}</span><span class="sim-eyebrow">The Philippines' Next Drag Superstar</span>${face(winner, "is-champion")}<h2>${name(winner)}</h2><span class="sim-winner-ribbon">Winner of Drag Race Philippines</span><p>Condragulations!</p></section><section class="sim-panel sim-runner-award">${face(runnerUp, "is-award")}<div><span class="sim-eyebrow">1st Runner-Up</span><h3>${name(runnerUp)}</h3></div></section>`;
    }
    function crownPage(ep) {
      return winnerAward(ep.winner, ep.runnerUp) + congenialityAward(ep);
    }
    function legendItems() {
      const allWinners = s.options.season === "All Winners";
      const legacy = s.options.season === "Lipsync For Your Legacy";
      const descriptions = {
        WIN: allWinners
          ? "Won the Lip Sync For The Win. An unblocked winner earns one challenge star and one additional lip-sync star."
          : legacy
            ? "Won the Lip Sync For The Win and earned the power to choose a lipstick."
            : "Won the episode. In a non-elimination premiere, the top two lip sync to decide the winner.",
        TOP2: allWinners
          ? "Made the top two and lost the Lip Sync For The Win. Earns one Legendary Extravaganza Star unless blocked."
          : "Made the top two and lost the Lip Sync For The Win.",
        HIGH: "Delivered one of the strongest performances and is safe from elimination.",
        SAFE: "Stays in the competition without a top or bottom placement.",
        LOW: "Received negative critiques but was safe from the bottom two.",
        BTM2: legacy
          ? "Was up for elimination, but the winning lipstick sent the other queen home."
          : "Lip synced for survival and stayed. A double shantay gives both queens this placement.",
        ELIM: "Was eliminated from the competition in this episode.",
        RUN: "Was still in the race but did not receive a placement in this episode.",
        RET: "Returned to the competition through a selection or vote.",
        "WIN/RTRN": "Won the returning LaLaPaRuZa and rejoined the competition.",
        CUT: "Did not qualify for the All Winners finale after the star ranking and tie-breakers.",
        BLCK: "Cannot earn stars in the affected episode. The placement still counts toward PPE.",
        FINALIST: "Qualified for the Grand Finale.",
        RUNNERUP: "Finished the season as the first runner-up.",
        WINNER: "Won the season and the title of the Philippines' Next Drag Superstar.",
        GUEST: "Performed as a guest without earning additional PPE points or stars.",
      };
      const items = [...Object.keys(E.PPE), "RUN", "RET", "WIN/RTRN"].map((status) => ({
        status,
        description: descriptions[status],
      }));
      if (allWinners)
        items.push(
          { status: "CUT", description: descriptions.CUT },
          { status: "BLCK", description: descriptions.BLCK },
          {
            status: "WIN",
            blocked: true,
            description:
              "Won the Lip Sync For The Win, but received no stars because the block was active.",
          },
          {
            status: "TOP2",
            blocked: true,
            description: "Made the top two, but received no star because the block was active.",
          },
        );
      const known = new Set(items.map((item) => `${item.status}:${item.label || ""}`));
      for (const ep of s.episodes)
        for (const queen of s.queens) {
          const placement = E.trackPlacement(ep, queen.id);
          const key = `${placement.status}:${placement.label || ""}`;
          if (
            !placement.status ||
            placement.status === "LOST-RND" ||
            known.has(key) ||
            (placement.status === "CUT" && !allWinners)
          )
            continue;
          let description = descriptions[placement.status];
          if (placement.status === "WIN-RND")
            description =
              "Won this round of the survival LaLaPaRuZa and became safe. A bye also advances a queen without a match.";
          if (placement.status === "WIN-LAST-BTM2")
            description =
              "Won the final survival lip sync and stayed in the competition with a Bottom 2 placement.";
          if (!description) continue;
          known.add(key);
          items.push({ status: placement.status, label: placement.label, description });
        }
      return items;
    }
    function trackLegend() {
      return `<div class="sim-track-legend" role="group" aria-label="Track Record Legend">${legendItems()
        .map(
          (item, index) =>
            `<button type="button" class="sim-legend-trigger" data-legend="${index}" aria-label="${esc(item.label || (item.status === "TOP2" ? "TOP 2" : item.status))}${item.blocked ? "/BLCK" : ""}: Show Description">${badge(item.status, item.blocked, item.label).replace(/ title="[^"]*"/g, "")}</button>`,
        )
        .join("")}</div>`;
    }
    function bindLegends() {
      const buttons = [...content.querySelectorAll("[data-legend]")];
      if (!buttons.length) return;
      const items = legendItems();
      const page = content.querySelector(".sim-page");
      const events = new AbortController();
      const on = (target, type, listener, options = {}) =>
        target?.addEventListener(type, listener, { ...options, signal: events.signal });
      let panel = null,
        anchor = null,
        pinned = false,
        observer = null,
        hideTimer = null,
        animationFrame = 0,
        focusFrame = 0;
      const cancelHide = () => {
        clearTimeout(hideTimer);
        hideTimer = null;
      };
      const hide = () => {
        cancelHide();
        cancelAnimationFrame(animationFrame);
        cancelAnimationFrame(focusFrame);
        animationFrame = 0;
        focusFrame = 0;
        observer?.disconnect();
        observer = null;
        anchor?.removeAttribute("aria-describedby");
        panel?.remove();
        panel = null;
        anchor = null;
        pinned = false;
      };
      const position = () => {
        if (!panel || !anchor?.isConnected) {
          hide();
          return;
        }
        const viewport = window.visualViewport;
        const screenLeft = viewport?.offsetLeft || 0,
          screenTop = viewport?.offsetTop || 0;
        const screenRight = screenLeft + (viewport?.width || window.innerWidth),
          screenBottom = screenTop + (viewport?.height || window.innerHeight);
        const bounds = shell.getBoundingClientRect(),
          pageBounds = page.getBoundingClientRect(),
          button = anchor.getBoundingClientRect();
        const leftEdge = Math.max(screenLeft, bounds.left, pageBounds.left) + 8,
          rightEdge = Math.min(screenRight, bounds.right, pageBounds.right) - 8;
        const topEdge = Math.max(screenTop, bounds.top, pageBounds.top) + 8,
          bottomEdge = Math.min(screenBottom, bounds.bottom, pageBounds.bottom) - 8;
        if (
          rightEdge <= leftEdge ||
          bottomEdge <= topEdge ||
          button.bottom < topEdge ||
          button.top > bottomEdge ||
          button.right < leftEdge ||
          button.left > rightEdge
        ) {
          hide();
          return;
        }
        panel.style.maxWidth = `${rightEdge - leftEdge}px`;
        panel.style.maxHeight = `${bottomEdge - topEdge}px`;
        const rect = panel.getBoundingClientRect();
        const above = button.top - rect.height - 10;
        const top =
          above >= topEdge
            ? above
            : button.bottom + 10 + rect.height <= bottomEdge
              ? button.bottom + 10
              : Math.max(topEdge, Math.min(above, bottomEdge - rect.height));
        panel.style.left = `${Math.max(leftEdge, Math.min(button.left + (button.width - rect.width) / 2, rightEdge - rect.width))}px`;
        panel.style.top = `${top}px`;
        panel.style.visibility = "visible";
      };
      const reposition = () => {
        if (!panel || animationFrame) return;
        animationFrame = requestAnimationFrame(() => {
          animationFrame = 0;
          position();
        });
      };
      const scheduleHide = () => {
        cancelHide();
        hideTimer = setTimeout(() => {
          if (
            !pinned &&
            document.activeElement !== anchor &&
            !panel?.matches(":hover") &&
            !anchor?.matches(":hover")
          )
            hide();
        }, 140);
      };
      const show = (button) => {
        cancelHide();
        const item = items[Number(button.dataset.legend)];
        if (!item) return;
        if (anchor !== button) {
          anchor?.removeAttribute("aria-describedby");
          pinned = false;
        }
        anchor = button;
        if (!panel) {
          panel = document.createElement("div");
          panel.id = "sim-legend-description";
          panel.className = "sim-legend-tooltip";
          panel.setAttribute("role", "tooltip");
          panel.style.visibility = "hidden";
          content.querySelector(".sim-app").append(panel);
          on(panel, "pointerenter", cancelHide);
          on(panel, "pointerleave", scheduleHide);
          if (typeof ResizeObserver !== "undefined") {
            observer = new ResizeObserver(reposition);
            observer.observe(panel);
            observer.observe(shell);
          }
        }
        panel.innerHTML = `${badge(item.status, item.blocked, item.label).replace(/ title="[^"]*"/g, "")}<p>${esc(item.description)}</p>`;
        anchor.setAttribute("aria-describedby", panel.id);
        position();
      };
      buttons.forEach((button) => {
        on(button, "pointerenter", (event) => {
          if (event.pointerType !== "touch") show(button);
        });
        on(button, "pointerleave", scheduleHide);
        on(button, "focus", () => {
          cancelAnimationFrame(focusFrame);
          focusFrame = requestAnimationFrame(() => {
            focusFrame = 0;
            if (document.activeElement === button) show(button);
          });
        });
        on(button, "blur", (event) => {
          if (anchor === button && !panel?.contains(event.relatedTarget)) hide();
        });
        on(button, "click", () => {
          if (anchor === button && pinned) {
            hide();
            return;
          }
          show(button);
          pinned = true;
        });
      });
      on(document, "pointerdown", (event) => {
        if (panel && !panel.contains(event.target) && !event.target.closest?.("[data-legend]"))
          hide();
      });
      on(
        document,
        "keydown",
        (event) => {
          if (panel && event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            hide();
          }
        },
        { capture: true },
      );
      on(page, "scroll", reposition, { passive: true });
      on(window, "resize", reposition, { passive: true });
      on(window.visualViewport, "resize", reposition, { passive: true });
      on(window.visualViewport, "scroll", reposition, { passive: true });
      shell.disposeLegends = () => {
        hide();
        events.abort();
      };
    }
    function trackRecord() {
      const ranks = seasonRanks(s);
      const order = trackRecordOrder(s, ranks);
      return `<div class="sim-table-scroll" tabindex="0" aria-label="Season's Track Record; scroll horizontally"><table class="sim-track${s.options.season === "All Winners" ? " is-all-winners" : ""}"><caption>Season's track record and points per episode</caption><thead><tr><th scope="col" class="sim-rank-column">Rank</th><th scope="col" class="sim-queen-column text-center">Queen</th>${s.episodes.map((ep, i) => `<th scope="col" class="sim-episode-column"><button type="button" data-history="${i}" title="${esc(ep.title)}"><span>EP ${ep.number}</span><small>${esc(ep.title)}</small></button></th>`).join("")}<th scope="col">PPE</th>${s.options.season === "All Winners" ? '<th scope="col">Stars</th>' : ""}</tr></thead><tbody>${order.map((id) => `<tr><td class="sim-rank-column"><span class="sim-rank ${ranks[id] ? "" : "is-pending"}">${rankLabel(ranks[id], ranks)}</span></td><th scope="row" class="sim-queen-column">${identity(id)}</th>${s.episodes.map((ep) => trackCell(ep, id)).join("")}<td class="sim-ppe">${E.ppe(s, id).toFixed(2)}</td>${s.options.season === "All Winners" ? `<td class="sim-ppe">${s.stars[id]}</td>` : ""}</tr>`).join("")}</tbody></table></div>${trackLegend()}`;
    }
    function lipSyncLoss(ep, id) {
      if (ep.kind !== "return" || ep.method !== "LaLaPaRuZa") return identity(id, "");
      return `<div class="sim-return-history-loss">${identity(id, "")}<small>${ep.candidates.includes(id) ? "Comeback Ended" : "Lost The Match, Stayed In The Race"}</small></div>`;
    }
    function returnSwapHistoryTable() {
      const episodes = s.episodes.filter((episode) => episode.returnSwap);
      if (!episodes.length) return "";
      return `<section class="sim-return-swap-history"><h3 class="sim-section-title">The Comeback Swap</h3><div class="sim-table-scroll table-responsive" tabindex="0" aria-label="Returning queens and the active queens they replaced"><table class="sim-lipstick-table"><caption class="visually-hidden">Comeback winners and the queens whose places they took</caption><thead><tr><th scope="col">Episode</th><th scope="col">Returning Queen</th><th scope="col">Eliminated Queen</th></tr></thead><tbody>${episodes.map((episode) => `<tr><th scope="row">EP ${episode.number}</th><td>${identity(episode.returnSwap.chooser, "WIN/RTRN")}</td><td>${identity(episode.returnSwap.choice, "Replaced In The Comeback")}</td></tr>`).join("")}</tbody></table></div></section>`;
    }
    function lipSyncHistoryTable() {
      const rows = s.episodes.flatMap((ep) => ep.lipSyncs.map((match) => ({ ep, match })));
      return `<div class="sim-table-scroll sim-lipsync-history table-responsive" tabindex="0" aria-label="Every Lip Sync"><table class="sim-lipsync-table"><caption class="visually-hidden">Every lip sync, song, performer, winner, and losing queen</caption><thead><tr><th scope="col">Episode</th><th scope="col">Song</th><th scope="col">Lip Sync</th><th scope="col">Queens</th><th scope="col">Winner</th><th scope="col">Lost</th></tr></thead><tbody>${rows.map(({ ep, match }) => `<tr><th scope="row"><span class="sim-episode-number">EP ${ep.number}</span></th><td><strong>${esc(match.song.title)}</strong><span class="sim-history-artist">${esc(match.song.artist)}</span><small>Used in ${esc(match.song.source)}</small></td><td><span class="sim-history-type">${esc(match.type.replace(/\bfor\b/g, "For").replace(/\bthe\b/g, "The"))}</span>${match.outcome === "double-shantay" ? "<small>Double Shantay</small>" : match.outcome === "double-sashay" ? "<small>Double Sashay</small>" : ""}</td><td><div class="sim-history-queens">${match.participants.map((id) => identity(id, "")).join("")}</div></td><td class="sim-history-winning">${match.winners.length ? match.winners.map((id) => identity(id, "")).join("") : "<span>No Winner</span>"}</td><td>${match.losers.length ? match.losers.map((id) => lipSyncLoss(ep, id)).join("") : "<span>Both Queens Stay</span>"}</td></tr>`).join("")}</tbody></table></div>`;
    }
    function lipstickHistoryTable() {
      const episodes = s.episodes.filter((ep) => ep.lipstick);
      if (!episodes.length) return "";
      return `<h3 class="sim-section-title">The Lipstick Choices</h3><div class="sim-table-scroll table-responsive" tabindex="0" aria-label="Winning and losing lipstick choices"><table class="sim-lipstick-table"><caption class="visually-hidden">Both top queens and their chosen lipsticks, by episode</caption><thead><tr><th scope="col">Episode</th><th scope="col">Winning Lipstick</th><th scope="col">Other Lipstick</th><th scope="col">The Choices</th></tr></thead><tbody>${episodes
        .map((ep) => {
          const choice = ep.lipstick;
          const known = Boolean(choice.loserChooser && choice.loserChoice);
          return `<tr><th scope="row"><span class="sim-episode-number">EP ${ep.number}</span></th><td><div class="sim-lipstick-history-pick">${identity(choice.chooser, "Lip-Sync Winner")}<span>Chose</span>${identity(choice.choice, "Winning Lipstick")}</div></td><td>${known ? `<div class="sim-lipstick-history-pick">${identity(choice.loserChooser, "Lip-Sync Runner-Up")}<span>Chose</span>${identity(choice.loserChoice, "Other Lipstick")}</div>` : "<span>Not Recorded</span>"}</td><td><span class="sim-chip">${known ? (choice.choice === choice.loserChoice ? "Same Choice" : "Different Choice") : "Not Recorded"}</span></td></tr>`;
        })
        .join("")}</tbody></table></div>`;
    }
    let exportingTrack = false;
    async function downloadTrackRecord(button) {
      if (exportingTrack) return;
      const source = content.querySelector("[data-track-export-target]");
      if (!source) return;
      exportingTrack = true;
      let stage = null,
        cancelled = false;
      const originalLabel = button.innerHTML;
      const status = content.querySelector("[data-track-export-status]");
      const controller = new AbortController();
      const cleanup = () => {
        cancelled = true;
        controller.abort();
        stage?.remove();
      };
      shell.disposeExport = cleanup;
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      button.textContent = "Preparing PNG...";
      if (status) status.textContent = "Preparing the full track record image.";
      try {
        await document.fonts?.ready;
        if (cancelled || !button.isConnected) return;
        stage = createTrackRecordExport(source, s, name(s.winner));
        await waitForTrackRecordAssets(stage);
        if (cancelled || !button.isConnected) return;
        const blob = await captureTrackRecordExport(stage, controller.signal);
        if (cancelled || !button.isConnected) return;
        saveTrackRecordPng(blob);
        if (status) status.textContent = "Track record PNG downloaded.";
        toast("Track record PNG downloaded!");
      } catch {
        if (!cancelled && button.isConnected) {
          if (status) status.textContent = "Could not create the PNG. Please try again.";
          toast("Could not create the PNG. Please try again.");
        }
      } finally {
        stage?.remove();
        if (shell.disposeExport === cleanup) shell.disposeExport = null;
        exportingTrack = false;
        if (button.isConnected) {
          button.innerHTML = originalLabel;
          button.disabled = false;
          button.removeAttribute("aria-busy");
        }
      }
    }
    function summaryPage() {
      const finale = s.episodes.find((ep) => ep.kind === "finale");
      const ranks = seasonRanks(s);
      return (
        pageTitle(
          "THE SEASON / COMPLETE",
          "The Final Results",
          `${s.episodes.length} Episodes / ${s.queens.length} Queens`,
        ) +
        winnerAward(s.winner, finale.runnerUp) +
        congenialityAward(finale, false) +
        `<section class="sim-panel sim-summary-ranking"><h3>Final Standings</h3>${s.standings
          .map((id, i) => {
            const wins = E.wins(s, id);
            return `<article class="sim-standing-row"><span class="sim-standing-rank">${rankLabel(ranks[id] || i + 1, ranks)}</span><div class="sim-standing-content"><div class="sim-standing-heading d-flex flex-wrap align-items-center gap-3">${identity(id)}${i === 0 ? badge("WINNER") : i === 1 ? badge("RUNNERUP") : ""}</div><div class="sim-standing-stats d-flex flex-wrap gap-2"><div><strong>${wins}</strong><span>${wins === 1 ? "Win" : "Wins"}</span></div><div><strong>${E.ppe(s, id).toFixed(2)}</strong><span>PPE</span></div>${s.options.season === "All Winners" ? `<div><strong>${s.stars[id]}</strong><span>${s.stars[id] === 1 ? "Star" : "Stars"}</span></div>` : ""}</div></div></article>`;
          })
          .join("")}</section>` +
        legendarySummary() +
        `<section class="sim-track-summary"><header class="sim-track-summary-toolbar d-flex flex-wrap align-items-center justify-content-between gap-3"><h3 class="sim-section-title m-0">The Full Track Record</h3><button type="button" class="sim-primary sim-track-download" data-download-track><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5"/></svg>Download Track Record PNG</button></header><p class="visually-hidden" role="status" data-track-export-status></p><div class="sim-track-export-target" data-track-export-target>${trackRecord()}</div></section><h3 class="sim-section-title">Every Lip Sync</h3>${lipSyncHistoryTable()}${lipstickHistoryTable()}${returnSwapHistoryTable()}`
      );
    }
    function trackPage(ep) {
      return (
        pageTitle(
          `AFTER EPISODE ${ep.number}`,
          "The Track Record",
          needsPremiereTwo()
            ? `${s.active.filter((id) => s.introducedIds.includes(id)).length} queens remain from Premiere 1. ${s.groups[1].length} new queens arrive in Episode 2.`
            : `${s.active.length} queens remain.`,
        ) + trackRecord()
      );
    }

    function historyPage(ep) {
      return (
        pageTitle(`EPISODE ${ep.number} / RECAP`, ep.title, ep.challenge?.label || ep.kind) +
        note(ep.note) +
        cards(
          Object.entries(ep.placements).map(
            ([id, status]) =>
              `<article class="sim-panel">${identity(id)}${badge(status)}</article>`,
          ),
        ) +
        (ep.mini
          ? note(`Mini-challenge: ${ep.mini.title}. Winner: ${q(ep.mini.winner).name}.`)
          : "") +
        `<div class="sim-song-history">${ep.lipSyncs.map((match, i) => matchCard(match, i, true, false)).join("")}</div><details class="sim-panel"><summary>Untucked &amp; Confessionals</summary>${untuckedPage(ep)}</details>`
      );
    }
    function sceneMarkup(view) {
      if (view === "relationships" || view === "mini" || view === "return")
        return `<div class="sim-scene sim-werk" aria-hidden="true">${entranceSet()}</div>`;
      if (view === "untucked") {
        const star = glitterStar().replaceAll("lounge-glitter", "sim-lounge-glitter");
        const sofas = loungeSofa("", "var(--c1)") + loungeSofa("", "var(--c2)");
        return `<div class="sim-scene sim-lounge" aria-hidden="true">${loungeSet(sofas, star)}</div>`;
      }
      return `<div class="sim-scene sim-stage" aria-hidden="true"><div class="sim-stage-wall"><div class="led-tiles led-center"></div><div class="led-tiles led-left"></div><div class="led-tiles led-right"></div><span class="light-strip sim-stage-strip is-left"></span><span class="light-strip sim-stage-strip is-right"></span></div><span class="sim-stage-spot is-left"></span><span class="sim-stage-spot is-right"></span><div class="disco sim-stage-disco"></div><div class="sim-stage-door"><span></span><i></i><b class="sim-stage-door-seam"></b></div><div class="sim-stage-floor">${stageFloor("sim-stage-floor-fade").replace('preserveAspectRatio="none"', 'preserveAspectRatio="xMidYMin slice"')}</div><div class="sim-stage-apron"></div><div class="sim-stage-footlights d-flex justify-content-between align-items-end">${Array.from({ length: 7 }, () => '<span class="front-light"></span>').join("")}</div></div>`;
    }
    function render(focusTitle = true, keepScroll = false) {
      disposeSeasonView(shell);
      if (s.uiStep === "entrances") {
        shell.classList.remove("is-season");
        shell.setAttribute("aria-label", "Episode 2: Meet the Premiere 2 queens");
        playEntranceSession(
          s.entranceSession,
          content,
          shell,
          () => {
            s.introducedIds = [...new Set([...s.introducedIds, ...s.groups[1]])];
            delete s.entranceSession;
            s.uiStep = "relationships";
            persist();
            render();
          },
          persist,
        );
        return;
      }
      shell.classList.add("is-season");
      shell.setAttribute("aria-label", "Drag Race season simulator");
      const oldScroll = content.querySelector(".sim-page")?.scrollTop || 0;
      const ep = s.current;
      const view = historyIndex === null ? s.uiStep : "history";
      const pageEpisode = view === "history" ? s.episodes[historyIndex] : ep;
      const body = (pageViews[view] || summaryPage)(pageEpisode);
      const progressStep = s.uiStep === "returnSwap" ? "returnReveal" : s.uiStep;
      const path = progressStep === "relationships" ? ["relationships"] : steps(ep);
      const stepIndex = path.indexOf(progressStep);
      const nextView = path[stepIndex + 1];
      let nextLabel =
        historyIndex !== null
          ? "Back to current episode"
          : s.uiStep === "return" && ep.needsChoice
            ? "Confirm Returnee"
            : s.uiStep === "relationships"
              ? `Begin Episode ${s.episodes.length + 1}`
              : s.uiStep === "summary"
                ? "Back to Season Setup"
                : s.uiStep === "track" && ep.kind !== "finale"
                  ? needsPremiereTwo()
                    ? "Meet Premiere 2 queens"
                    : "Next episode"
                  : `Continue to ${LABELS[nextView] || "results"}`;
      const liveLipSync =
        view === "lipsync" || (view === "tournament" && tournamentState(ep).phase === "performing");
      const pendingAward = view === "congeniality" && ep.congenialityPhase !== "revealed";
      const automatic =
        liveLipSync ||
        pendingAward ||
        view === "lipstick" ||
        view === "returnReveal" ||
        view === "returnSwap" ||
        view === "tournament";
      const waiting = automatic;
      const choosing =
        s.uiStep === "return" && ep.needsChoice && !ep.candidates.includes(s.returnChoice);
      content.innerHTML = `<div class="sim-app">${sceneMarkup(view)}<header class="sim-topbar"><div><span class="sim-eyebrow">${esc((themes.find((t) => t.id === s.theme) || currentTheme()).name)}</span><strong>${s.uiStep === "relationships" ? `Before Episode ${s.episodes.length + 1}` : s.status === "complete" ? "Season Complete" : `Episode ${ep?.number || 1}`}</strong></div></header><nav class="sim-steps" aria-label="Episode progress">${path.map((step, i) => `<span ${step === progressStep ? 'aria-current="step"' : ""} class="${step === progressStep ? "is-current" : i < stepIndex ? "is-done" : ""}"><i>${i < stepIndex ? "&#10003;" : String(i + 1).padStart(2, "0")}</i>${LABELS[step]}</span>`).join("")}</nav><main class="sim-page ${view === "summary" ? "is-summary" : ""}">${body}</main><footer class="sim-controls" ${automatic ? "hidden" : ""}><div class="w-100"><button type="button" class="sim-primary" data-sim-next ${automatic ? "hidden" : ""} ${historyIndex === null && (waiting || choosing) ? "disabled" : ""}>${nextLabel} ${icon("play", "icon-sm")}</button></div></footer></div>`;
      content.querySelector("[data-sim-next]").addEventListener("click", next);

      content.querySelector("[data-reveal-scores]")?.addEventListener("click", () => {
        ep.scoresRevealed = !ep.scoresRevealed;
        persist();
        render(false, true);
        content.querySelector("[data-reveal-scores]")?.focus({ preventScroll: true });
      });

      content.querySelectorAll('[name="returning-queen"]').forEach((input) =>
        input.addEventListener("change", () => {
          s.returnChoice = input.value;
          persist();
          content.querySelector("[data-sim-next]").disabled = false;
        }),
      );
      bindExtras();
      bindLegends();
      bindSpotifyPlayers();
      if (view === "relationships") bindRelationships();
      if (liveLipSync) bindLipSync(ep);
      if (view === "tournament") bindTournament(ep);
      if (pendingAward) bindCongeniality(ep);
      if (view === "lipstick") bindLipstick(ep);
      if (view === "returnReveal") bindReturnReveal(ep);
      if (view === "returnSwap") bindReturnSwap(ep);
      const page = content.querySelector(".sim-page");
      page.scrollTop = keepScroll ? oldScroll : 0;
      if (focusTitle) page.querySelector("h2")?.focus({ preventScroll: true });
    }
    function bindExtras() {
      content
        .querySelector("[data-download-track]")
        ?.addEventListener("click", (event) => downloadTrackRecord(event.currentTarget));
      content.querySelectorAll("[data-history]").forEach((button) =>
        button.addEventListener("click", () => {
          historyIndex = Number(button.dataset.history);
          render();
        }),
      );
    }
    function needsPremiereTwo() {
      return (
        s.groups.length === 2 &&
        s.competitionCount === 1 &&
        !s.groups[1].every((id) => s.introducedIds.includes(id))
      );
    }
    function beginEpisode() {
      if (needsPremiereTwo()) {
        s.entranceSession = {
          options: { ...s.options },
          cast: s.queens,
          groups: s.groups.map((ids) => ids.map(q)),
          groupIndex: 1,
          queenIndex: 0,
          arrived: [],
          phase: "countdown",
        };
        s.uiStep = "entrances";
        persist();
        render();
        return;
      }
      const ep = E.prepareEpisode(s);
      s.revealedMatches = 0;
      s.playerTrack = null;
      s.returnChoice = null;
      s.uiStep = steps(ep)[0];
      persist();
      render();
    }
    function next() {
      if (historyIndex !== null) {
        historyIndex = null;
        render();
        return;
      }
      if (s.uiStep === "relationships") {
        beginEpisode();
        return;
      }
      if (s.uiStep === "summary") {
        onClose();
        return;
      }
      if (s.uiStep === "tournament") return;
      if (s.uiStep === "congeniality" && s.current.congenialityPhase !== "revealed") return;
      if (s.uiStep === "lipstick" || s.uiStep === "returnReveal" || s.uiStep === "returnSwap")
        return;
      const ep = s.current;
      if (s.uiStep === "return" && ep.needsChoice) {
        if (!s.returnChoice) return;
        E.chooseReturn(s, s.returnChoice);
      }
      if (s.uiStep === "lipsync" && (s.revealedMatches || 0) < ep.lipSyncs.length) return;
      if (s.uiStep === "track" && ep.kind !== "finale") {
        beginEpisode();
        return;
      }
      const path = steps(ep),
        nextStep = path[path.indexOf(s.uiStep) + 1];
      if (["outcome", "crowning", "track"].includes(nextStep)) E.completeEpisode(s);
      s.uiStep = nextStep || "summary";
      s.playerTrack = null;
      persist();
      render();
    }
    const pageViews = {
      history: historyPage,
      relationships: relationshipsPage,
      mini: miniPage,
      maxi: maxiPage,
      runway: runwayPage,
      untucked: untuckedPage,
      judging: judgingPage,
      deliberation: deliberationPage,
      lipsync: lipSyncPage,
      tournament: tournamentPage,
      returnReveal: returnRevealPage,
      returnSwap: returnSwapPage,
      lipstick: lipstickPage,
      return: returnPage,
      qualification: qualificationPage,
      reunion: reunionPage,
      pairings: pairingsPage,
      congeniality: congenialityPage,
      finalists: finalistsPage,
      crowning: crownPage,
      outcome: outcomePage,
      track: trackPage,
      summary: summaryPage,
    };
    persist();
    render();
    return s;
  }
  function resume(trigger) {
    if (document.querySelector(".entrance-overlay")) return;
    const state = loadSeason();
    if (!state) return;
    const overlay = document.createElement("div");
    overlay.className = "entrance-overlay";
    overlay.innerHTML = `<section class="entrance-shell" role="dialog" aria-modal="true" aria-label="Resume season"><button type="button" class="entrance-close options-close" aria-label="Close simulator">${icon("x")}</button><div class="entrance-content"></div><p class="visually-hidden entrance-live" aria-live="polite" aria-atomic="true"></p></section>`;
    document.body.append(overlay);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = () => {
      disposeSeasonView(overlay.querySelector(".entrance-shell"), true);
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", key);
      overlay.remove();
      document.documentElement.dataset.theme = app.theme;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      else document.querySelector("[data-start]")?.focus({ preventScroll: true });
    };
    const key = (event) => {
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key === "Tab") {
        const all = [
          ...overlay.querySelectorAll(
            'button:not(:disabled), a[href], input, [tabindex="0"], iframe',
          ),
        ].filter((el) => el.getClientRects().length);
        if (event.shiftKey && document.activeElement === all[0]) {
          event.preventDefault();
          all.at(-1)?.focus();
        } else if (!event.shiftKey && document.activeElement === all.at(-1)) {
          event.preventDefault();
          all[0]?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    overlay.querySelector(".entrance-close").addEventListener("click", close);
    app.race = launch(
      state,
      overlay.querySelector(".entrance-content"),
      overlay.querySelector(".entrance-shell"),
      close,
    );
  }
  window.DRSeasonUI = { launch, resume, loadSeason };
})();
