
// ============================================================
// LAST 10 MATCHES — EVENT MULTI-SELECT
// ============================================================

// GLOBAL STATE
let L5_VIEW = "overall";
let L5_MODE = "hp";
let L5_MAP = "";
let L5_EVENTS = new Set();

// ============================================================
// EVENT FILTER
// ============================================================

function l5EventName(match) {
    return String(match.event || "").trim();
}

function l5EventMatches(matches) {
    return matches.filter(m =>
        L5_EVENTS.has(l5EventName(m))
    );
}

function setupL5Events(matches, teams, modeMaps) {

    const dropdown = document.getElementById("l5-event");
    const summary = document.getElementById("l5-event-summary");
    const all = document.getElementById("l5-event-all");
    const options = document.getElementById("l5-event-options");

    const events = [
        ...new Set(matches.map(l5EventName))
    ].sort((a, b) => a.localeCompare(b));

    L5_EVENTS = new Set(events);

    const checks = events.map(event => {

        const label = document.createElement("label");
        const check = document.createElement("input");

        check.type = "checkbox";
        check.value = event;
        check.checked = true;

        label.append(
            check,
            document.createTextNode(event || "Unassigned Event")
        );

        options.appendChild(label);

        check.addEventListener("change", refresh);

        return check;
    });

    function updateSummary() {

        const count = L5_EVENTS.size;

        all.checked =
            count > 0 && count === checks.length;

        all.indeterminate =
            count > 0 && count < checks.length;

        summary.textContent =
            count === 0
                ? "No Events Selected"
                : count === checks.length
                    ? "All Events"
                    : `${count} Event${count === 1 ? "" : "s"} Selected`;
    }

    function refresh() {

        L5_EVENTS = new Set(
            checks
                .filter(c => c.checked)
                .map(c => c.value)
        );

        updateSummary();

        if (L5_VIEW === "vs") {
            loadL5Opponents(matches, teams);
        }

        if (
            document.getElementById("l5-output")
                .innerHTML.trim()
        ) {
            runLast5(matches, teams, modeMaps);
        }
    }

    all.addEventListener("change", () => {

        checks.forEach(c => {
            c.checked = all.checked;
        });

        refresh();
    });

    document.addEventListener("click", e => {

        if (!dropdown.contains(e.target)) {
            dropdown.open = false;
        }
    });

    dropdown.addEventListener("keydown", e => {

        if (e.key === "Escape") {
            dropdown.open = false;
            summary.focus();
        }
    });

    updateSummary();
}

// ============================================================
// DATE FORMATTER
// ============================================================

function formatMatchDate(dateStr) {

    if (!dateStr) return "—";

    const d = new Date(dateStr + "T00:00:00");

    return isNaN(d)
        ? "—"
        : d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric"
        });
}

// ============================================================
// DURATION FORMATTER
// ============================================================

function formatDuration(sec) {

    if (sec == null || isNaN(sec)) return "—";

    const m = Math.floor(sec / 60);
    const s = sec % 60;

    return `${m}:${String(s).padStart(2, "0")}`;
}

// ============================================================
// BUILD TAB
// ============================================================

