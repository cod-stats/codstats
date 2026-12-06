// ============================================================
// MAP VETOS — EVENTS + PICK/BAN + WIN RATES
// ============================================================

function vetoNorm(value) {
    return String(value ?? "").toLowerCase().trim();
}

function vetoEventName(record) {
    return String(record.event || "").trim();
}

function vetoEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ============================================================
// NORMALIZE VETO HISTORY
// ============================================================

function normalizeVetoHistory(mapVetos) {

    if (Array.isArray(mapVetos)) {
        return mapVetos.filter(record =>
            record && typeof record === "object"
        );
    }

    const history = [];

    Object.entries(mapVetos || {}).forEach(([key, records]) => {

        if (!Array.isArray(records)) return;

        const [teamA, teamB] = key.split(":");

        records.forEach(record => {

            if (!record || typeof record !== "object")
                return;

            history.push({
                ...record,
                teamA: record.teamA || teamA,
                teamB: record.teamB || teamB,
                event: record.event || "",
                date: record.date || "",
                format: record.format || "BO5"
            });
        });
    });

    return history;
}

// ============================================================
// BUILD VETO STATS
// ============================================================

function buildVetoStats(mapVetos) {

    const stats = Object.create(null);

    const history = normalizeVetoHistory(mapVetos);

    function addStat(team, mode, map, action) {

        team = vetoNorm(team);
        mode = vetoNorm(mode);
        map = vetoNorm(map);

        if (!team || !mode || !map) return;

        if (!stats[team]) {
            stats[team] = Object.create(null);
        }

        if (!stats[team][mode]) {
            stats[team][mode] = Object.create(null);
        }

        if (!stats[team][mode][map]) {

            stats[team][mode][map] = {
                pick: 0,
                ban: 0,
                remaining: 0
            };
        }

        stats[team][mode][map][action]++;
    }

    history.forEach(record => {

        ["hp", "snd", "hijack"].forEach(mode => {

            const vetos = record[mode];

            if (!Array.isArray(vetos)) return;

            vetos.forEach(veto => {

                if (!veto) return;

                const team = vetoNorm(veto.team);
                const map = veto.map;

                const action = vetoNorm(
                    veto.action || veto.type
                );

                if (!map) return;

                // NORMAL PICKS AND BANS

                if (
                    action === "pick" ||
                    action === "ban"
                ) {

                    addStat(
                        team,
                        mode,
                        map,
                        action
                    );
                }

                // HIJACK REMAINING MAP
                // COUNT FOR BOTH TEAMS

                else if (
                    mode === "hijack" &&
                    action === "remaining"
                ) {

                    const participants = new Set([
                        vetoNorm(record.teamA),
                        vetoNorm(record.teamB)
                    ]);

                    participants.forEach(participant => {

                        addStat(
                            participant,
                            mode,
                            map,
                            "remaining"
                        );
                    });
                }
            });
        });
    });

    return stats;
}

// ============================================================
// BUILD OVERALL WIN RATES
// ============================================================

function buildOverallWinRates(matches) {

    const stats = Object.create(null);
    const counted = new Set();

    matches.forEach(m => {

        const team = vetoNorm(m.team);
        const mode = vetoNorm(m.mode);
        const map = vetoNorm(m.map);

        if (!team || !mode || !map) return;

        if (m.matchID == null) return;

        const key = `${m.matchID}_${team}`;

        if (counted.has(key)) return;

        counted.add(key);

        if (!stats[team]) {
            stats[team] = Object.create(null);
        }

        if (!stats[team][mode]) {
            stats[team][mode] = Object.create(null);
        }

        if (!stats[team][mode][map]) {

            stats[team][mode][map] = {
                wins: 0,
                losses: 0
            };
        }

        if (
            Number(m.teamScore) >
            Number(m.oppScore)
        ) {

            stats[team][mode][map].wins++;

        } else {

            stats[team][mode][map].losses++;
        }
    });

    Object.values(stats).forEach(team => {

        Object.values(team).forEach(mode => {

            Object.values(mode).forEach(map => {

                const total =
                    map.wins + map.losses;

                map.winRate = total
                    ? Math.round(
                        (map.wins / total) * 100
                    )
                    : null;

                map.WL =
                    `${map.wins} - ${map.losses}`;
            });
        });
    });

    return stats;
}

