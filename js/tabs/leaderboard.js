// ============================================================
// PLAYER LEADERBOARD
// All Teams / Active Teams + Events + Days + Dynamic Maps
// Dynamic Stats + Pagination + No Duplicate Columns
// Dynamic Game Mode Title
// ============================================================

function initLeaderboard(matches, teams, modeMaps) {

    const PLAYERS_PER_PAGE = 16;
    let currentPage = 1;

    const container = document.getElementById("tab-leaderboard");

    if (!container || !Array.isArray(matches) || !teams || !modeMaps) {
        console.error("Leaderboard: Missing required data.");
        return;
    }

    // ========================================================
    // ACTIVE TEAM CONFIGURATION
    // ========================================================

    const ACTIVE_TEAMS = new Set(
        Object.keys(teams)
            .filter(team => teams[team].active === true)
            .map(team => team.toLowerCase().trim())
    );

    // ========================================================
    // CREATE LEADERBOARD
    // ========================================================

    const existing = document.getElementById("player-leaderboard");

    if (existing) existing.remove();

    const section = document.createElement("div");

    section.id = "player-leaderboard";
    section.className = "leaderboard-section";

    section.innerHTML = `

        <h2>PLAYER LEADERBOARD</h2>

        <div class="leaderboard-filters">

            <details id="lb-event" class="lb-event-dropdown">

                <summary id="lb-event-summary">
                    All Events
                </summary>

                <div class="lb-event-panel">

                    <label>
                        <input type="checkbox"
                               id="lb-event-all" checked>
                        Select All
                    </label>

                    <div id="lb-event-options"></div>

                </div>

            </details>

            <details id="lb-day" class="lb-event-dropdown">

                <summary id="lb-day-summary">
                    All Days
                </summary>

                <div class="lb-event-panel">

                    <label>
                        <input type="checkbox"
                               id="lb-day-all" checked>
                        All Days
                    </label>

                    <div id="lb-day-options"></div>

                </div>

            </details>

            <select id="lb-map">
                <option value="all">All Maps</option>
            </select>

            <select id="lb-mode">
                <option value="all">All Modes</option>
                <option value="hp">Hardpoint</option>
                <option value="snd">Search & Destroy</option>
                <option value="hijack">Hijack</option>
            </select>

            <select id="lb-team-status" aria-label="Team status">
                <option value="active" selected>
                    Active Teams Only
                </option>
                <option value="all">
                    All Teams
                </option>
            </select>

            <select id="lb-stat"></select>

        </div>

        <h3 id="lb-mode-title" class="lb-mode-title">
            ALL GAME MODES
        </h3>

        <div id="lb-results"></div>
    `;

    container.appendChild(section);

    // ========================================================
    // ELEMENT REFERENCES
    // ========================================================

    const mapSelect = section.querySelector("#lb-map");
    const modeSelect = section.querySelector("#lb-mode");
    const statSelect = section.querySelector("#lb-stat");
    const teamStatusSelect = section.querySelector("#lb-team-status");
    const results = section.querySelector("#lb-results");
    const modeTitle = section.querySelector("#lb-mode-title");

    // ========================================================
    // GAME MODE TITLES
    // ========================================================

    const modeTitles = {
        all: "ALL GAME MODES",
        hp: "HARDPOINT",
        snd: "SEARCH & DESTROY",
        hijack: "HIJACK"
    };

    function updateModeTitle() {

        const mode = modeSelect.value;

        modeTitle.textContent =
            modeTitles[mode] || mode.toUpperCase();
    }

    // ========================================================
    // STAT DEFINITIONS
    // ========================================================

    const statDefinitions = [

        {
            key: "totalKills",
            label: "Total Kills"
        },

        {
            key: "avgKills",
            label: "Average Kills"
        },

        {
            key: "totalDeaths",
            label: "Total Deaths"
        },

        {
            key: "avgDeaths",
            label: "Average Deaths"
        },

        {
            key: "avgKD",
            label: "Average K/D"
        },

        {
            key: "totalDamage",
            label: "Total Damage"
        },

        {
            key: "avgDamage",
            label: "Average Damage"
        },

        {
            key: "avgHillTime",
            label: "Average Hill Time",
            modes: ["all", "hp"]
        },

        {
            key: "totalFirstBloods",
            label: "Total First Bloods",
            modes: ["all", "snd"]
        },

        {
            key: "avgFirstBloods",
            label: "Average First Bloods",
            modes: ["all", "snd"]
        }
    ];

    const statLabels = Object.fromEntries(
        statDefinitions.map(stat => [
            stat.key,
            stat.label
        ])
    );

    // ========================================================
    // FILTER HELPERS
    // ========================================================

    const eventKey = m => String(m.event || "").trim();

    const dayKey = m => String(m.date || "").trim();

    // ========================================================
    // DATE FORMATTER
    // ========================================================

    function dayLabel(day) {

        if (!day) return "Unassigned Date";

        const date = new Date(day + "T00:00:00Z");

        if (Number.isNaN(date.getTime())) {
            return day;
        }

        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC"
        });
    }

    // ========================================================
    // EVENT MULTI-SELECT
    // ========================================================

    const eventDropdown = section.querySelector("#lb-event");
    const eventSummary = section.querySelector("#lb-event-summary");
    const eventAll = section.querySelector("#lb-event-all");
    const eventOptions = section.querySelector("#lb-event-options");

    const eventValues = [
        ...new Set(matches.map(eventKey))
    ].sort((a, b) => a.localeCompare(b));

    const eventChecks = [];

    eventValues.forEach(event => {

        const label = document.createElement("label");
        const check = document.createElement("input");

        check.type = "checkbox";
        check.value = event;
        check.checked = true;

        label.append(
            check,
            document.createTextNode(event || "Unassigned Event")
        );

        eventOptions.appendChild(label);
        eventChecks.push(check);

        check.addEventListener("change", refreshEvents);
    });

    function getSelectedEvents() {

        return new Set(
            eventChecks
                .filter(c => c.checked)
                .map(c => c.value)
        );
    }

    function updateEventSummary() {

        const count = getSelectedEvents().size;

        eventAll.checked =
            count > 0 && count === eventChecks.length;

        eventAll.indeterminate =
            count > 0 && count < eventChecks.length;

        if (count === 0) {

            eventSummary.textContent = "No Events Selected";

        } else if (count === eventChecks.length) {

            eventSummary.textContent = "All Events";

        } else {

            eventSummary.textContent =
                `${count} Event${count === 1 ? "" : "s"} Selected`;
        }
    }

    function refreshEvents() {

        updateEventSummary();
        render();
    }

    eventAll.addEventListener("change", () => {

        eventChecks.forEach(check => {
            check.checked = eventAll.checked;
        });

        refreshEvents();
    });

    // ========================================================
    // DAYS MULTI-SELECT
    // ========================================================

    const dayDropdown = section.querySelector("#lb-day");
    const daySummary = section.querySelector("#lb-day-summary");
    const dayAll = section.querySelector("#lb-day-all");
    const dayOptions = section.querySelector("#lb-day-options");

    const dayValues = [
        ...new Set(
            matches.map(dayKey).filter(Boolean)
        )
    ].sort().reverse();

    const dayChecks = [];

    dayValues.forEach(day => {

        const label = document.createElement("label");
        const check = document.createElement("input");

        check.type = "checkbox";
        check.value = day;
        check.checked = false;

        label.append(
            check,
            document.createTextNode(dayLabel(day))
        );

        dayOptions.appendChild(label);
        dayChecks.push(check);

        check.addEventListener("change", refreshDays);
    });

    function getSelectedDays() {

        return new Set(
            dayChecks
                .filter(c => c.checked)
                .map(c => c.value)
        );
    }

    function updateDaySummary() {

        const selectedDays = getSelectedDays();
        const count = selectedDays.size;

        dayAll.checked = count === 0;
        dayAll.indeterminate = false;

        if (count === 0) {

            daySummary.textContent = "All Days";

        } else if (count === 1) {

            const selectedDay = [...selectedDays][0];

            daySummary.textContent = dayLabel(selectedDay);

        } else {

            daySummary.textContent = `${count} Days Selected`;
        }
    }

    function refreshDays() {

        updateDaySummary();
        render();
    }

    dayAll.addEventListener("change", () => {

        dayChecks.forEach(check => {
            check.checked = false;
        });

        refreshDays();
    });

    // ========================================================
    // DROPDOWN BEHAVIOR
    // ========================================================

    const dropdowns = [

        {
            dropdown: eventDropdown,
            summary: eventSummary
        },

        {
            dropdown: dayDropdown,
            summary: daySummary
        }
    ];

    document.addEventListener("click", e => {

        dropdowns.forEach(({ dropdown }) => {

            if (!dropdown.contains(e.target)) {
                dropdown.open = false;
            }
        });
    });

    dropdowns.forEach(({ dropdown, summary }) => {

        dropdown.addEventListener("keydown", e => {

            if (e.key === "Escape") {

                dropdown.open = false;
                summary.focus();
            }
        });
    });

    // ========================================================
    // DYNAMIC MAP DROPDOWN
    // ========================================================

    function updateMapOptions() {

        const mode = modeSelect.value;
        const previousMap = mapSelect.value;

        let availableMaps = [];

        if (mode === "all") {

            availableMaps = Object.values(modeMaps)
                .filter(Array.isArray)
                .flat();

        } else {

            availableMaps = Array.isArray(modeMaps[mode])
                ? modeMaps[mode]
                : [];
        }

        availableMaps = [
            ...new Set(
                availableMaps.filter(map =>
                    typeof map === "string" && map.trim()
                )
            )
        ].sort((a, b) => a.localeCompare(b));

        mapSelect.innerHTML = "";

        mapSelect.add(
            new Option("All Maps", "all")
        );

        availableMaps.forEach(map => {

            mapSelect.add(
                new Option(map, map)
            );
        });

        mapSelect.value = availableMaps.includes(previousMap)
            ? previousMap
            : "all";
    }

    // ========================================================
    // FILTER MATCHES
    // ALL TEAMS / ACTIVE TEAMS
    // ========================================================

    function getFilteredMatches() {

        const selectedEvents = getSelectedEvents();
        const selectedDays = getSelectedDays();

        return matches.filter(m => {

            // TEAM STATUS FILTER

            const teamMatch =
                teamStatusSelect.value === "all" ||
                ACTIVE_TEAMS.has(
                    String(m.team || "").toLowerCase().trim()
                );

            // EVENT FILTER

            const eventMatch =
                selectedEvents.has(eventKey(m));

            // DAY FILTER

            const dayMatch =
                selectedDays.size === 0 ||
                selectedDays.has(dayKey(m));

            // MAP FILTER

            const mapMatch =
                mapSelect.value === "all" ||
                m.map === mapSelect.value;

            // GAME MODE FILTER

            const modeMatch =
                modeSelect.value === "all" ||
                m.mode === modeSelect.value;

            return (
                teamMatch &&
                eventMatch &&
                dayMatch &&
                mapMatch &&
                modeMatch
            );
        });
    }

    // ========================================================
    // CALCULATE PLAYER STATISTICS
    // ========================================================

    function calculatePlayers(filteredMatches) {

        const players = Object.create(null);

        filteredMatches.forEach(m => {

            if (!m.player) return;

            const name = m.player;

            if (!players[name]) {

                players[name] = {

                    player: name,

                    matches: 0,

                    totalKills: 0,
                    totalDeaths: 0,
                    totalDamage: 0,

                    totalHillTime: 0,
                    hillMatches: 0,

                    totalFirstBloods: 0,
                    sndMatches: 0
                };
            }

            const p = players[name];

            p.matches++;

            p.totalKills += Number(m.kills) || 0;
            p.totalDeaths += Number(m.deaths) || 0;
            p.totalDamage += Number(m.damage) || 0;

            // HARDPOINT

            if (m.mode === "hp") {

                p.totalHillTime += Number(m.hillTime) || 0;
                p.hillMatches++;
            }

            // SEARCH & DESTROY

            if (m.mode === "snd") {

                p.totalFirstBloods += Number(m.firstBloods) || 0;
                p.sndMatches++;
            }
        });

        // CALCULATE AVERAGES

        return Object.values(players).map(p => {

            const avgKD = p.totalDeaths > 0
                ? p.totalKills / p.totalDeaths
                : p.totalKills;

            return {

                ...p,

                avgKills:
                    p.totalKills / p.matches,

                avgDeaths:
                    p.totalDeaths / p.matches,

                avgKD,

                avgDamage:
                    p.totalDamage / p.matches,

                avgHillTime:
                    p.hillMatches > 0
                        ? p.totalHillTime / p.hillMatches
                        : 0,

                avgFirstBloods:
                    p.sndMatches > 0
                        ? p.totalFirstBloods / p.sndMatches
                        : 0
            };
        });
    }

    // ========================================================
    // DYNAMIC STATISTIC DROPDOWN
    // ========================================================

    function updateStatOptions() {

        const mode = modeSelect.value;
        const previousStat = statSelect.value;

        const availableStats = statDefinitions.filter(stat => {

            return !stat.modes ||
                stat.modes.includes(mode);
        });

        statSelect.innerHTML = "";

        availableStats.forEach(stat => {

            statSelect.add(
                new Option(stat.label, stat.key)
            );
        });

        const previousAvailable = availableStats.some(stat => {

            return stat.key === previousStat;
        });

        statSelect.value = previousAvailable
            ? previousStat
            : "totalKills";
    }

    // ========================================================
    // SORT PLAYERS + TIEBREAKERS
    // ========================================================

    function sortPlayers(players, stat) {

        const ascending =
            stat === "totalDeaths" ||
            stat === "avgDeaths";

        players.sort((a, b) => {

            // PRIMARY SELECTED STATISTIC

            const difference = ascending
                ? a[stat] - b[stat]
                : b[stat] - a[stat];

            return (
                difference ||

                // TIEBREAKER 1: Higher Average Kills

                (b.avgKills - a.avgKills) ||

                // TIEBREAKER 2: Higher Average Damage

                (b.avgDamage - a.avgDamage) ||

                // TIEBREAKER 3: Higher K/D

                (b.avgKD - a.avgKD) ||

                // FINAL TIEBREAKER: Alphabetical

                a.player.localeCompare(b.player)
            );
        });

        return players;
    }

    // ========================================================
    // FORMAT STATISTICS
    // ========================================================

    function formatStat(value) {

        return Number(value).toFixed(2);
    }

    function formatPlayerStat(player, stat) {

        // NO HARDPOINT STATISTICS

        if (stat === "avgHillTime" && !player.hillMatches) {

            return "-";
        }

        // NO SEARCH & DESTROY STATISTICS

        if (
            (stat === "totalFirstBloods" ||
             stat === "avgFirstBloods") &&
            !player.sndMatches
        ) {

            return "-";
        }

        // DISPLAY TOTALS AS WHOLE NUMBERS

        const totalStats = [
            "totalKills",
            "totalDeaths",
            "totalDamage",
            "totalFirstBloods"
        ];

        if (totalStats.includes(stat)) {

            return Number(player[stat]).toLocaleString("en-US");
        }

        // DISPLAY AVERAGES WITH TWO DECIMAL PLACES

        return formatStat(player[stat]);
    }

    // ========================================================
    // BUILD TABLE COLUMNS
    // PREVENT DUPLICATE STATISTIC COLUMNS
    // ========================================================

    function getTableColumns(mode, selectedStat) {

        const columns = [

            {
                key: "totalKills",
                label: "TOTAL KILLS"
            },

            {
                key: "totalDeaths",
                label: "TOTAL DEATHS"
            },

            {
                key: "avgKD",
                label: "K/D"
            },

            {
                key: "totalDamage",
                label: "TOTAL DAMAGE"
            },

            {
                key: "avgDamage",
                label: "AVG DAMAGE"
            }
        ];

        // HARDPOINT STATISTICS

        if (mode === "all" || mode === "hp") {

            columns.push({

                key: "avgHillTime",
                label: "AVG HILL TIME"
            });
        }

        // SEARCH & DESTROY STATISTICS

        if (mode === "all" || mode === "snd") {

            columns.push(

                {
                    key: "totalFirstBloods",
                    label: "TOTAL FIRST BLOODS"
                },

                {
                    key: "avgFirstBloods",
                    label: "AVG FIRST BLOODS"
                }
            );
        }

        // REMOVE SELECTED STATISTIC FROM NORMAL COLUMNS

        return columns.filter(column => {

            return column.key !== selectedStat;
        });
    }

    // ========================================================
    // RENDER LEADERBOARD
    // ========================================================

    function render(resetPage = true) {

        if (resetPage) {
            currentPage = 1;
        }

        const mode = modeSelect.value;

        // UPDATE GAME MODE TITLE

        updateModeTitle();

        const filteredMatches = getFilteredMatches();
        const players = calculatePlayers(filteredMatches);
        const stat = statSelect.value;

        sortPlayers(players, stat);

        // BUILD COLUMNS WITHOUT DUPLICATES

        const tableColumns = getTableColumns(mode, stat);

        // ====================================================
        // NO DATA
        // ====================================================

        if (!players.length) {

            results.innerHTML = `

                <p class="lb-empty">
                    No player data found.
                </p>

            `;

            return;
        }

        // ====================================================
        // PAGINATION
        // ====================================================

        const totalPages = Math.max(
            1,
            Math.ceil(players.length / PLAYERS_PER_PAGE)
        );

        currentPage = Math.max(
            1,
            Math.min(currentPage, totalPages)
        );

        const startIndex =
            (currentPage - 1) * PLAYERS_PER_PAGE;

        const endIndex = Math.min(
            startIndex + PLAYERS_PER_PAGE,
            players.length
        );

        const pagePlayers = players.slice(
            startIndex,
            endIndex
        );

        // ====================================================
        // LEADERBOARD TABLE
        // ====================================================

        results.innerHTML = `

            <div class="leaderboard-table-wrapper">

                <table class="leaderboard-table">

                    <thead>

                        <tr>

                            <th>RANK</th>

                            <th>PLAYER</th>

                            <th>MATCHES</th>

                            <th>${statLabels[stat].toUpperCase()}</th>

                            ${tableColumns.map(column => `

                                <th>${column.label}</th>

                            `).join("")}

                        </tr>

                    </thead>

                    <tbody>

                        ${pagePlayers.map((p, i) => {

                            const rank = startIndex + i + 1;

                            const rankColor =
                                rank === 1 ? "#f4c95d" :
                                rank === 2 ? "#cbd5e1" :
                                rank === 3 ? "#cd9566" :
                                "#64748b";

                            return `

                                <tr>

                                    <td class="lb-rank"
                                        style="color: ${rankColor};">

                                        ${rank}

                                    </td>

                                    <td class="lb-player">

                                        ${escapeHTML(p.player)}

                                    </td>

                                    <td>

                                        ${p.matches}

                                    </td>

                                    <td class="lb-highlight">

                                        ${formatPlayerStat(p, stat)}

                                    </td>

                                    ${tableColumns.map(column => `

                                        <td>

                                            ${formatPlayerStat(
                                                p,
                                                column.key
                                            )}

                                        </td>

                                    `).join("")}

                                </tr>

                            `;

                        }).join("")}

                    </tbody>

                </table>

            </div>

        `;

        // ====================================================
        // PAGINATION CONTROLS
        // ====================================================

        if (totalPages > 1) {

            results.insertAdjacentHTML("beforeend", `

                <div class="lb-pagination">

                    <div class="lb-page-info">

                        Showing ${startIndex + 1}–${endIndex}
                        of ${players.length} players

                    </div>

                    <div class="lb-page-buttons">

                        <button
                            type="button"
                            data-page="${currentPage - 1}"
                            ${currentPage === 1
                                ? "disabled"
                                : ""}
                        >
                            Previous
                        </button>

                        ${Array.from(
                            { length: totalPages },
                            (_, i) => {

                                const page = i + 1;

                                return `

                                    <button
                                        type="button"
                                        data-page="${page}"
                                        class="${page === currentPage
                                            ? "active"
                                            : ""}"
                                        ${page === currentPage
                                            ? 'aria-current="page"'
                                            : ""}
                                    >
                                        ${page}
                                    </button>

                                `;
                            }
                        ).join("")}

                        <button
                            type="button"
                            data-page="${currentPage + 1}"
                            ${currentPage === totalPages
                                ? "disabled"
                                : ""}
                        >
                            Next
                        </button>

                    </div>

                </div>

            `);

            results.querySelectorAll(
                ".lb-pagination button"
            ).forEach(button => {

                button.addEventListener("click", () => {

                    if (button.disabled) return;

                    currentPage = Number(button.dataset.page);

                    render(false);
                });
            });
        }
    }

    // ========================================================
    // ESCAPE HTML
    // ========================================================

    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, char => ({

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#39;"

        })[char]);
    }

    // ========================================================
    // FILTER EVENT LISTENERS
    // ========================================================

    mapSelect.addEventListener("change", () => {

        render();
    });

    modeSelect.addEventListener("change", () => {

        updateMapOptions();
        updateStatOptions();

        render();
    });

    // ALL TEAMS / ACTIVE TEAMS FILTER

    teamStatusSelect.addEventListener("change", () => {

        render();
    });

    statSelect.addEventListener("change", () => {

        render();
    });

    // ========================================================
    // INITIALIZE
    // ========================================================

    updateEventSummary();
    updateDaySummary();
    updateMapOptions();
    updateStatOptions();

    render();

    console.log(
        "%c✔ PLAYER LEADERBOARD INITIALIZED",
        "color: #33ff33; font-size: 14px;"
    );

    console.log(
        "Leaderboard active teams:",
        [...ACTIVE_TEAMS]
    );
}