function buildLast5Tabs(matches, teams, modeMaps) {

    const ACTIVE_TEAMS = Object.keys(teams)
        .filter(t => teams[t].active);

    const firstTeam = ACTIVE_TEAMS[0];

    const root = document.getElementById("tab-last5");

    root.innerHTML = `
        <div class="last5-container">

            <h2 class="bp-title">LAST 10 MATCHES</h2>

            <div class="bp-view-toggle">

                <button id="l5-view-overall"
                    class="bp-toggle-btn active">
                    Overall Last 10
                </button>

                <button id="l5-view-vs"
                    class="bp-toggle-btn">
                    Last 10 VS
                </button>

            </div>

            <!-- EVENT FILTER -->

            <div class="l5-event-filter">

                <label class="bp-label">Events:</label>

                <details id="l5-event"
                         class="l5-event-dropdown">

                    <summary id="l5-event-summary">
                        All Events
                    </summary>

                    <div class="l5-event-panel">

                        <label>
                            <input type="checkbox"
                                   id="l5-event-all"
                                   checked>
                            Select All
                        </label>

                        <div id="l5-event-options"></div>

                    </div>

                </details>

            </div>
    

            <label class="bp-label" style="margin-top:12px;">
                Game Modes:
            </label>

            <div class="bp-mode-toggle" id="l5-mode-row">

                <button id="l5-hp"
                    class="bp-toggle-btn active">
                    Hardpoint
                </button>

                <button id="l5-snd"
                    class="bp-toggle-btn">
                    Search &amp; Destroy
                </button>

                <button id="l5-hijack"
                    class="bp-toggle-btn">
                    Hijack
                </button>

            </div>


            <!-- MAP SELECTION -->

            <label class="bp-label" style="margin-top:14px;">
                Maps:
            </label>

            <div id="l5-map-container">

                <div id="l5-map-wrapper"></div>

            </div>

            <div id="l5-filter-panel"></div>

            <!-- BASELINES -->

            <div class="l5-baseline-row">

                <label>Baselines:</label>

                <div class="baseline-inline">
                    <span id="base-name-p1"></span>
                    <input id="base-p1" type="number">
                </div>

                <div class="baseline-inline">
                    <span id="base-name-p2"></span>
                    <input id="base-p2" type="number">
                </div>

                <div class="baseline-inline">
                    <span id="base-name-p3"></span>
                    <input id="base-p3" type="number">
                </div>

                <div class="baseline-inline">
                    <span id="base-name-p4"></span>
                    <input id="base-p4" type="number">
                </div>

            </div>

            <button id="l5-run" class="bp-run-btn">
                RUN
            </button>

            <div id="l5-output"></div>

        </div>
    `;

    setupL5Events(matches, teams, modeMaps);

    setupLast5Listeners(teams, matches, modeMaps);

    renderLast5Filters(teams, matches, modeMaps);

    renderLast5MapToggles(modeMaps, matches, teams);

    updateBaselineNames(teams, firstTeam);
}

// ============================================================
// EVENT SETUP
// ============================================================

function setupLast5Listeners(teams, matches, modeMaps) {

    document.getElementById("l5-view-overall").onclick = () => {

        L5_VIEW = "overall";

        swapLast5ViewButtons();

        renderLast5Filters(teams, matches, modeMaps);
    };

    document.getElementById("l5-view-vs").onclick = () => {

        L5_VIEW = "vs";

        swapLast5ViewButtons();

        renderLast5Filters(teams, matches, modeMaps);
    };

    // HARDPOINT / SEARCH & DESTROY / HIJACK

    ["hp", "snd", "hijack"].forEach(mode => {

        document.getElementById("l5-" + mode).onclick = () => {

            L5_MODE = mode;
            L5_MAP = "";

            swapLast5ModeButtons();

            renderLast5MapToggles(modeMaps, matches, teams);

            renderLast5Filters(teams, matches, modeMaps);
        };
    });

    document.getElementById("l5-run").onclick = () =>
        runLast5(matches, teams, modeMaps);
}

// ============================================================
// VIEW BUTTONS
// ============================================================

function swapLast5ViewButtons() {

    document.getElementById("l5-view-overall")
        .classList.toggle("active", L5_VIEW === "overall");

    document.getElementById("l5-view-vs")
        .classList.toggle("active", L5_VIEW === "vs");
}

// ============================================================
// MODE BUTTONS
// ============================================================

function swapLast5ModeButtons() {

    document.getElementById("l5-hp")
        .classList.toggle("active", L5_MODE === "hp");

    document.getElementById("l5-snd")
        .classList.toggle("active", L5_MODE === "snd");

    document.getElementById("l5-hijack")
        .classList.toggle("active", L5_MODE === "hijack");
}

// ============================================================
// BASELINE PLAYER NAMES
// ============================================================

