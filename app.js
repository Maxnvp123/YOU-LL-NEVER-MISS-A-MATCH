(function () {
  "use strict";

  const DATA = window.LFC_DATA;

  const state = {
    mode: "match", // "match" | "season"
    selectedMatchId: DATA.matches[0].id,
    positionFilter: "ALL",
    searchQuery: "",
    sortBy: "rating",
    viewType: "table", // "table" | "cards"
    selectedPlayerId: null,
    compareA: "wirtz",
    compareB: "szoboszlai"
  };

  // DOM helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const playerMap = new Map(DATA.players.map((p) => [p.id, p]));

  function getSelectedMatch() {
    return DATA.matches.find((m) => m.id === state.selectedMatchId) || DATA.matches[0];
  }

  function getRatingClass(rating) {
    if (rating >= 8.3) return "elite";
    if (rating >= 7.3) return "good";
    return "avg";
  }

  function getResultLabel(res) {
    if (res === "W") return "WIN";
    if (res === "D") return "DRAW";
    return "LOSS";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = $("#toastNotice");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  // Compute aggregated 5-match stats for each player
  function getSeasonAggregates() {
    return DATA.players.map((p) => {
      let matchesPlayed = 0;
      let minutes = 0;
      let ratingSum = 0;
      let goals = 0;
      let assists = 0;
      let xg = 0;
      let xa = 0;
      let shots = 0;
      let shotsOnTarget = 0;
      let keyPasses = 0;
      let passAccSum = 0;
      let progressivePasses = 0;
      let dribbles = 0;
      let tackles = 0;
      let interceptions = 0;
      let duelsWon = 0;
      let distanceKm = 0;
      let saves = 0;
      let motmCount = 0;

      DATA.matches.forEach((m) => {
        const s = m.playerStats[p.id];
        if (!s) return;
        matchesPlayed += 1;
        minutes += s.minutes;
        ratingSum += s.rating;
        goals += s.goals;
        assists += s.assists;
        xg += s.xg;
        xa += s.xa;
        shots += s.shots;
        shotsOnTarget += s.shotsOnTarget;
        keyPasses += s.keyPasses;
        passAccSum += s.passAccuracy;
        progressivePasses += s.progressivePasses;
        dribbles += s.dribbles;
        tackles += s.tackles;
        interceptions += s.interceptions;
        duelsWon += s.duelsWon;
        distanceKm += s.distanceKm;
        saves += s.saves || 0;
        if (m.motmId === p.id) motmCount += 1;
      });

      const avgRating = matchesPlayed ? +(ratingSum / matchesPlayed).toFixed(2) : 0;
      const avgPassAcc = matchesPlayed ? Math.round(passAccSum / matchesPlayed) : 0;

      return {
        player: p,
        matchesPlayed,
        minutes,
        rating: avgRating,
        goals,
        assists,
        xg: +xg.toFixed(2),
        xa: +xa.toFixed(2),
        shots,
        shotsOnTarget,
        keyPasses,
        passAccuracy: avgPassAcc,
        progressivePasses,
        dribbles,
        tackles,
        interceptions,
        duelsWon,
        distanceKm: +distanceKm.toFixed(1),
        saves,
        motmCount,
        note: matchesPlayed
          ? `Featured in ${matchesPlayed} match${matchesPlayed > 1 ? "es" : ""} (${minutes} mins), averaging a ${avgRating} rating.`
          : `Did not feature in the last ${DATA.matches.length} matches.`
      };
    });
  }

  function getActiveRows() {
    let rows = [];
    if (state.mode === "match") {
      const match = getSelectedMatch();
      rows = Object.entries(match.playerStats).map(([pid, s]) => ({
        player: playerMap.get(pid),
        ...s,
        isMotm: match.motmId === pid
      }));
    } else {
      rows = getSeasonAggregates().filter((r) => r.matchesPlayed > 0);
    }

    // Filter by position
    if (state.positionFilter !== "ALL") {
      rows = rows.filter((r) => r.player.position === state.positionFilter);
    }

    // Filter by search
    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (r) =>
          r.player.name.toLowerCase().includes(q) ||
          r.player.positionLabel.toLowerCase().includes(q) ||
          String(r.player.number).includes(q)
      );
    }

    // Sort
    rows.sort((a, b) => {
      if (state.sortBy === "tackles") {
        return b.tackles + b.interceptions - (a.tackles + a.interceptions);
      }
      return (b[state.sortBy] || 0) - (a[state.sortBy] || 0);
    });

    return rows;
  }

  // Render Match Selector + Form Guide
  function renderMatchSelector() {
    const formGuide = $("#formGuide");
    formGuide.innerHTML =
      `<span>${DATA.matches.length}-Match Form:</span>` +
      DATA.matches
        .slice()
        .reverse()
        .map((m) => `<span class="form-pill ${m.result}" title="vs ${escapeHtml(m.opponent)} (${m.lfcScore}-${m.oppScore})">${m.result}</span>`)
        .join("");

    const grid = $("#matchSelectorGrid");
    grid.innerHTML = DATA.matches
      .map((m) => {
        const isActive = state.mode === "match" && m.id === state.selectedMatchId;
        const scoreText = m.isHome ? `${m.lfcScore} - ${m.oppScore}` : `${m.oppScore} - ${m.lfcScore}`;
        const label = m.isHome ? `LFC vs ${m.opponentShort}` : `${m.opponentShort} vs LFC`;
        return `
          <button class="match-card ${isActive ? "active" : ""}" data-match-id="${m.id}">
            <div class="mc-top">
              <span class="mc-comp">${escapeHtml(m.competition)}</span>
              <span class="mc-result ${m.result}">${getResultLabel(m.result)}</span>
            </div>
            <div class="mc-score-row">
              <span class="mc-opponent">${escapeHtml(label)}</span>
              <span class="mc-score">${scoreText}</span>
            </div>
            <div class="mc-meta">
              <span>${escapeHtml(m.date)}</span>
              <span>${m.isHome ? "Anfield" : "Away"}</span>
            </div>
          </button>
        `;
      })
      .join("");

    $$("#matchSelectorGrid .match-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = "match";
        state.selectedMatchId = btn.dataset.matchId;
        syncModeButtons();
        renderAll();
      });
    });
  }

  function syncModeButtons() {
    $$(".mode-btn").forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  // Render Hero Banner
  function renderHero() {
    const hero = $("#heroContent");

    if (state.mode === "match") {
      const m = getSelectedMatch();
      const motm = playerMap.get(m.motmId);
      const homeTeam = m.isHome ? "LIVERPOOL" : m.opponent.toUpperCase();
      const awayTeam = m.isHome ? m.opponent.toUpperCase() : "LIVERPOOL";
      const homeShort = m.isHome ? "LFC" : m.opponentShort;
      const awayShort = m.isHome ? m.opponentShort : "LFC";
      const homeScore = m.isHome ? m.lfcScore : m.oppScore;
      const awayScore = m.isHome ? m.oppScore : m.lfcScore;

      const avgTeamRating = (() => {
        const vals = Object.values(m.playerStats).map((s) => s.rating);
        return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2);
      })();

      hero.innerHTML = `
        <div class="hero-top-row">
          <div class="hero-tag">
            <span>●</span>
            <span>${escapeHtml(m.round)} • ${escapeHtml(m.date)}</span>
          </div>
          <div class="hero-tag">
            <span>Venue: ${escapeHtml(m.venue)} • Formation ${escapeHtml(m.formation)}</span>
          </div>
        </div>

        <div class="hero-scoreboard">
          <div class="team-side">
            <div class="team-badge-circle ${m.isHome ? "" : "opp"}">${escapeHtml(homeShort)}</div>
            <div>
              <div class="team-name">${escapeHtml(homeTeam)}</div>
              <div class="team-sub">Home Side</div>
            </div>
          </div>

          <div class="score-center">
            <div class="score-digits">${homeScore} - ${awayScore}</div>
            <div class="score-status">FULL TIME</div>
          </div>

          <div class="team-side away">
            <div>
              <div class="team-name">${escapeHtml(awayTeam)}</div>
              <div class="team-sub">Away Side</div>
            </div>
            <div class="team-badge-circle ${!m.isHome ? "" : "opp"}">${escapeHtml(awayShort)}</div>
          </div>
        </div>

        <p class="hero-summary">${escapeHtml(m.summary)}</p>

        <div class="hero-kpis">
          <div class="hero-kpi-card">
            <div class="kpi-label">Man of the Match</div>
            <div class="kpi-value">${motm ? escapeHtml(motm.shortName) : "-"}</div>
            <div class="kpi-sub">Rating: ${m.playerStats[m.motmId]?.rating ?? "-"} / 10</div>
          </div>
          <div class="hero-kpi-card">
            <div class="kpi-label">Squad Avg Rating</div>
            <div class="kpi-value">${avgTeamRating}</div>
            <div class="kpi-sub">${Object.keys(m.playerStats).length} players featured</div>
          </div>
          <div class="hero-kpi-card">
            <div class="kpi-label">Liverpool xG</div>
            <div class="kpi-value">${m.teamStats.xg[0].toFixed(2)}</div>
            <div class="kpi-sub">Opponent: ${m.teamStats.xg[1].toFixed(2)} xG</div>
          </div>
          <div class="hero-kpi-card">
            <div class="kpi-label">Possession</div>
            <div class="kpi-value">${m.teamStats.possession[0]}%</div>
            <div class="kpi-sub">Pass accuracy ${m.teamStats.passAccuracy[0]}%</div>
          </div>
        </div>
      `;
    } else {
      // Season 5-match overview
      const wins = DATA.matches.filter((m) => m.result === "W").length;
      const draws = DATA.matches.filter((m) => m.result === "D").length;
      const losses = DATA.matches.filter((m) => m.result === "L").length;
      const gf = DATA.matches.reduce((sum, m) => sum + m.lfcScore, 0);
      const ga = DATA.matches.reduce((sum, m) => sum + m.oppScore, 0);
      const totalXg = DATA.matches.reduce((sum, m) => sum + m.teamStats.xg[0], 0).toFixed(2);
      const aggs = getSeasonAggregates().filter((r) => r.matchesPlayed > 0);
      const topRated = aggs.slice().sort((a, b) => b.rating - a.rating)[0];
      const cleanSheets = DATA.matches.filter((m) => m.oppScore === 0).length;

      hero.innerHTML = `
        <div class="hero-top-row">
          <div class="hero-tag">● LAST ${DATA.matches.length} MATCHES FORM OVERVIEW</div>
          <div class="hero-tag">Manager: ${escapeHtml(DATA.club.manager)} • ${escapeHtml(DATA.club.season)} Season</div>
        </div>

        <div class="hero-scoreboard">
          <div class="team-side">
            <div class="team-badge-circle">LFC</div>
            <div>
              <div class="team-name">LIVERPOOL FC</div>
              <div class="team-sub">Unbeaten in ${wins + draws} of last ${DATA.matches.length} matches</div>
            </div>
          </div>
          <div class="score-center">
            <div class="score-digits">${wins}W - ${draws}D - ${losses}L</div>
            <div class="score-status">GOAL DIFFERENCE ${gf} - ${ga}</div>
          </div>
          <div class="team-side away">
            <div>
              <div class="team-name">YNMAM HUB</div>
              <div class="team-sub">Premier League &amp; Champions League</div>
            </div>
            <div class="team-badge-circle opp">YNWA</div>
          </div>
        </div>

        <p class="hero-summary">
          Aggregated squad metrics across Liverpool's last ${DATA.matches.length} matches, built to track consistency, xG output, progressive passing, and defensive work rate over a match run.
        </p>

        <div class="hero-kpis">
          <div class="hero-kpi-card">
            <div class="kpi-label">Highest Avg Rating</div>
            <div class="kpi-value">${topRated ? escapeHtml(topRated.player.shortName) : "-"}</div>
            <div class="kpi-sub">${topRated ? topRated.rating : "-"} rating (${topRated ? topRated.matchesPlayed : 0} apps)</div>
          </div>
          <div class="hero-kpi-card">
            <div class="kpi-label">Total Goals</div>
            <div class="kpi-value">${gf}</div>
            <div class="kpi-sub">Avg ${(gf / DATA.matches.length).toFixed(2)} goals/match</div>
          </div>
          <div class="hero-kpi-card">
            <div class="kpi-label">Total xG Created</div>
            <div class="kpi-value">${totalXg}</div>
            <div class="kpi-sub">Strong finishing efficiency</div>
          </div>
          <div class="hero-kpi-card">
            <div class="kpi-label">Goals Conceded</div>
            <div class="kpi-value">${ga}</div>
            <div class="kpi-sub">${cleanSheets} clean sheet${cleanSheets === 1 ? "" : "s"}</div>
          </div>
        </div>
      `;
    }
  }

  // Render Top 4 Leaders
  function renderLeaders() {
    const rows =
      state.mode === "match"
        ? Object.entries(getSelectedMatch().playerStats).map(([pid, s]) => ({
            player: playerMap.get(pid),
            ...s
          }))
        : getSeasonAggregates().filter((r) => r.matchesPlayed > 0);

    const byRating = rows.slice().sort((a, b) => b.rating - a.rating)[0];
    const byContrib = rows
      .slice()
      .sort((a, b) => b.goals + b.assists - (a.goals + a.assists) || b.xg + b.xa - (a.xg + a.xa))[0];
    const byProg = rows.slice().sort((a, b) => b.progressivePasses - a.progressivePasses)[0];
    const byWork = rows.slice().sort((a, b) => b.distanceKm - a.distanceKm)[0];

    const cards = [
      {
        title: state.mode === "match" ? "Top Performer (Rating)" : "Highest Avg Rating",
        item: byRating,
        metric: `${byRating.rating} rating`,
        isMotm: true
      },
      {
        title: "Goal Contributions (G+A)",
        item: byContrib,
        metric: `${byContrib.goals}G • ${byContrib.assists}A`,
        isMotm: false
      },
      {
        title: "Progressive Passes",
        item: byProg,
        metric: `${byProg.progressivePasses} passes`,
        isMotm: false
      },
      {
        title: "Distance Covered",
        item: byWork,
        metric: `${byWork.distanceKm} km`,
        isMotm: false
      }
    ];

    $("#leadersGrid").innerHTML = cards
      .map(
        (c) => `
      <div class="leader-card ${c.isMotm ? "motm" : ""}" data-player-id="${c.item.player.id}">
        <div class="leader-number">${c.item.player.number}</div>
        <div class="leader-info">
          <div class="leader-badge">${escapeHtml(c.title)}</div>
          <div class="leader-name">${escapeHtml(c.item.player.name)}</div>
          <div class="leader-metric">${escapeHtml(c.metric)}</div>
        </div>
      </div>
    `
      )
      .join("");

    $$("#leadersGrid .leader-card").forEach((card) => {
      card.addEventListener("click", () => openPlayerDrawer(card.dataset.playerId));
    });
  }

  // Render Tactical Pitch + Team Stats + Events (only in Match mode)
  function renderTacticalSection() {
    const section = $("#tacticalSection");
    if (state.mode !== "match") {
      section.classList.add("hidden");
      return;
    }
    section.classList.remove("hidden");

    const m = getSelectedMatch();
    $("#formationBadge").textContent = m.formation;

    const starterIds = new Set(m.lineup.map((l) => l.playerId));
    $("#pitchNodes").innerHTML = m.lineup
      .map((slot) => {
        const p = playerMap.get(slot.playerId);
        const st = m.playerStats[slot.playerId];
        if (!p || !st) return "";
        const isMotm = m.motmId === p.id;
        const isGk = p.position === "GK";
        const badges = [];
        if (st.goals > 0) badges.push(`⚽${st.goals > 1 ? st.goals : ""}`);
        if (st.assists > 0) badges.push(`🅰${st.assists > 1 ? st.assists : ""}`);
        return `
          <button class="pitch-player" style="left:${slot.x}%; top:${slot.y}%;" data-player-id="${p.id}" title="${escapeHtml(p.name)} - ${st.rating} rating">
            <span class="pp-circle ${isGk ? "gk" : ""} ${isMotm ? "motm" : ""}">
              ${p.number}
              <span class="pp-rating ${st.rating >= 8.3 ? "high" : ""}">${st.rating.toFixed(1)}</span>
              ${
                badges.length
                  ? `<span class="pp-badges">${badges.map((b) => `<span class="pp-event-dot">${b}</span>`).join("")}</span>`
                  : ""
              }
            </span>
            <span class="pp-name">${escapeHtml(p.shortName)}</span>
          </button>
        `;
      })
      .join("");

    // Bench players
    const benchPlayers = Object.entries(m.playerStats)
      .filter(([pid]) => !starterIds.has(pid))
      .map(([pid, s]) => ({ player: playerMap.get(pid), ...s }));

    $("#benchList").innerHTML = benchPlayers
      .map(
        (b) => `
      <button class="bench-chip" data-player-id="${b.player.id}">
        <span class="bench-num">${b.player.number}</span>
        <span>${escapeHtml(b.player.shortName)} (${b.minutes}')</span>
        <span class="bench-rating">${b.rating.toFixed(1)}</span>
      </button>
    `
      )
      .join("");

    $$("#pitchNodes .pitch-player, #benchList .bench-chip").forEach((el) => {
      el.addEventListener("click", () => openPlayerDrawer(el.dataset.playerId));
    });

    // Team Stats Comparison Bars
    const ts = m.teamStats;
    const items = [
      { label: "Possession", lfc: ts.possession[0], opp: ts.possession[1], suffix: "%" },
      { label: "Expected Goals (xG)", lfc: ts.xg[0], opp: ts.xg[1], suffix: "" },
      { label: "Total Shots", lfc: ts.shots[0], opp: ts.shots[1], suffix: "" },
      { label: "Shots on Target", lfc: ts.shotsOnTarget[0], opp: ts.shotsOnTarget[1], suffix: "" },
      { label: "Pass Accuracy", lfc: ts.passAccuracy[0], opp: ts.passAccuracy[1], suffix: "%" },
      { label: "Big Chances", lfc: ts.bigChances[0], opp: ts.bigChances[1], suffix: "" }
    ];

    $("#teamStatsBars").innerHTML = items
      .map((it) => {
        const total = it.lfc + it.opp || 1;
        const lfcPct = Math.round((it.lfc / total) * 100);
        const oppPct = 100 - lfcPct;
        return `
          <div class="stat-compare-item">
            <div class="sc-head">
              <span class="sc-val-lfc">${it.lfc}${it.suffix}</span>
              <span class="sc-label">${escapeHtml(it.label)}</span>
              <span class="sc-val-opp">${it.opp}${it.suffix}</span>
            </div>
            <div class="sc-track">
              <div class="sc-bar-left-wrap"><div class="sc-bar-lfc" style="width:${lfcPct}%"></div></div>
              <div class="sc-bar-right-wrap"><div class="sc-bar-opp" style="width:${oppPct}%"></div></div>
            </div>
          </div>
        `;
      })
      .join("");

    // Match Timeline
    $("#matchTimeline").innerHTML = m.events
      .map(
        (ev) => `
      <div class="timeline-item ${ev.type === "opp-goal" ? "opp" : ""}">
        <div class="tl-min">${escapeHtml(ev.min)}</div>
        <div>
          <div class="tl-player">${ev.type === "goal" ? "⚽ " : ev.type === "save" ? "🧤 " : ev.type === "sub" ? "🔄 " : "• "}${escapeHtml(ev.player)}</div>
          <div class="tl-detail">${escapeHtml(ev.detail)}</div>
        </div>
      </div>
    `
      )
      .join("");
  }

  // Render Player Table or Cards
  function renderStatsExplorer() {
    $("#explorerTitle").textContent =
      state.mode === "match"
        ? `Match Ratings & Stats: ${getSelectedMatch().isHome ? "vs" : "@"} ${getSelectedMatch().opponent}`
        : `Aggregated Squad Stats Across Last ${DATA.matches.length} Matches`;

    const rows = getActiveRows();
    const container = $("#playerStatsContainer");

    if (!rows.length) {
      container.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:28px 0;">No players matched your current filter.</p>`;
      return;
    }

    if (state.viewType === "table") {
      container.innerHTML = `
        <div class="table-wrap">
          <table class="stats-table">
            <thead>
              <tr>
                <th>Player</th>
                <th class="num">${state.mode === "season" ? "Apps / Mins" : "Mins"}</th>
                <th class="num">Rating</th>
                <th class="num">Goals</th>
                <th class="num">Assists</th>
                <th class="num">xG / xA</th>
                <th class="num">Key Pass</th>
                <th class="num">Pass %</th>
                <th class="num">Prog. Pass</th>
                <th class="num">Tkl + Int</th>
                <th class="num">Distance</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r) => `
                <tr data-player-id="${r.player.id}">
                  <td>
                    <div class="player-cell">
                      <span class="jersey-mini">${r.player.number}</span>
                      <div>
                        <div class="player-name-main">
                          <span>${escapeHtml(r.player.name)}</span>
                          ${r.isMotm ? `<span class="motm-tag">MOTM</span>` : ""}
                        </div>
                        <div class="player-pos-sub">${escapeHtml(r.player.positionLabel)}</div>
                      </div>
                    </div>
                  </td>
                  <td class="num">${state.mode === "season" ? `${r.matchesPlayed} apps • ${r.minutes}'` : `${r.minutes}'`}</td>
                  <td class="num"><span class="rating-pill ${getRatingClass(r.rating)}">${r.rating.toFixed(state.mode === "season" ? 2 : 1)}</span></td>
                  <td class="num"><strong>${r.goals}</strong></td>
                  <td class="num"><strong>${r.assists}</strong></td>
                  <td class="num">${r.xg.toFixed(2)} / ${r.xa.toFixed(2)}</td>
                  <td class="num">${r.keyPasses}</td>
                  <td class="num">${r.passAccuracy}%</td>
                  <td class="num">${r.progressivePasses}</td>
                  <td class="num">${r.tackles + r.interceptions}</td>
                  <td class="num">${r.distanceKm} km</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;

      $$("#playerStatsContainer tbody tr").forEach((tr) => {
        tr.addEventListener("click", () => openPlayerDrawer(tr.dataset.playerId));
      });
    } else {
      container.innerHTML = `
        <div class="player-cards-grid">
          ${rows
            .map(
              (r) => `
            <div class="player-stat-card" data-player-id="${r.player.id}">
              <div class="psc-head">
                <div class="player-cell">
                  <span class="jersey-mini">${r.player.number}</span>
                  <div>
                    <div class="player-name-main">${escapeHtml(r.player.shortName)} ${r.isMotm ? `<span class="motm-tag">MOTM</span>` : ""}</div>
                    <div class="player-pos-sub">${escapeHtml(r.player.positionLabel)} • ${r.minutes}'</div>
                  </div>
                </div>
                <span class="rating-pill ${getRatingClass(r.rating)}">${r.rating.toFixed(state.mode === "season" ? 2 : 1)}</span>
              </div>
              <div class="psc-metrics">
                <div class="psc-box">
                  <div class="psc-box-val">${r.goals}/${r.assists}</div>
                  <div class="psc-box-lbl">G / A</div>
                </div>
                <div class="psc-box">
                  <div class="psc-box-val">${r.passAccuracy}%</div>
                  <div class="psc-box-lbl">Pass %</div>
                </div>
                <div class="psc-box">
                  <div class="psc-box-val">${r.keyPasses}</div>
                  <div class="psc-box-lbl">Key Pass</div>
                </div>
              </div>
              <div class="psc-note">${escapeHtml(r.note || "")}</div>
            </div>
          `
            )
            .join("")}
        </div>
      `;

      $$("#playerStatsContainer .player-stat-card").forEach((card) => {
        card.addEventListener("click", () => openPlayerDrawer(card.dataset.playerId));
      });
    }
  }

  // SVG Liverpool Shirt Graphic with Player Name & Number
  function createShirtSvg(player) {
    return `
      <svg viewBox="0 0 120 124" aria-hidden="true" style="width:100%; height:auto; filter:drop-shadow(0 6px 10px rgba(0,0,0,0.22));">
        <path d="M24 14 L43 8 Q60 18 77 8 L96 14 L115 36 L101 52 L91 44 L91 114 L29 114 L29 44 L19 52 L5 36 Z" fill="#FFFFFF" stroke="#8E0B20" stroke-width="2.5"/>
        <path d="M28 17 L44 12 Q60 22 76 12 L92 17 L109 36 L99 47 L88 38 L88 109 L32 109 L32 38 L21 47 L11 36 Z" fill="#C8102E"/>
        <!-- Pinstripes -->
        <line x1="45" y1="22" x2="45" y2="108" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>
        <line x1="60" y1="22" x2="60" y2="108" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>
        <line x1="75" y1="22" x2="75" y2="108" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>
        <!-- Collar -->
        <path d="M43 10 Q60 22 77 10" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
        <text x="60" y="38" text-anchor="middle" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="11" font-weight="800" letter-spacing="0.8">${escapeHtml(player.shortName.toUpperCase())}</text>
        <text x="60" y="84" text-anchor="middle" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="42" font-weight="800">${player.number}</text>
      </svg>
    `;
  }

  // SVG Radar Chart (supports 1 or 2 polygons)
  function createRadarSvg(attrsA, attrsB, labelA = "Player", labelB = "Squad Avg") {
    const keys = [
      { k: "attack", label: "Attack" },
      { k: "creativity", label: "Creativity" },
      { k: "passing", label: "Passing" },
      { k: "defense", label: "Defense" },
      { k: "duel", label: "Duels" },
      { k: "stamina", label: "Stamina" }
    ];
    const cx = 120;
    const cy = 112;
    const maxR = 76;

    const toPoint = (idx, val) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / keys.length;
      const r = (val / 100) * maxR;
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    };

    const gridRings = [25, 50, 75, 100]
      .map((lvl) => {
        const pts = keys.map((_, i) => toPoint(i, lvl).join(",")).join(" ");
        return `<polygon points="${pts}" fill="none" stroke="#DFC2C7" stroke-width="1"/>`;
      })
      .join("");

    const axes = keys
      .map((item, i) => {
        const [x2, y2] = toPoint(i, 100);
        const [lx, ly] = toPoint(i, 120);
        return `
          <line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#E5CDD2" stroke-width="1"/>
          <text x="${lx}" y="${ly + 3}" text-anchor="middle" fill="#583F44" font-size="9.5" font-weight="700">${item.label}</text>
        `;
      })
      .join("");

    const polyA = keys.map((k, i) => toPoint(i, attrsA[k.k]).join(",")).join(" ");
    const polyB = attrsB ? keys.map((k, i) => toPoint(i, attrsB[k.k]).join(",")).join(" ") : "";

    return `
      <svg viewBox="0 0 240 232" style="width:100%; max-width:240px; display:block; margin:0 auto;">
        ${gridRings}
        ${axes}
        ${
          polyB
            ? `<polygon points="${polyB}" fill="rgba(31,41,55,0.14)" stroke="#4B5563" stroke-width="1.8" stroke-dasharray="3 2"/>`
            : ""
        }
        <polygon points="${polyA}" fill="rgba(200,16,46,0.22)" stroke="#C8102E" stroke-width="2.4"/>
        ${keys
          .map((k, i) => {
            const [px, py] = toPoint(i, attrsA[k.k]);
            return `<circle cx="${px}" cy="${py}" r="3" fill="#C8102E" stroke="#FFFFFF" stroke-width="1"/>`;
          })
          .join("")}
        <g transform="translate(28, 218)" font-size="9.5" font-weight="700">
          <rect x="0" y="-7" width="10" height="6" rx="2" fill="#C8102E"/>
          <text x="14" y="-1" fill="#1A0E11">${escapeHtml(labelA)}</text>
          ${
            attrsB
              ? `<rect x="108" y="-7" width="10" height="6" rx="2" fill="#4B5563"/><text x="122" y="-1" fill="#4B5563">${escapeHtml(labelB)}</text>`
              : ""
          }
        </g>
      </svg>
    `;
  }

  // SVG Form Trend Bar Chart across the recent matches
  function createFormTrendSvg(playerId) {
    const history = DATA.matches
      .slice()
      .reverse()
      .map((m) => ({
        opp: m.opponentShort,
        rating: m.playerStats[playerId]?.rating ?? null
      }));

    return `
      <svg viewBox="0 0 244 185" style="width:100%; max-width:244px; display:block; margin:0 auto;">
        <line x1="20" y1="145" x2="234" y2="145" stroke="#DFC2C7" stroke-width="1.2"/>
        <line x1="20" y1="45" x2="234" y2="45" stroke="#EAD9DC" stroke-dasharray="3 3" stroke-width="1"/>
        <text x="16" y="48" text-anchor="end" font-size="8.5" fill="#7C6368">10</text>
        <text x="16" y="98" text-anchor="end" font-size="8.5" fill="#7C6368">5</text>
        ${history
          .map((h, idx) => {
            const x = 30 + idx * 41;
            if (h.rating === null) {
              return `
                <rect x="${x}" y="137" width="22" height="8" rx="3" fill="#EBD8DC"/>
                <text x="${x + 11}" y="132" text-anchor="middle" font-size="9" font-weight="700" fill="#7C6368">-</text>
                <text x="${x + 11}" y="162" text-anchor="middle" font-size="9" font-weight="700" fill="#583F44">${escapeHtml(h.opp)}</text>
              `;
            }
            const barH = (h.rating / 10) * 100;
            const y = 145 - barH;
            const fill = h.rating >= 8.3 ? "#8E0B20" : "#C8102E";
            return `
              <rect x="${x}" y="${y}" width="22" height="${barH}" rx="5" fill="${fill}"/>
              <text x="${x + 11}" y="${y - 5}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#8E0B20">${h.rating.toFixed(1)}</text>
              <text x="${x + 11}" y="162" text-anchor="middle" font-size="9" font-weight="700" fill="#583F44">${escapeHtml(h.opp)}</text>
            `;
          })
          .join("")}
      </svg>
    `;
  }

  // Open Player Slide-over Drawer
  function openPlayerDrawer(playerId) {
    state.selectedPlayerId = playerId;
    const p = playerMap.get(playerId);
    if (!p) return;

    const m = getSelectedMatch();
    const seasonRow = getSeasonAggregates().find((r) => r.player.id === playerId);
    const stat = state.mode === "match" ? m.playerStats[playerId] || seasonRow : seasonRow;
    const contextLabel =
      state.mode === "match"
        ? `${m.isHome ? "vs" : "@"} ${m.opponent} (${m.date})`
        : `Last ${seasonRow.matchesPlayed} matches`;

    const squadAvgAttrs = {
      attack: 70,
      creativity: 74,
      passing: 82,
      defense: 72,
      duel: 79,
      stamina: 85
    };

    $("#drawerBody").innerHTML = `
      <div class="drawer-hero">
        <div class="shirt-wrap">${createShirtSvg(p)}</div>
        <div>
          <div style="font-size:11px; font-weight:800; letter-spacing:0.1em; opacity:0.88;">#${p.number} • ${escapeHtml(p.positionLabel.toUpperCase())}</div>
          <h3 class="drawer-title" id="drawerPlayerName">${escapeHtml(p.name)}</h3>
          <div class="drawer-meta">${escapeHtml(p.nationality)} • Age ${p.age} • Preferred Foot: ${escapeHtml(p.foot)}</div>
          <div class="drawer-rating-big">
            <span>Rating (${escapeHtml(contextLabel)}):</span>
            <strong>${stat.rating.toFixed(state.mode === "season" ? 2 : 1)} / 10</strong>
          </div>
        </div>
      </div>

      <div class="drawer-section">
        <h4 class="drawer-section-title">Skill Profile &amp; Recent Form</h4>
        <div class="charts-row">
          <div class="chart-card">
            <div class="chart-caption">Attribute Radar</div>
            ${createRadarSvg(p.baseAttributes, squadAvgAttrs, p.shortName, "Squad Avg")}
          </div>
          <div class="chart-card">
            <div class="chart-caption">Last ${DATA.matches.length} Match Ratings</div>
            ${createFormTrendSvg(p.id)}
          </div>
        </div>
      </div>

      <div class="drawer-section">
        <h4 class="drawer-section-title">Attacking &amp; Creativity</h4>
        <div class="metric-grid-3">
          <div class="metric-tile"><div class="metric-tile-val">${stat.goals}</div><div class="metric-tile-lbl">Goals</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.assists}</div><div class="metric-tile-lbl">Assists</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.xg.toFixed(2)}</div><div class="metric-tile-lbl">xG</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.xa.toFixed(2)}</div><div class="metric-tile-lbl">xA</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.shotsOnTarget}/${stat.shots}</div><div class="metric-tile-lbl">On Target / Shots</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.keyPasses}</div><div class="metric-tile-lbl">Key Passes</div></div>
        </div>
      </div>

      <div class="drawer-section">
        <h4 class="drawer-section-title">Passing, Defending &amp; Work Rate</h4>
        <div class="metric-grid-3">
          <div class="metric-tile"><div class="metric-tile-val">${stat.passAccuracy}%</div><div class="metric-tile-lbl">Pass Accuracy</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.progressivePasses}</div><div class="metric-tile-lbl">Prog. Passes</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.dribbles}</div><div class="metric-tile-lbl">Dribbles</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.tackles}</div><div class="metric-tile-lbl">Tackles</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.interceptions}</div><div class="metric-tile-lbl">Interceptions</div></div>
          <div class="metric-tile"><div class="metric-tile-val">${stat.distanceKm} km</div><div class="metric-tile-lbl">Distance</div></div>
        </div>
      </div>

      <div class="drawer-section">
        <h4 class="drawer-section-title">Post-Match Analyst Note</h4>
        <div class="analyst-note-box">${escapeHtml(stat.note || "Evaluation notes pending.")}</div>
      </div>
    `;

    $("#playerDrawerBackdrop").classList.add("open");
    $("#playerDrawerBackdrop").setAttribute("aria-hidden", "false");
  }

  function closePlayerDrawer() {
    $("#playerDrawerBackdrop").classList.remove("open");
    $("#playerDrawerBackdrop").setAttribute("aria-hidden", "true");
  }

  // Compare Players Modal
  function renderCompareModal() {
    const aggs = getSeasonAggregates();
    const rowA = aggs.find((r) => r.player.id === state.compareA) || aggs[0];
    const rowB = aggs.find((r) => r.player.id === state.compareB) || aggs[1];

    const optionsHtml = (selectedId) =>
      DATA.players
        .map(
          (p) =>
            `<option value="${p.id}" ${p.id === selectedId ? "selected" : ""}>#${p.number} ${escapeHtml(p.name)} (${escapeHtml(p.positionLabel)})</option>`
        )
        .join("");

    const metrics = [
      { label: "Avg Rating", a: rowA.rating, b: rowB.rating, max: 10 },
      { label: "Goals + Assists", a: rowA.goals + rowA.assists, b: rowB.goals + rowB.assists, max: 8 },
      { label: "Key Passes", a: rowA.keyPasses, b: rowB.keyPasses, max: 18 },
      { label: "Progressive Passes", a: rowA.progressivePasses, b: rowB.progressivePasses, max: 35 },
      { label: "Pass Accuracy (%)", a: rowA.passAccuracy, b: rowB.passAccuracy, max: 100 },
      { label: "Tackles + Interceptions", a: rowA.tackles + rowA.interceptions, b: rowB.tackles + rowB.interceptions, max: 30 },
      { label: "Distance (km)", a: rowA.distanceKm, b: rowB.distanceKm, max: 50 }
    ];

    $("#compareModalBody").innerHTML = `
      <div class="compare-selectors">
        <div class="form-group">
          <label for="cmpSelectA">Player A (Red)</label>
          <select id="cmpSelectA">${optionsHtml(rowA.player.id)}</select>
        </div>
        <div class="vs-badge">VS</div>
        <div class="form-group">
          <label for="cmpSelectB">Player B (Dark Slate)</label>
          <select id="cmpSelectB">${optionsHtml(rowB.player.id)}</select>
        </div>
      </div>

      <div class="compare-grid">
        <div class="chart-card">
          <div class="chart-caption">Core Attribute Comparison</div>
          ${createRadarSvg(rowA.player.baseAttributes, rowB.player.baseAttributes, rowA.player.shortName, rowB.player.shortName)}
        </div>
        <div class="compare-bars">
          ${metrics
            .map((mt) => {
              const pctA = Math.min(100, Math.round((mt.a / mt.max) * 100));
              const pctB = Math.min(100, Math.round((mt.b / mt.max) * 100));
              return `
              <div>
                <div class="cb-row-head">
                  <span style="color:var(--lfc-red)">${mt.a}</span>
                  <span>${escapeHtml(mt.label)}</span>
                  <span>${mt.b}</span>
                </div>
                <div class="cb-track">
                  <div class="cb-left"><div class="cb-fill-a" style="width:${pctA}%"></div></div>
                  <div class="cb-right"><div class="cb-fill-b" style="width:${pctB}%"></div></div>
                </div>
              </div>
            `;
            })
            .join("")}
        </div>
      </div>
    `;

    $("#cmpSelectA").addEventListener("change", (e) => {
      state.compareA = e.target.value;
      renderCompareModal();
    });
    $("#cmpSelectB").addEventListener("change", (e) => {
      state.compareB = e.target.value;
      renderCompareModal();
    });
  }

  // Quick Post-Match Update Modal
  function populateUpdateForm() {
    const matchSel = $("#updMatchSelect");
    matchSel.innerHTML = DATA.matches
      .map((m) => `<option value="${m.id}" ${m.id === state.selectedMatchId ? "selected" : ""}>${escapeHtml(m.isHome ? "LFC vs " + m.opponent : m.opponent + " vs LFC")} (${escapeHtml(m.date)})</option>`)
      .join("");

    const syncPlayersForMatch = () => {
      const m = DATA.matches.find((item) => item.id === matchSel.value) || DATA.matches[0];
      const playerSel = $("#updPlayerSelect");
      const currentVal = playerSel.value;
      playerSel.innerHTML = Object.keys(m.playerStats)
        .map((pid) => {
          const p = playerMap.get(pid);
          return `<option value="${pid}">#${p.number} ${escapeHtml(p.name)}</option>`;
        })
        .join("");
      if (currentVal && m.playerStats[currentVal]) {
        playerSel.value = currentVal;
      }
      fillFields();
    };

    const fillFields = () => {
      const m = DATA.matches.find((item) => item.id === matchSel.value);
      const pid = $("#updPlayerSelect").value;
      const st = m?.playerStats[pid];
      if (!st) return;
      $("#updRating").value = st.rating;
      $("#updGoals").value = st.goals;
      $("#updAssists").value = st.assists;
      $("#updKeyPasses").value = st.keyPasses;
      $("#updTackles").value = st.tackles;
      $("#updPassAcc").value = st.passAccuracy;
      $("#updNote").value = st.note || "";
    };

    matchSel.onchange = syncPlayersForMatch;
    $("#updPlayerSelect").onchange = fillFields;
    syncPlayersForMatch();
  }

  // Master Render
  function renderAll() {
    renderMatchSelector();
    renderHero();
    renderLeaders();
    renderTacticalSection();
    renderStatsExplorer();
  }

  // Bind UI Events
  function bindEvents() {
    $$(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        syncModeButtons();
        renderAll();
      });
    });

    $$("#positionTabs .pos-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.positionFilter = tab.dataset.pos;
        $$("#positionTabs .pos-tab").forEach((t) => t.classList.toggle("active", t === tab));
        renderStatsExplorer();
      });
    });

    $("#playerSearchInput").addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderStatsExplorer();
    });

    $("#sortSelect").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderStatsExplorer();
    });

    $$(".view-toggle .view-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.viewType = btn.dataset.view;
        $$(".view-toggle .view-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderStatsExplorer();
      });
    });

    // Drawer events
    $("#closeDrawerBtn").addEventListener("click", closePlayerDrawer);
    $("#playerDrawerBackdrop").addEventListener("click", (e) => {
      if (e.target === $("#playerDrawerBackdrop")) closePlayerDrawer();
    });

    // Compare Modal
    $("#openCompareBtn").addEventListener("click", () => {
      renderCompareModal();
      $("#compareModalBackdrop").classList.add("open");
      $("#compareModalBackdrop").setAttribute("aria-hidden", "false");
    });
    $("#closeCompareBtn").addEventListener("click", () => {
      $("#compareModalBackdrop").classList.remove("open");
      $("#compareModalBackdrop").setAttribute("aria-hidden", "true");
    });
    $("#compareModalBackdrop").addEventListener("click", (e) => {
      if (e.target === $("#compareModalBackdrop")) {
        $("#compareModalBackdrop").classList.remove("open");
      }
    });

    // Update Modal
    const closeUpdateModal = () => {
      $("#updateModalBackdrop").classList.remove("open");
      $("#updateModalBackdrop").setAttribute("aria-hidden", "true");
    };

    $("#openUpdateBtn").addEventListener("click", () => {
      populateUpdateForm();
      $("#updateModalBackdrop").classList.add("open");
      $("#updateModalBackdrop").setAttribute("aria-hidden", "false");
    });
    $("#closeUpdateBtn").addEventListener("click", closeUpdateModal);
    $("#cancelUpdateBtn").addEventListener("click", closeUpdateModal);
    $("#updateModalBackdrop").addEventListener("click", (e) => {
      if (e.target === $("#updateModalBackdrop")) closeUpdateModal();
    });

    $("#quickUpdateForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const mId = $("#updMatchSelect").value;
      const pid = $("#updPlayerSelect").value;
      const m = DATA.matches.find((item) => item.id === mId);
      if (!m || !m.playerStats[pid]) return;

      const st = m.playerStats[pid];
      st.rating = Math.min(10, Math.max(1, parseFloat($("#updRating").value) || st.rating));
      st.goals = Math.max(0, parseInt($("#updGoals").value, 10) || 0);
      st.assists = Math.max(0, parseInt($("#updAssists").value, 10) || 0);
      st.keyPasses = Math.max(0, parseInt($("#updKeyPasses").value, 10) || 0);
      st.tackles = Math.max(0, parseInt($("#updTackles").value, 10) || 0);
      st.passAccuracy = Math.min(100, Math.max(0, parseInt($("#updPassAcc").value, 10) || 0));
      st.note = $("#updNote").value.trim() || st.note;

      // Recalculate MOTM for that match
      const bestEntry = Object.entries(m.playerStats).sort((a, b) => b[1].rating - a[1].rating)[0];
      if (bestEntry) m.motmId = bestEntry[0];

      state.selectedMatchId = mId;
      state.mode = "match";
      syncModeButtons();
      closeUpdateModal();
      renderAll();

      const p = playerMap.get(pid);
      showToast(`Updated stats for ${p.name} (${st.rating.toFixed(1)} rating)!`);
    });

    // Escape closes active overlays
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closePlayerDrawer();
        $("#compareModalBackdrop").classList.remove("open");
        closeUpdateModal();
      }
    });
  }

  bindEvents();
  renderAll();
})();
