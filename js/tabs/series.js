// ============================================================
// SERIES TAB
// ============================================================

function initSeries(matches, teams) {

    const root = document.getElementById("tab-series");

    if (!root) return;

    // ========================================================
    // HELPERS
    // ========================================================

    function norm(value) {
        return String(value ?? "").toLowerCase().trim();
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]
        );
    }

    const teamConfig = Object.fromEntries(
        Object.entries(teams || {}).map(
            ([key, team]) => [norm(key), team]
        )
    );

    function teamName(key) {
        return teamConfig[norm(key)]?.name || key;
    }

    function formatDate(date) {

        if (!date) return "Unknown Date";

        const parsed = new Date(date + "T00:00:00Z");

        if (isNaN(parsed.getTime())) return date;

        return parsed.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC"
        });
    }

    // ========================================================
    // TEAM COLORS — FROM UTILS.JS
    // ========================================================

    function getSeriesTeamColor(team) {

        const key = norm(team);

        if (
            typeof glowColors !== "undefined" &&
            glowColors
        ) {
            return glowColors[key] || "#94a3b8";
        }

        return "#94a3b8";
    }

    // ========================================================
    // GAME MODE LABELS
    // ========================================================

    const modeLabels = {
        hp: "HP",
        snd: "SND",
        hijack: "HIJACK",
        overload: "OVERLOAD"
    };

    function getModeLabel(mode) {

        const key = norm(mode);

        return modeLabels[key] || key.toUpperCase();
    }

    // ========================================================
    // BUILD SERIES FROM MATCHES.JSON
    // ========================================================

    function buildSeries(matches) {

        const grouped = new Map();

        matches.forEach(match => {

            const seriesID = Number(match.seriesID);
            const matchID = Number(match.matchID);

            const team = norm(match.team);
            const opponent = norm(match.opponent);

            // VALIDATE MATCH

            if (
                !Number.isInteger(seriesID) ||
                seriesID <= 0 ||
                !Number.isInteger(matchID) ||
                matchID <= 0 ||
                !team ||
                !opponent ||
                team === opponent
            ) {
                return;
            }

            // VALIDATE SCORES

            if (
                match.teamScore == null ||
                match.oppScore == null ||
                String(match.teamScore).trim() === "" ||
                String(match.oppScore).trim() === ""
            ) {
                return;
            }

            const teamScore = Number(match.teamScore);
            const oppScore = Number(match.oppScore);

            if (
                !Number.isInteger(teamScore) ||
                !Number.isInteger(oppScore) ||
                teamScore < 0 ||
                oppScore < 0
            ) {
                return;
            }

            // CREATE NEW SERIES

            if (!grouped.has(seriesID)) {

                grouped.set(seriesID, {
                    seriesID,
                    date: String(match.date || ""),
                    event: String(match.event || "").trim(),
                    teamA: team,
                    teamB: opponent,
                    maps: new Map()
                });
            }

            const series = grouped.get(seriesID);

            // VALIDATE SERIES TEAMS

            const validTeams =
                (
                    team === series.teamA &&
                    opponent === series.teamB
                ) ||
                (
                    team === series.teamB &&
                    opponent === series.teamA
                );

            if (!validTeams) return;

            // COUNT EACH MATCH ID ONLY ONCE

            if (series.maps.has(matchID)) return;

            // KEEP MOST RECENT SERIES DATE

            if (
                match.date &&
                match.date > series.date
            ) {
                series.date = String(match.date);
            }

            // DETERMINE MAP WINNER

            let winner = null;

            if (teamScore > oppScore) {

                winner = team;

            } else if (oppScore > teamScore) {

                winner = opponent;
            }

            // SAVE INDIVIDUAL MAP

            series.maps.set(matchID, {
                matchID,
                mode: norm(match.mode),
                map: String(match.map || ""),
                team,
                opponent,
                teamScore,
                oppScore,
                winner
            });
        });

        // ====================================================
        // CALCULATE SERIES SCORES
        // ====================================================

        return [...grouped.values()]
            .filter(series => series.maps.size > 0)
            .map(series => {

                let winsA = 0;
                let winsB = 0;

                const maps = [...series.maps.values()]
                    .sort((a, b) => a.matchID - b.matchID);

                maps.forEach(map => {

                    if (map.winner === series.teamA) {
                        winsA++;
                    }

                    if (map.winner === series.teamB) {
                        winsB++;
                    }
                });

                return {
                    seriesID: series.seriesID,
                    date: series.date,
                    event: series.event,
                    teamA: series.teamA,
                    teamB: series.teamB,
                    winsA,
                    winsB,
                    mapCount: maps.length,
                    maps
                };
            });
    }

    const allSeries = buildSeries(
        Array.isArray(matches) ? matches : []
    );

    // ========================================================
    // EXPANDED SERIES STATE
    // ONLY ONE SERIES CAN BE OPEN AT A TIME
    // ========================================================

    let expandedSeriesID = null;

    const seriesCardUpdates = new Map();

    // ========================================================
    // BUILD UI
    // ========================================================

    root.innerHTML = `

        <div class="series-container">

            <h2 class="series-title">SERIES</h2>

            <div class="series-filters">

                <div class="series-event-filter">

                    <label>Events</label>

                    <details
                        id="series-event"
                        class="series-event-dropdown"
                    >

                        <summary id="series-event-summary">
                            All Events
                        </summary>

                        <div class="series-event-panel">

                            <label>
                                <input
                                    type="checkbox"
                                    id="series-event-all"
                                    checked
                                >
                                Select All
                            </label>

                            <div id="series-event-options"></div>

                        </div>

                    </details>

                </div>

                <div class="series-filter">

                    <label for="series-team">
                        Team
                    </label>

                    <select id="series-team">

                        <option value="">
                            All Teams
                        </option>

                    </select>

                </div>

                <div class="series-filter">

                    <label for="series-opponent">
                        Opponent
                    </label>

                    <select id="series-opponent">

                        <option value="">
                            All Opponents
                        </option>

                    </select>

                </div>

                <div class="series-filter">

                    <label for="series-sort">
                        Sort By
                    </label>

                    <select id="series-sort">

                        <option value="newest">
                            Newest First
                        </option>

                        <option value="oldest">
                            Oldest First
                        </option>

                    </select>

                </div>

            </div>

            <div id="series-count"></div>

            <div id="series-results"></div>

        </div>
    `;

    // ========================================================
    // UI ELEMENTS
    // ========================================================

    const teamSelect = root.querySelector(
        "#series-team"
    );

    const opponentSelect = root.querySelector(
        "#series-opponent"
    );

    const sortSelect = root.querySelector(
        "#series-sort"
    );

    const eventDropdown = root.querySelector(
        "#series-event"
    );

    const eventSummary = root.querySelector(
        "#series-event-summary"
    );

    const eventAll = root.querySelector(
        "#series-event-all"
    );

    const eventOptions = root.querySelector(
        "#series-event-options"
    );

    const results = root.querySelector(
        "#series-results"
    );

    const countDisplay = root.querySelector(
        "#series-count"
    );

    // ========================================================
    // EVENTS
    // ========================================================

    const events = [
        ...new Set(
            allSeries.map(series => series.event)
        )
    ].sort((a, b) => a.localeCompare(b));

    let selectedEvents = new Set(events);

    const eventChecks = [];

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
            count === events.length;

        eventAll.indeterminate =
            count > 0 &&
            count < events.length;

        eventAll.disabled = events.length === 0;

        if (events.length === 0) {

            eventSummary.textContent =
                "No Events";

        } else if (count === 0) {

            eventSummary.textContent =
                "No Events Selected";

        } else if (count === events.length) {

            eventSummary.textContent =
                "All Events";

        } else if (count === 1) {

            eventSummary.textContent =
                [...selectedEvents][0] ||
                "Unassigned Event";

        } else {

            eventSummary.textContent =
                `${count} Events Selected`;
        }
    }

    // ========================================================
    // EVENT-FILTERED SERIES
    // ========================================================

    function getEventSeries() {

        return allSeries.filter(series =>
            selectedEvents.has(series.event)
        );
    }

    // ========================================================
    // GET TEAMS FROM SERIES
    // ========================================================

    function getSeriesTeams(seriesList) {

        const keys = new Set();

        seriesList.forEach(series => {

            keys.add(series.teamA);
            keys.add(series.teamB);
        });

        return [...keys].sort((a, b) =>
            teamName(a).localeCompare(teamName(b))
        );
    }

    // ========================================================
    // POPULATE DROPDOWN
    // ========================================================

    function populateSelect(
        select,
        keys,
        defaultLabel
    ) {

        const previous = select.value;

        select.innerHTML = "";

        select.add(
            new Option(defaultLabel, "")
        );

        keys.forEach(key => {

            select.add(
                new Option(teamName(key), key)
            );
        });

        select.value = keys.includes(previous)
            ? previous
            : "";
    }

    // ========================================================
    // TEAM OPTIONS
    // ========================================================

    function updateTeamOptions() {

        const keys = getSeriesTeams(
            getEventSeries()
        );

        populateSelect(
            teamSelect,
            keys,
            "All Teams"
        );
    }

    // ========================================================
    // OPPONENT OPTIONS
    // ========================================================

    function updateOpponentOptions() {

        const selectedTeam = teamSelect.value;

        const filtered = getEventSeries();

        let opponents;

        if (!selectedTeam) {

            opponents = getSeriesTeams(filtered);

        } else {

            const keys = new Set();

            filtered.forEach(series => {

                if (series.teamA === selectedTeam) {

                    keys.add(series.teamB);

                } else if (
                    series.teamB === selectedTeam
                ) {

                    keys.add(series.teamA);
                }
            });

            opponents = [...keys].sort((a, b) =>
                teamName(a).localeCompare(teamName(b))
            );
        }

        populateSelect(
            opponentSelect,
            opponents,
            "All Opponents"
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

        updateTeamOptions();

        updateOpponentOptions();

        renderSeries();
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
    // CLOSE EVENT DROPDOWN
    // ========================================================

    document.addEventListener("click", event => {

        if (!eventDropdown.contains(event.target)) {

            eventDropdown.open = false;
        }
    });

    eventDropdown.addEventListener(
        "keydown",
        event => {

            if (event.key === "Escape") {

                eventDropdown.open = false;

                eventSummary.focus();
            }
        }
    );

    // ========================================================
    // FILTER AND SORT SERIES
    // ========================================================

    function getFilteredSeries() {

        const team = teamSelect.value;

        const opponent = opponentSelect.value;

        const sort = sortSelect.value;

        const filtered = getEventSeries()
            .filter(series => {

                if (
                    team &&
                    series.teamA !== team &&
                    series.teamB !== team
                ) {
                    return false;
                }

                if (
                    opponent &&
                    series.teamA !== opponent &&
                    series.teamB !== opponent
                ) {
                    return false;
                }

                return true;
            });

        filtered.sort((a, b) => {

            const difference =
                a.date.localeCompare(b.date) ||
                a.seriesID - b.seriesID;

            return sort === "oldest"
                ? difference
                : -difference;
        });

        return filtered;
    }

    // ========================================================
    // IMAGE FALLBACK HELPER
    // ========================================================

    function loadImage(image, paths) {

        const uniquePaths = [...new Set(paths)];

        let index = 0;

        image.onerror = () => {

            index++;

            if (index < uniquePaths.length) {

                image.src = uniquePaths[index];

            } else {

                image.onerror = null;

                image.style.visibility = "hidden";
            }
        };

        image.src = uniquePaths[0];
    }

    // ========================================================
    // TEAM LOGO
    // ========================================================

    function createLogo(team) {

        const image = document.createElement("img");

        image.className = "series-team-logo";

        image.alt = teamName(team);

        image.loading = "lazy";

        const key = encodeURIComponent(norm(team));

        loadImage(image, [
            `logos/${key}.png`,
            `logos/${key}.webp`,
            `logos/${key}.jpg`
        ]);

        return image;
    }

    // ========================================================
    // MAP IMAGE
    // REACTOR U92 -> reactoru92.webp
    // ========================================================

    function createMapImage(map) {

        const image = document.createElement("img");

        image.className = "series-map-image";

        image.alt = map.map || "Map";

        image.loading = "lazy";

        const original = String(map.map || "").trim();

        const lower = norm(original);

        // REMOVE SPACES AND SPECIAL CHARACTERS

        const cleanMap = lower.replace(
            /[^a-z0-9]/g,
            ""
        );

        const underscore = lower.replace(
            /\s+/g,
            "_"
        );

        const hyphen = lower.replace(
            /\s+/g,
            "-"
        );

        const names = [
            cleanMap,
            lower,
            original,
            underscore,
            hyphen
        ];

        const extensions = [
            "webp",
            "png",
            "jpg",
            "jpeg"
        ];

        const paths = [];

        names.forEach(name => {

            if (!name) return;

            const encoded = encodeURIComponent(name);

            extensions.forEach(extension => {

                paths.push(
                    `maps/${encoded}.${extension}`
                );
            });
        });

        if (paths.length) {

            loadImage(image, paths);

        } else {

            image.style.visibility = "hidden";
        }

        return image;
    }

    // ========================================================
    // CREATE TEAM SECTION
    // ========================================================

    function createTeamSection(team, isWinner) {

        const section = document.createElement("div");

        section.className = "series-team";

        const teamColor = getSeriesTeamColor(team);

        section.style.setProperty(
            "--series-team-color",
            teamColor
        );

        if (isWinner) {

            section.classList.add("series-winner");
        }

        const logo = createLogo(team);

        const name = document.createElement("div");

        name.className = "series-team-name";

        name.textContent = teamName(team);

        section.append(
            logo,
            name
        );

        return section;
    }

    // ========================================================
    // CREATE COMPACT MAP CARD
    // ========================================================

    function createSeriesMapRow(
        map,
        index,
        teamA,
        teamB
    ) {

        // ALIGN SCORES WITH SERIES TEAM POSITIONS

        const scoreA = map.team === teamA
            ? map.teamScore
            : map.oppScore;

        const scoreB = map.team === teamB
            ? map.teamScore
            : map.oppScore;

        const winnerA = map.winner === teamA;

        const winnerB = map.winner === teamB;

        // GET WINNER COLOR FROM UTILS.JS

        const winnerColor = map.winner
            ? getSeriesTeamColor(map.winner)
            : "#64748b";

        // ====================================================
        // CREATE MAP CARD
        // ====================================================

        const card = document.createElement("div");

        card.className = "series-map-row";

        card.style.setProperty(
            "--map-winner-color",
            winnerColor
        );

        if (map.winner) {

            card.classList.add("series-map-won");
        }

        card.title = map.winner
            ? `${teamName(map.winner)} won`
            : "Draw";

        // ====================================================
        // MAP NUMBER AND GAME MODE
        // ====================================================

        const header = document.createElement("div");

        header.className = "series-map-header";

        header.textContent =
            `MAP ${index + 1} · ${getModeLabel(map.mode)}`;

        // ====================================================
        // MAP IMAGE
        // ====================================================

        const image = createMapImage(map);

        // ====================================================
        // MAP NAME
        // ====================================================

        const name = document.createElement("div");

        name.className = "series-map-name";

        name.textContent =
            map.map || "Unknown Map";

        // ====================================================
        // MAP SCORE
        // ====================================================

        const score = document.createElement("div");

        score.className = "series-map-matchup";

        score.setAttribute(
            "aria-label",
            `${teamName(teamA)} ${scoreA}, ` +
            `${teamName(teamB)} ${scoreB}`
        );

        // LEFT SCORE

        const left = document.createElement("span");

        left.className = "series-map-score";

        left.textContent = scoreA;

        if (winnerA) {

            left.classList.add(
                "series-map-score-winner"
            );
        }

        // SCORE DIVIDER

        const divider = document.createElement("span");

        divider.className =
            "series-map-score-divider";

        divider.textContent = "-";

        // RIGHT SCORE

        const right = document.createElement("span");

        right.className = "series-map-score";

        right.textContent = scoreB;

        if (winnerB) {

            right.classList.add(
                "series-map-score-winner"
            );
        }

        // KEEP SCORES ON SAME LINE

        score.append(
            left,
            divider,
            right
        );

        // ====================================================
        // SMALL WINNING TEAM LOGO
        // ====================================================

        const winnerLogoContainer =
            document.createElement("div");

        winnerLogoContainer.className =
            "series-map-winner-container";

        if (map.winner) {

            const winnerLogo = createLogo(map.winner);

            winnerLogo.className =
                "series-map-winner-logo";

            winnerLogo.alt =
                `${teamName(map.winner)} won`;

            winnerLogo.title =
                `${teamName(map.winner)} won`;

            winnerLogoContainer.appendChild(
                winnerLogo
            );
        }

        // ====================================================
        // BUILD MAP CARD
        // ====================================================

        card.append(
            header,
            image,
            name,
            score,
            winnerLogoContainer
        );

        return card;
    }

    // ========================================================
    // HORIZONTAL MAP DETAILS
    // ========================================================

    function createSeriesMapDetails(
        series,
        teamA,
        teamB
    ) {

        const details = document.createElement("div");

        details.className = "series-map-details";

        details.id = `series-maps-${series.seriesID}`;

        details.hidden = true;

        const mapList = document.createElement("div");

        mapList.className = "series-map-list";

        series.maps.forEach((map, index) => {

            mapList.appendChild(

                createSeriesMapRow(
                    map,
                    index,
                    teamA,
                    teamB
                )

            );
        });

        details.appendChild(mapList);

        return details;
    }

    // ========================================================
    // CREATE SERIES CARD
    // ========================================================

    function createSeriesCard(series) {

        let teamA = series.teamA;
        let teamB = series.teamB;

        let winsA = series.winsA;
        let winsB = series.winsB;

        const selectedTeam = teamSelect.value;

        const selectedOpponent = opponentSelect.value;

        // SELECTED TEAM ALWAYS ON LEFT
        // SELECTED OPPONENT ALWAYS ON RIGHT

        if (
            selectedTeam === teamB ||
            (
                !selectedTeam &&
                selectedOpponent === teamA
            )
        ) {

            [teamA, teamB] = [teamB, teamA];

            [winsA, winsB] = [winsB, winsA];
        }

        const winnerA = winsA > winsB;

        const winnerB = winsB > winsA;

        // ====================================================
        // CREATE CARD
        // ====================================================

        const card = document.createElement("div");

        card.className = "series-card";

        card.dataset.seriesId = series.seriesID;

        // ====================================================
        // CARD HEADER
        // ====================================================

        const header = document.createElement("div");

        header.className = "series-card-header";

        header.innerHTML = `

            <span class="series-card-event">
                ${escapeHTML(
                    series.event || "Unassigned Event"
                )}
            </span>

            <span class="series-card-date">
                ${escapeHTML(
                    formatDate(series.date)
                )}
            </span>
        `;

        // ====================================================
        // MAIN MATCHUP
        // ====================================================

        const matchup = document.createElement("div");

        matchup.className = "series-matchup";

        const leftTeam = createTeamSection(
            teamA,
            winnerA
        );

        const rightTeam = createTeamSection(
            teamB,
            winnerB
        );

        // ====================================================
        // OVERALL SERIES SCORE
        // ====================================================

        const score = document.createElement("div");

        score.className = "series-score-wrapper";

        score.innerHTML = `

            <div class="series-score">

                <span class="${
                    winnerA
                        ? "series-score-win"
                        : "series-score-other"
                }">
                    ${winsA}
                </span>

                <span class="series-score-divider">
                    -
                </span>

                <span class="${
                    winnerB
                        ? "series-score-win"
                        : "series-score-other"
                }">
                    ${winsB}
                </span>

            </div>

            <div class="series-score-label">
                SERIES SCORE
            </div>
        `;

        matchup.append(
            leftTeam,
            score,
            rightTeam
        );

        // ====================================================
        // CLICKABLE SERIES HEADER
        // ====================================================

        const toggle = document.createElement("div");

        toggle.className = "series-card-toggle";

        toggle.setAttribute("role", "button");

        toggle.tabIndex = 0;

        toggle.setAttribute(
            "aria-controls",
            `series-maps-${series.seriesID}`
        );

        // ====================================================
        // EXPAND INDICATOR
        // ====================================================

        const indicator = document.createElement("div");

        indicator.className =
            "series-expand-indicator";

        const indicatorText =
            document.createElement("span");

        const arrow = document.createElement("span");

        arrow.className = "series-expand-arrow";

        indicator.append(
            indicatorText,
            arrow
        );

        // ====================================================
        // MAP DETAILS
        // ====================================================

        const mapDetails = createSeriesMapDetails(
            series,
            teamA,
            teamB
        );

        // ====================================================
        // UPDATE EXPANDED STATE
        // ====================================================

        function updateExpandedState() {

            const expanded =
                expandedSeriesID === series.seriesID;

            card.classList.toggle(
                "series-expanded",
                expanded
            );

            mapDetails.hidden = !expanded;

            toggle.setAttribute(
                "aria-expanded",
                String(expanded)
            );

            indicatorText.textContent = expanded

                ? "Hide Maps"

                : `Show ${series.mapCount} ${
                    series.mapCount === 1
                        ? "Map"
                        : "Maps"
                }`;
        }

        // ====================================================
        // ONLY ONE SERIES OPEN AT A TIME
        // ====================================================

        function toggleExpanded() {

            const previousID = expandedSeriesID;

            // CLICKING THE SAME SERIES CLOSES IT

            if (expandedSeriesID === series.seriesID) {

                expandedSeriesID = null;

            } else {

                expandedSeriesID = series.seriesID;
            }

            // CLOSE PREVIOUS SERIES

            if (
                previousID !== null &&
                seriesCardUpdates.has(previousID)
            ) {

                seriesCardUpdates.get(previousID)();
            }

            // UPDATE CURRENT SERIES

            updateExpandedState();
        }

        // SAVE CARD UPDATE FUNCTION

        seriesCardUpdates.set(
            series.seriesID,
            updateExpandedState
        );

        // ====================================================
        // CLICK LISTENER
        // ====================================================

        toggle.addEventListener(
            "click",
            toggleExpanded
        );

        // ====================================================
        // KEYBOARD LISTENER
        // ====================================================

        toggle.addEventListener("keydown", event => {

            if (
                event.key === "Enter" ||
                event.key === " "
            ) {

                event.preventDefault();

                if (!event.repeat) {

                    toggleExpanded();
                }
            }
        });

        // ====================================================
        // BUILD COMPLETE SERIES CARD
        // ====================================================

        toggle.append(
            header,
            matchup,
            indicator
        );

        card.append(
            toggle,
            mapDetails
        );

        updateExpandedState();

        return card;
    }

    // ========================================================
    // RENDER SERIES
    // ========================================================

    function renderSeries() {

        const filtered = getFilteredSeries();

        countDisplay.textContent =
            `${filtered.length} Series Found`;

        // CLEAR OLD CARD REFERENCES

        seriesCardUpdates.clear();

        // CLOSE EXPANDED SERIES IF FILTERED OUT

        if (
            expandedSeriesID !== null &&
            !filtered.some(
                series =>
                    series.seriesID === expandedSeriesID
            )
        ) {

            expandedSeriesID = null;
        }

        results.innerHTML = "";

        // ====================================================
        // NO RESULTS
        // ====================================================

        if (!filtered.length) {

            const empty = document.createElement("div");

            empty.className = "series-empty";

            if (allSeries.length === 0) {

                empty.textContent =
                    "No series data available.";

            } else if (selectedEvents.size === 0) {

                empty.textContent =
                    "Select at least one event.";

            } else {

                empty.textContent =
                    "No series found for these filters.";
            }

            results.appendChild(empty);

            return;
        }

        // ====================================================
        // CREATE SERIES CARDS
        // ====================================================

        const fragment =
            document.createDocumentFragment();

        filtered.forEach(series => {

            fragment.appendChild(
                createSeriesCard(series)
            );
        });

        results.appendChild(fragment);
    }

    // ========================================================
    // FILTER LISTENERS
    // ========================================================

    teamSelect.addEventListener("change", () => {

        updateOpponentOptions();

        renderSeries();
    });

    opponentSelect.addEventListener(
        "change",
        renderSeries
    );

    sortSelect.addEventListener(
        "change",
        renderSeries
    );

    // ========================================================
    // INITIALIZE
    // ========================================================

    updateEventSummary();

    updateTeamOptions();

    updateOpponentOptions();

    renderSeries();

    console.log(
        "%c✔ SERIES INITIALIZED",
        "color: #33ff33; font-size: 14px;"
    );
}