function updateBaselineNames(teams, team) {

    const players = teams[team]?.players || [];

    document.getElementById("base-name-p1").textContent =
        players[0] || "P1";

    document.getElementById("base-name-p2").textContent =
        players[1] || "P2";

    document.getElementById("base-name-p3").textContent =
        players[2] || "P3";

    document.getElementById("base-name-p4").textContent =
        players[3] || "P4";
}

// ============================================================
// MAP TOGGLES
// ============================================================

function renderLast5MapToggles(modeMaps, matches, teams) {

    const wrapper = document.getElementById("l5-map-wrapper");

    let html = `<div class="gm-map-grid">`;

    (modeMaps[L5_MODE] || []).forEach(mapName => {

        const clean = mapName
            .trim()
            .replace(/\s+/g, "")
            .replace(/[^a-zA-Z0-9]/g, "")
            .toLowerCase();

        const active =
            L5_MAP === mapName ? "active" : "";

        html += `

            <div class="gm-map-card ${active}"
                 data-map="${mapName}">

                <img class="gm-map-thumb"
                     src="maps/${clean}.webp"
                     onerror="this.onerror=null;this.src='maps/${clean}.png'">

                <div class="gm-map-name">
                    ${mapName}
                </div>

            </div>
        `;
    });

    html += `</div>`;

    wrapper.innerHTML = html;

    document.querySelectorAll(
        "#l5-map-wrapper .gm-map-card"
    ).forEach(card => {

        card.onclick = () => {

            const clicked = card.dataset.map;

            // Clicking the selected map again
            // removes the map filter.

            if (L5_MAP === clicked) {

                L5_MAP = "";

                document.querySelectorAll(
                    "#l5-map-wrapper .gm-map-card"
                ).forEach(c => c.classList.remove("active"));

                if (L5_VIEW === "vs") {
                    loadL5Opponents(matches, teams);
                }

                return;
            }

            L5_MAP = clicked;

            document.querySelectorAll(
                "#l5-map-wrapper .gm-map-card"
            ).forEach(c => c.classList.remove("active"));

            card.classList.add("active");

            if (L5_VIEW === "vs") {
                loadL5Opponents(matches, teams);
            }
        };
    });
}

// ============================================================
// FILTERS
// ============================================================

function renderLast5Filters(teams, matches, modeMaps) {

    const root = document.getElementById("l5-filter-panel");

    const ACTIVE_TEAMS = Object.keys(teams)
        .filter(t => teams[t].active);

    const teamsHtml = ACTIVE_TEAMS
        .map(t =>
            `<option value="${t}">${cap(teams[t].name)}</option>`
        )
        .join("");

    const firstTeam = ACTIVE_TEAMS[0];

    const playersHtml = (teams[firstTeam]?.players || [])
        .map(p =>
            `<option value="${p}">${cap(p)}</option>`
        )
        .join("");

    // ========================================================
    // OVERALL LAST 10
    // ========================================================

    if (L5_VIEW === "overall") {

        root.innerHTML = `

            <div class="l5-filter-row">

                <label>Team:</label>

                <select id="l5-team">
                    ${teamsHtml}
                </select>

                <label>Players:</label>

                <select id="l5-player">

                    <option value="all">
                        All Players
                    </option>

                    ${playersHtml}

                </select>

            </div>
        `;
    }

    // ========================================================
    // LAST 10 VS OPPONENT
    // ========================================================

    if (L5_VIEW === "vs") {

        root.innerHTML = `

            <div class="l5-filter-row">

                <label>Team:</label>

                <select id="l5-team">
                    ${teamsHtml}
                </select>

                <label>Players:</label>

                <select id="l5-player">

                    <option value="all">
                        All Players
                    </option>

                    ${playersHtml}

                </select>

                <label>Opponent:</label>

                <select id="l5-opponent"></select>

            </div>
        `;
    }

    // ========================================================
    // TEAM CHANGE
    // ========================================================

    document.getElementById("l5-team").onchange = e => {

        const team = e.target.value;

        document.getElementById("l5-player").innerHTML =

            `<option value="all">All Players</option>` +

            (teams[team]?.players || [])
                .map(p =>
                    `<option value="${p}">${cap(p)}</option>`
                )
                .join("");

        updateBaselineNames(teams, team);

        if (L5_VIEW === "vs") {
            loadL5Opponents(matches, teams);
        }
    };

    if (L5_VIEW === "vs") {
        loadL5Opponents(matches, teams);
    }
}