// ============================================================
// MAP VETOS UI
// ============================================================

function loadVetos(
    mapVetos,
    teams,
    matches,
    modeMaps
) {

    const root = document.getElementById("tab-vetos");

    if (!root) return;

    const history = normalizeVetoHistory(mapVetos);

    matches = Array.isArray(matches)
        ? matches
        : [];

    let vetoStats = {};
    let winRates = {};

    let currentMode = "hp";

    // ========================================================
    // BUILD UI
    // ========================================================

    root.innerHTML = `

        <div id="vetos-number">

            <div class="vetos-selectors">

                <div class="vetos-select">
                    <label>Team A</label>
                    <select id="teamA-number"></select>
                </div>

                <div class="vetos-select">
                    <label>Team B</label>
                    <select id="teamB-number"></select>
                </div>

            </div>

            <div class="vetos-mode-toggles">

                <button data-mode="hp" class="active">
                    HP
                </button>

                <button data-mode="snd">
                    SND
                </button>

                <button data-mode="hijack">
                    HIJACK
                </button>

            </div>

            <div class="veto-event-filter">

                <label class="bp-label">
                    Events:
                </label>

                <details
                    id="veto-event"
                    class="veto-event-dropdown"
                >

                    <summary id="veto-event-summary">
                        All Events
                    </summary>

                    <div class="veto-event-panel">

                        <label>
                            <input
                                type="checkbox"
                                id="veto-event-all"
                                checked
                            >
                            Select All
                        </label>

                        <div id="veto-event-options"></div>

                    </div>

                </details>

            </div>

            <div id="vetos-number-output"></div>

        </div>
    `;

    const teamASelect = root.querySelector(
        "#teamA-number"
    );

    const teamBSelect = root.querySelector(
        "#teamB-number"
    );

    const output = root.querySelector(
        "#vetos-number-output"
    );

    const modeButtons = root.querySelectorAll(
        ".vetos-mode-toggles button"
    );

    // ========================================================
    // ACTIVE TEAMS
    // ========================================================

    const ACTIVE_TEAMS = Object.entries(teams || {})
        .filter(([key, team]) => team.active === true);

    ACTIVE_TEAMS.forEach(([key, team]) => {

        const k = vetoNorm(key);

        teamASelect.add(
            new Option(team.name || key, k)
        );

        teamBSelect.add(
            new Option(team.name || key, k)
        );
    });

    // DEFAULT TO TWO DIFFERENT TEAMS

    if (teamBSelect.options.length > 1) {
        teamBSelect.selectedIndex = 1;
    }

    // ========================================================
    // EVENT FILTER
    // ========================================================

    const eventDropdown = root.querySelector(
        "#veto-event"
    );

    const eventSummary = root.querySelector(
        "#veto-event-summary"
    );

    const eventAll = root.querySelector(
        "#veto-event-all"
    );

    const eventOptions = root.querySelector(
        "#veto-event-options"
    );

    // ========================================================
    // GET EVENTS ONLY FROM MAPVETOS.JSON
    //
    // DO NOT INCLUDE EVENTS FROM MATCHES.JSON
    // ========================================================

    const events = [
        ...new Set(
            history.map(vetoEventName)
        )
    ].sort((a, b) => a.localeCompare(b));

    let selectedEvents = new Set(events);

    const eventChecks = [];

    // ========================================================
    // BUILD EVENT CHECKBOXES
    // ========================================================

    events.forEach(event => {

        const label = document.createElement("label");

        const check = document.createElement("input");

        check.type = "checkbox";
        check.value = event;
        check.checked = true;

        label.append(
            check,
            document.createTextNode(
                event || "Unassigned Event"
            )
        );

        eventOptions.appendChild(label);

        eventChecks.push(check);

        check.addEventListener(
            "change",
            refreshEvents
        );
    });

    // ========================================================
    // UPDATE EVENT SUMMARY
    // ========================================================

    function updateEventSummary() {

        const count = selectedEvents.size;

        eventAll.checked =
            count > 0 &&
            count === eventChecks.length;

        eventAll.indeterminate =
            count > 0 &&
            count < eventChecks.length;

        if (count === 0) {

            eventSummary.textContent =
                "No Events Selected";

        } else if (
            count === eventChecks.length
        ) {

            eventSummary.textContent =
                "All Events";

        } else {

            eventSummary.textContent =
                `${count} Event${count === 1 ? "" : "s"} Selected`;
        }
    }

    // ========================================================
    // APPLY EVENT FILTER
    // ========================================================

    function applyEventFilter() {

        // FILTER VETO HISTORY

        const filteredVetos = history.filter(record =>
            selectedEvents.has(
                vetoEventName(record)
            )
        );

        // FILTER MATCHES FOR WIN RATE CALCULATIONS

        const filteredMatches = matches.filter(match =>
            selectedEvents.has(
                vetoEventName(match)
            )
        );

        vetoStats = buildVetoStats(
            filteredVetos
        );

        winRates = buildOverallWinRates(
            filteredMatches
        );
    }

    // ========================================================
    // REFRESH EVENTS
    // ========================================================

    function refreshEvents() {

        selectedEvents = new Set(
            eventChecks
                .filter(check => check.checked)
                .map(check => check.value)
        );

        updateEventSummary();

        applyEventFilter();

        renderMode(currentMode);
    }

    // ========================================================
    // SELECT ALL EVENTS
    // ========================================================

    eventAll.addEventListener("change", () => {

        eventChecks.forEach(check => {

            check.checked = eventAll.checked;
        });

        refreshEvents();
    });

    // ========================================================
    // CLOSE DROPDOWN WHEN CLICKING OUTSIDE
    // ========================================================

    document.addEventListener("click", event => {

        if (!eventDropdown.contains(event.target)) {

            eventDropdown.open = false;
        }
    });

    // ========================================================
    // CLOSE DROPDOWN WITH ESCAPE
    // ========================================================

    eventDropdown.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            eventDropdown.open = false;

            eventSummary.focus();
        }
    });

    // ========================================================
    // FORMAT WIN RATE
    // ========================================================

    function formatWinRate(stats) {

        if (
            !stats ||
            stats.winRate == null
        ) {
            return "—";
        }

        return `${stats.winRate}%`;
    }

    // ========================================================
    // RENDER MODE
    // ========================================================

    function renderMode(mode) {

        currentMode = mode;

        const tA = teamASelect.value;
        const tB = teamBSelect.value;

        // VALIDATE TEAMS

        if (!tA || !tB || tA === tB) {

            output.innerHTML = `
                <p class="noData">
                    Select two different teams.
                </p>
            `;

            return;
        }

        // VALIDATE EVENTS

        if (!selectedEvents.size) {

            output.innerHTML = `
                <p class="noData">
                    ${events.length
                        ? "Select at least one event."
                        : "No veto event data found."}
                </p>
            `;

            return;
        }

        // VALIDATE MAP POOL

        const mapPool = modeMaps?.[mode];

        if (
            !Array.isArray(mapPool) ||
            !mapPool.length
        ) {

            output.innerHTML = `
                <p class="noData">
                    No maps found for this mode.
                </p>
            `;

            return;
        }

        output.innerHTML = "";

        const isHijack = mode === "hijack";

        // ====================================================
        // TEAM HEADER
        // ====================================================

        const header = document.createElement("div");

        header.className = "veto-row header";

        header.innerHTML = `

            <div class="team-column">

                <img
                    src="logos/${vetoEscape(tA)}.png"
                    class="team-logo"
                    onerror="this.onerror=null;this.src='logos/${vetoEscape(tA)}.webp'"
                >

                <span>
                    ${vetoEscape(teams[tA]?.name || tA)}
                </span>

            </div>

            <div class="map-column">
                MAP
            </div>

            <div class="team-column">

                <img
                    src="logos/${vetoEscape(tB)}.png"
                    class="team-logo"
                    onerror="this.onerror=null;this.src='logos/${vetoEscape(tB)}.webp'"
                >

                <span>
                    ${vetoEscape(teams[tB]?.name || tB)}
                </span>

            </div>
        `;

        output.appendChild(header);

        // ====================================================
        // MAP ROWS
        // ====================================================

        mapPool.forEach(map => {

            const mapKey = vetoNorm(map);

            // TEAM A VETO STATS

            const statsA =
                vetoStats?.[tA]?.[mode]?.[mapKey] ||
                {
                    pick: 0,
                    ban: 0,
                    remaining: 0
                };

            // TEAM B VETO STATS

            const statsB =
                vetoStats?.[tB]?.[mode]?.[mapKey] ||
                {
                    pick: 0,
                    ban: 0,
                    remaining: 0
                };

            // TEAM A WIN RATES

            const sA =
                winRates?.[tA]?.[mode]?.[mapKey] ||
                {
                    WL: "0 - 0",
                    winRate: null
                };

            // TEAM B WIN RATES

            const sB =
                winRates?.[tB]?.[mode]?.[mapKey] ||
                {
                    WL: "0 - 0",
                    winRate: null
                };

            // MAP IMAGE

            const cleanMap = map
                .toLowerCase()
                .replace(/\s+/g, "");

            // HIJACK USES REMAINING
            // HP AND SND USE PICKED

            const label = isHijack
                ? "REMAINING"
                : "PICKED";

            const countA = isHijack
                ? statsA.remaining
                : statsA.pick;

            const countB = isHijack
                ? statsB.remaining
                : statsB.pick;

            const row = document.createElement("div");

            row.className = "veto-row";

            row.innerHTML = `

                <div class="team-column">

                    <div>
                        ${label}: ${countA}
                    </div>

                    <div>
                        BANNED: ${statsA.ban}
                    </div>

                    <div>
                        W/L: ${sA.WL}
                    </div>

                    <div class="wr">
                        WinRate: ${formatWinRate(sA)}
                    </div>

                </div>

                <div class="map-column">

                    <img
                        src="maps/${vetoEscape(cleanMap)}.webp"
                        class="map-image"
                        onerror="this.onerror=null;this.src='maps/${vetoEscape(cleanMap)}.png'"
                    >

                    <span>
                        ${vetoEscape(map)}
                    </span>

                </div>

                <div class="team-column">

                    <div>
                        ${label}: ${countB}
                    </div>

                    <div>
                        BANNED: ${statsB.ban}
                    </div>

                    <div>
                        W/L: ${sB.WL}
                    </div>

                    <div class="wr">
                        WinRate: ${formatWinRate(sB)}
                    </div>

                </div>
            `;

            output.appendChild(row);
        });
    }

    // ========================================================
    // MODE TOGGLES
    // ========================================================

    modeButtons.forEach(button => {

        button.addEventListener("click", () => {

            modeButtons.forEach(btn => {

                btn.classList.remove("active");
            });

            button.classList.add("active");

            renderMode(button.dataset.mode);
        });
    });

    // ========================================================
    // TEAM DROPDOWNS
    // ========================================================

    teamASelect.addEventListener("change", () => {

        renderMode(currentMode);
    });

    teamBSelect.addEventListener("change", () => {

        renderMode(currentMode);
    });

    // ========================================================
    // INITIALIZE
    // ========================================================

    updateEventSummary();

    applyEventFilter();

    renderMode("hp");

    console.log(
        "%c✔ MAP VETOS INITIALIZED",
        "color: #33ff33; font-size: 14px;"
    );
}