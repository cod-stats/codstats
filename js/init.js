// ============================================================
// LOAD JSON
// ============================================================

async function loadJSON(path) {

    try {

        const res = await fetch(path, {
            cache: "no-cache"
        });

        if (!res.ok) {
            throw new Error(
                `Failed to load ${path}: ${res.status}`
            );
        }

        return await res.json();

    } catch (err) {

        console.error("loadJSON ERROR:", err);

        return null;
    }
}

// ============================================================
// COMPUTE MATCH DURATION
// ============================================================

function computeDuration(start, end) {

    try {

        const s = new Date(start);
        const e = new Date(end);

        if (isNaN(s) || isNaN(e))
            return null;

        return Math.floor((e - s) / 1000);

    } catch {

        return null;
    }
}

// ============================================================
// GET TEAM KEY BY NAME
// ============================================================

function getTeamKeyByName(name, teams) {

    for (const key in teams) {

        if (
            teams[key].name.toLowerCase() ===
            name.toLowerCase()
        ) {
            return key;
        }
    }

    return null;
}

// ============================================================
// POPULATE TEAM DROPDOWNS
// ============================================================

function populateTeamDropdowns(teams) {

    const teamASelect =
        document.getElementById("teamA-select");

    const teamBSelect =
        document.getElementById("teamB-select");

    if (!teamASelect || !teamBSelect)
        return;

    Object.entries(teams).forEach(([key, team]) => {

        const k = key.toLowerCase();

        const optionA = document.createElement("option");

        optionA.value = k;
        optionA.textContent = team.name;

        teamASelect.appendChild(optionA);

        const optionB = document.createElement("option");

        optionB.value = k;
        optionB.textContent = team.name;

        teamBSelect.appendChild(optionB);
    });
}

// ============================================================
// TAB HEADER UI
// ============================================================

function initTabHeaderUI() {

    const tabs =
        document.querySelectorAll(".tab");

    const contents =
        document.querySelectorAll(".tab-content");

    const underline =
        document.getElementById("tab-underline");

    const bar =
        document.querySelector(".tab-bar");

    function activate(name) {

        // ACTIVE TAB BUTTON

        tabs.forEach(tab => {

            tab.classList.toggle(
                "active",
                tab.dataset.tab === name
            );
        });

        // ACTIVE TAB CONTENT

        contents.forEach(content => {

            if (content.id === "tab-" + name) {

                content.classList.add("activeTab");

                void content.offsetWidth;

            } else {

                content.classList.remove("activeTab");
            }
        });

        // UPDATE TAB UNDERLINE

        const active =
            document.querySelector(".tab.active");

        if (active && underline && bar) {

            const r =
                active.getBoundingClientRect();

            const pr =
                bar.getBoundingClientRect();

            underline.style.width =
                r.width + "px";

            underline.style.left =
                (r.left - pr.left) + "px";

            // CENTER ACTIVE TAB

            const offset =
                (r.left - pr.left) -
                (bar.clientWidth / 2 - r.width / 2);

            bar.scrollBy({
                left: offset,
                behavior: "smooth"
            });
        }
    }

    // TAB CLICK EVENTS

    tabs.forEach(tab => {

        tab.addEventListener("click", () => {

            activate(tab.dataset.tab);
        });
    });

    // DEFAULT TAB

    if (tabs.length) {

        activate(tabs[0].dataset.tab);
    }
}

// ============================================================
// INITIALIZE PAGE
// ============================================================

async function initPage() {

    try {

        // ====================================================
        // LOAD JSON FILES
        // ====================================================

        const matches = await loadJSON(
            "json/matches.json"
        );

        const config = await loadJSON(
            "json/TeamModes.json"
        );

        const mapVetos = await loadJSON(
            "json/mapvetos.json"
        );

        // ====================================================
        // VALIDATE JSON DATA
        // ====================================================

        if (
            !Array.isArray(matches) ||
            !config ||
            !config.teams ||
            !config.modes ||
            !mapVetos
        ) {

            throw new Error(
                "Failed to load required JSON files."
            );
        }

        // ====================================================
        // GLOBAL DATA
        // ====================================================

        window.DYNAMIC_MATCHES = matches;

        window.DYNAMIC_TEAMS = config.teams;

        window.DYNAMIC_MODEMAPS = config.modes;

        window.matchData = matches;

        // NEW VETO FORMAT
        // Supports JSON arrays and legacy objects.
        // Normalization is handled inside vetos.js.

        window.DYNAMIC_MAPVETOS = mapVetos;

        // ====================================================
        // PROCESS MATCH DATA
        // ====================================================

        matches.forEach(m => {

            // MATCH DURATION

            if (
                !m.durationSec ||
                m.durationSec <= 0
            ) {

                if (m.start && m.end) {

                    const d = computeDuration(
                        m.start,
                        m.end
                    );

                    m.durationSec = d || 300;

                } else {

                    m.durationSec = 300;
                }
            }

            // TEAM A INFORMATION

            m.teamA_full =
                config.teams[m.teamA] || {
                    name: m.teamA,
                    players: []
                };

            // TEAM B INFORMATION

            m.teamB_full =
                config.teams[m.teamB] || {
                    name: m.teamB,
                    players: []
                };
        });

        // ====================================================
        // MODES — AVG STATS
        // ====================================================

        buildModeTabs(
            config.teams,
            config.modes,
            matches
        );

        // ====================================================
        // LAST 10 MATCHES
        // ====================================================

        buildLast5Tabs(
            matches,
            config.teams,
            config.modes
        );

        // ====================================================
        // PLAYER LEADERBOARD
        // ====================================================

        initLeaderboard(
            matches,
            config.teams,
            config.modes
        );

        // ====================================================
// SERIES
// ====================================================

initSeries(
    matches,
    config.teams
);

        // ====================================================
        // TEAM DROPDOWNS
        // ====================================================

        populateTeamDropdowns(
            config.teams
        );

        // ====================================================
        // MAP VETOS
        //
        // NEW BO5 FORMAT
        // EVENT FILTERING
        // HIJACK REMAINING MAP
        // ====================================================

        loadVetos(
            window.DYNAMIC_MAPVETOS,
            config.teams,
            matches,
            config.modes
        );

        // ====================================================
        // INITIALIZE TAB NAVIGATION
        // ====================================================

        initTabHeaderUI();

        // ====================================================
        // SUCCESS
        // ====================================================

        console.log(
            "%c✔ INIT COMPLETE",
            "color: #33ff33; font-size:16px;"
        );

    } catch (err) {

        console.error("INIT ERROR:", err);

        alert(
            "Error loading JSON data. Check console."
        );
    }
}

// ============================================================
// START APPLICATION
// ============================================================

window.addEventListener(
    "DOMContentLoaded",
    initPage
);