// ============================================================
// VS OPPONENTS
// ============================================================

function loadL5Opponents(matches, teams) {

    const oppSelect = document.getElementById("l5-opponent");

    const teamSel = document.getElementById("l5-team");

    if (!oppSelect || !teamSel) return;

    const team = teamSel.value;

    const previousOpponent = oppSelect.value;

    oppSelect.innerHTML = "";

    const seen = new Set();

    // Only use matches from selected events.

    l5EventMatches(matches).forEach(m => {

        if (
            m.team === team &&
            m.mode === L5_MODE &&
            (L5_MAP === "" || m.map === L5_MAP)
        ) {

            const oppKey = m.opponent?.trim();

            if (
                oppKey &&
                teams[oppKey]?.active &&
                !seen.has(oppKey)
            ) {

                seen.add(oppKey);

                oppSelect.innerHTML += `

                    <option value="${oppKey}">
                        ${cap(teams[oppKey].name)}
                    </option>
                `;
            }
        }
    });

    // Preserve the selected opponent when possible.

    if (seen.has(previousOpponent)) {
        oppSelect.value = previousOpponent;
    }

    if (seen.size === 0) {

        oppSelect.innerHTML = `

            <option value="">
                No active opponents
            </option>
        `;
    }
}

// ============================================================
// RUN LAST 10
// ============================================================

