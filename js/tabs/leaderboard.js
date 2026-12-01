// ============================================================
// PLAYER LEADERBOARD — EVENTS + DAYS
// ============================================================

function initLeaderboard(matches) {

    const container = document.getElementById("tab-leaderboard");

    if (!container || !Array.isArray(matches)) {
        console.error("Leaderboard: Missing container or match data.");
        return;
    }

    const existing = document.getElementById("player-leaderboard");

    if (existing) existing.remove();

    // ========================================================
    // CREATE LEADERBOARD
    // ========================================================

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

            <select id="lb-stat">
                <option value="totalKills">Total Kills</option>
                <option value="avgKills">Average Kills</option>
                <option value="totalDeaths">Total Deaths</option>
                <option value="avgDeaths">Average Deaths</option>
                <option value="avgKD">Average K/D</option>
                <option value="totalDamage">Total Damage</option>
                <option value="avgDamage">Average Damage</option>
                <option value="avgHillTime">Average Hill Time</option>
                <option value="totalFirstBloods">Total First Bloods</option>
                <option value="avgFirstBloods">Average First Bloods</option>
            </select>

        </div>

        <div id="lb-results"></div>
    `;

    container.appendChild(section);

    // ========================================================
    // ELEMENT REFERENCES
    // ========================================================

    const mapSelect = section.querySelector("#lb-map");
    const modeSelect = section.querySelector("#lb-mode");
    const statSelect = section.querySelector("#lb-stat");
    const results = section.querySelector("#lb-results");

    // ========================================================
    // STAT LABELS
    // ========================================================

    const statLabels = {
        totalKills: "Total Kills",
        avgKills: "Average Kills",
        totalDeaths: "Total Deaths",
        avgDeaths: "Average Deaths",
        avgKD: "Average K/D",
        totalDamage: "Total Damage",
        avgDamage: "Average Damage",
        avgHillTime: "Average Hill Time",
        totalFirstBloods: "Total First Bloods",
        avgFirstBloods: "Average First Bloods"
    };

    // ========================================================
    // FILTER HELPERS
    // ========================================================

    const eventKey = m => String(m.event || "").trim();

    const dayKey = m => String(m.date || "").trim();

    const maps = [
        ...new Set(
            matches.map(m => m.map).filter(Boolean)
        )
    ].sort();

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

    // Retrieve all recorded dates.
    // Newest dates appear first.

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

        // No individual dates selected by default.
        // This means the date filter is inactive.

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

        // No selected dates means All Days.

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

    // Clicking All Days clears the individual dates
    // and removes the date restriction.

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
    // POPULATE MAPS
    // ========================================================

    maps.forEach(map => {

        mapSelect.add(new Option(map, map));

    });

    // ========================================================
    // FILTER MATCHES
    // ========================================================

    function getFilteredMatches() {

        const selectedEvents = getSelectedEvents();

        const selectedDays = getSelectedDays();

        return matches.filter(m => {

            // EVENT FILTER

            const eventMatch =
                selectedEvents.has(eventKey(m));

            // OPTIONAL DAY FILTER
            //
            // If no dates are selected, every date passes.
            // Otherwise, only selected dates pass.

            const dayMatch =
                selectedDays.size === 0 ||
                selectedDays.has(dayKey(m));

            // MAP FILTER

            const mapMatch =
                mapSelect.value === "all" ||
                m.map === mapSelect.value;

            // MODE FILTER

            const modeMatch =
                modeSelect.value === "all" ||
                m.mode === modeSelect.value;

            return (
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

        // ====================================================
        // CALCULATE AVERAGES
        // ====================================================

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
    // UPDATE AVAILABLE STAT CATEGORIES
    // ========================================================

    function updateStatOptions() {

        const mode = modeSelect.value;

        const currentStat = statSelect.value;

        const hillOption = statSelect.querySelector(
            'option[value="avgHillTime"]'
        );

        const totalFirstBloodsOption = statSelect.querySelector(
            'option[value="totalFirstBloods"]'
        );

        const avgFirstBloodsOption = statSelect.querySelector(
            'option[value="avgFirstBloods"]'
        );

        hillOption.hidden =
            mode === "snd" ||
            mode === "hijack";

        totalFirstBloodsOption.hidden =
            mode === "hp" ||
            mode === "hijack";

        avgFirstBloodsOption.hidden =
            mode === "hp" ||
            mode === "hijack";

        if (

            (
                currentStat === "avgHillTime" &&
                hillOption.hidden
            ) ||

            (
                (
                    currentStat === "totalFirstBloods" ||
                    currentStat === "avgFirstBloods"
                ) &&

                (
                    totalFirstBloodsOption.hidden ||
                    avgFirstBloodsOption.hidden
                )
            )

        ) {

            statSelect.value = "totalKills";
        }
    }

    // ========================================================
    // SORT PLAYERS
    // ========================================================

    function sortPlayers(players, stat) {

        const ascending =
            stat === "totalDeaths" ||
            stat === "avgDeaths";

        players.sort((a, b) => {

            const difference = ascending

                ? a[stat] - b[stat]

                : b[stat] - a[stat];

            return difference ||
                a.player.localeCompare(b.player);
        });

        return players;
    }

    // ========================================================
    // RENDER LEADERBOARD
    // ========================================================

    function render() {

        updateStatOptions();

        const filteredMatches = getFilteredMatches();

        const players = calculatePlayers(filteredMatches);

        const stat = statSelect.value;

        sortPlayers(players, stat);

        // NO DATA

        if (!players.length) {

            results.innerHTML = `

                <p class="lb-empty">
                    No player data found.
                </p>

            `;

            return;
        }

        // LEADERBOARD TABLE

        results.innerHTML = `

            <div class="leaderboard-table-wrapper">

                <table class="leaderboard-table">

                    <thead>

                        <tr>

                            <th>RANK</th>

                            <th>PLAYER</th>

                            <th>MATCHES</th>

                            <th>${statLabels[stat]}</th>

                            <th>KILLS</th>

                            <th>DEATHS</th>

                            <th>K/D</th>

                            <th>DAMAGE</th>

                            <th>AVG DAMAGE</th>

                            <th>AVG HILL</th>

                            <th>TOTAL FIRST BLOODS</th>

                            <th>AVG FIRST BLOODS</th>

                        </tr>

                    </thead>

                    <tbody>

                        ${players.map((p, i) => `

                            <tr>

                                <td class="lb-rank">
                                    ${i + 1}
                                </td>

                                <td class="lb-player">
                                    ${escapeHTML(p.player)}
                                </td>

                                <td>
                                    ${p.matches}
                                </td>

                                <td class="lb-highlight">
                                    ${formatStat(p[stat])}
                                </td>

                                <td>
                                    ${p.totalKills}
                                </td>

                                <td>
                                    ${p.totalDeaths}
                                </td>

                                <td>
                                    ${formatStat(p.avgKD)}
                                </td>

                                <td>
                                    ${p.totalDamage.toLocaleString()}
                                </td>

                                <td>
                                    ${formatStat(p.avgDamage)}
                                </td>

                                <td>
                                    ${p.hillMatches
                                        ? formatStat(p.avgHillTime)
                                        : "-"}
                                </td>

                                <td>
                                    ${p.sndMatches
                                        ? p.totalFirstBloods
                                        : "-"}
                                </td>

                                <td>
                                    ${p.sndMatches
                                        ? formatStat(p.avgFirstBloods)
                                        : "-"}
                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>

        `;
    }

    // ========================================================
    // FORMAT HELPERS
    // ========================================================

    function formatStat(value) {

        return Number(value).toFixed(2);
    }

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

    [
        mapSelect,
        modeSelect,
        statSelect
    ].forEach(select => {

        select.addEventListener("change", render);
    });

    // ========================================================
    // INITIALIZE
    // ========================================================

    updateEventSummary();

    updateDaySummary();

    render();

    console.log(
        "%c✔ PLAYER LEADERBOARD INITIALIZED",
        "color: #33ff33; font-size: 14px;"
    );
}