function runLast5(matches, teams, modeMaps) {

    const out = document.getElementById("l5-output");

    out.innerHTML = "";

    // ========================================================
    // VALIDATE EVENTS
    // ========================================================

    if (!L5_EVENTS.size) {

        out.innerHTML = `

            <div class="noData">
                Select at least one event.
            </div>
        `;

        return;
    }

    const team =
        document.getElementById("l5-team")?.value;

    const selectedPlayer =
        document.getElementById("l5-player")?.value;

    if (!team || !teams[team]) return;

    const playersToShow = selectedPlayer === "all"

        ? (teams[team]?.players || [])

        : [selectedPlayer];

    // ========================================================
    // MODE SCALES
    // ========================================================

    const MODE_MAX = {
        hp: 50,
        snd: 12,
        hijack: 40
    };

    const scaleMax = MODE_MAX[L5_MODE] || 50;

    let fullHTML = "";

    // ========================================================
    // PLAYER LOOP
    // ========================================================

    playersToShow.forEach(playerName => {

        const playerList = teams[team].players || [];

        // ====================================================
        // BASELINE VALUES
        // ====================================================

        const baselineMap = {

            [playerList[0]]: Number(
                document.getElementById("base-p1")?.value
            ) || 0,

            [playerList[1]]: Number(
                document.getElementById("base-p2")?.value
            ) || 0,

            [playerList[2]]: Number(
                document.getElementById("base-p3")?.value
            ) || 0,

            [playerList[3]]: Number(
                document.getElementById("base-p4")?.value
            ) || 0
        };

        const baseline = baselineMap[playerName] || 0;

        const baselineHeight =
            Math.round((baseline / scaleMax) * 160) - 1;

        // ====================================================
        // FILTER MATCHES BY EVENT, TEAM, PLAYER AND MODE
        // ====================================================

        let filtered = l5EventMatches(matches).filter(m =>

            m.team === team &&
            m.player === playerName &&
            m.mode === L5_MODE
        );

        // MAP FILTER

        if (L5_MAP !== "") {

            filtered = filtered.filter(m =>
                m.map === L5_MAP
            );
        }

        // OPPONENT FILTER

        if (L5_VIEW === "vs") {

            const opp =
                document.getElementById("l5-opponent")?.value;

            filtered = filtered.filter(m =>
                m.opponent === opp
            );
        }

        // ====================================================
        // GET LAST 10 MATCHES AFTER ALL FILTERS
        // ====================================================

        const last10 = filtered

            .sort((a, b) => b.matchID - a.matchID)

            .slice(0, 10)

            .reverse();

        // ====================================================
        // NO DATA
        // ====================================================

        if (last10.length === 0) {

            fullHTML += `

                <div class="noData">
                    No matches found.
                </div>
            `;

            return;
        }

        // ====================================================
        // PLAYER IMAGE
        // ====================================================

        const imgPath = `players/${playerName}.webp`;

        const playerImageHTML = `

            <div class="l10-player-big">

                <img src="${imgPath}"
                     onerror="this.onerror=null;this.src='players/${playerName}.png'">

            </div>
        `;

        // ====================================================
        // CHART STRUCTURE
        // ====================================================

        let barsHTML = `

            <div class="l10-player-block">

                <h3 class="mapHeader">

                    ${teams[team].name} —
                    ${playerName} (Last 10)

                </h3>

                <div class="l10-chart-container">

                    ${playerImageHTML}

                    <div class="l10-chart-content">

                        <div class="l10-chart">

                            <div class="l10-bars">

                                <div class="l10-baseline"
                                     style="bottom:${baselineHeight}px;">
                                </div>
        `;

        // ====================================================
        // MATCH BARS
        // ====================================================

        last10.forEach(m => {

            const height =
                (m.kills / scaleMax) * 160;

            let barColor = "#888";

            if (baseline > 0) {

                if (m.kills > baseline) {

                    barColor = "#2ecc71";

                } else if (m.kills < baseline) {

                    barColor = "#e74c3c";

                } else {

                    barColor = "#888";
                }
            }

            barsHTML += `

                <div class="l10-bar-slot">

                    <div class="l10-bar"
                         style="
                            height:${height}px;
                            background:${barColor};
                         ">
                    </div>

                </div>
            `;
        });

        barsHTML += `

                            </div>

                            <div class="l10-info">
        `;

        // ====================================================
        // MATCH INFORMATION
        // ====================================================

        last10.forEach(m => {

            const kd = m.deaths > 0

                ? (m.kills / m.deaths).toFixed(2)

                : m.kills.toFixed(2);

            const oppName =
                teams[m.opponent]?.name ?? m.opponent;

            const damage = m.damage ?? "—";

            let timeDisplay;
            let timeLabel;

            // SEARCH & DESTROY

            if (L5_MODE === "snd") {

                timeDisplay = m.duration ?? "—";

                timeLabel = "Rounds";

            } else {

                // HARDPOINT / HIJACK

                timeDisplay = m.durationSec != null

                    ? formatDuration(m.durationSec)

                    : "—";

                timeLabel = "Time";
            }

            // MATCH SCORE

            const scoreHTML =

                m.teamScore != null &&
                m.oppScore != null

                    ? `${m.teamScore} - ${m.oppScore}`

                    : "—";

            // MATCH DATE

            const matchDate = formatMatchDate(m.date);

            // MATCH INFORMATION SLOT

            barsHTML += `

                <div class="l10-info-slot">

                    <div class="l10-kills">

                        ${m.kills} / ${m.deaths}

                    </div>

                    <div class="l10-kd">

                        ${kd} KD

                    </div>

                    <div class="l10-damage">

                        DMG: ${damage}

                    </div>

                    <div class="l10-score">

                        Score: ${scoreHTML}

                    </div>

                    <div class="l10-time">

                        ${timeLabel}: ${timeDisplay}

                    </div>

                    <div class="l10-opp">

                        vs ${oppName}

                    </div>

                    <div class="l10-date">

                        ${matchDate}

                    </div>

                </div>
            `;
        });

        // ====================================================
        // CLOSE CHART
        // ====================================================

        barsHTML += `

                            </div>

                        </div>

                    </div>

                </div>

            </div>
        `;

        fullHTML += barsHTML;
    });

    // ========================================================
    // DISPLAY RESULTS
    // ========================================================

    out.innerHTML = fullHTML;
}
