/* =========================================================
   CHAMPIONCALL SCOREKEEPER — merged + updated self-contained script
   ========================================================= */
(function () {
  "use strict";

  var SPORTS = ["cricket", "kabaddi", "football"];
  var root = null;
  var state = null;
  var eventIdCounter = 1;
  var tickTimer = null;
  var queuedResetTimer = null;

  /* ---------------- Utilities ---------------- */
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }
  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function nowLabel() {
    var d = new Date();
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function ov(balls) {
    return Math.floor(balls / 6) + "." + (balls % 6);
  }
  function clockLabel(sec) {
    return pad2(Math.floor(sec / 60)) + ":" + pad2(sec % 60);
  }
  function plural(n, word) {
    return n + " " + word + (n === 1 ? "" : "s");
  }

  function icon(name, size) {
    size = size || 14;
    var paths = {
      wifi: '<path d="M5 12.55a11 11 0 0 1 14 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
      wifiOff:
        '<line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
      lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      undo: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
      alert:
        '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
      play: '<polygon points="5 3 19 12 5 21 5 3"/>',
      pause:
        '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    };
    return (
      '<svg class="cc-icon" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 24 24" aria-hidden="true">' +
      (paths[name] || "") +
      "</svg>"
    );
  }

  /* ---------------- Initial data ---------------- */
  function initialCricket() {
    return {
      round: "Quarter final",
      innings: 2,
      teamA: { name: "Mumbai Titans", short: "MUT", score: 121, wickets: 4 },
      teamB: {
        name: "Chennai Kings",
        short: "CHK",
        score: 136,
        wickets: 8,
        overs: "20.0",
      },
      target: 137,
      oversLimit: 20,
      maxWickets: 10,
      maxOversPerBowler: 4,
      inningsOver: false,
      nextTarget: 0,
      rules: null,
      legalBalls: 105,
      striker: { name: "R. Sharma", runs: 58, balls: 42 },
      nonStriker: { name: "S. Iyer", runs: 24, balls: 18 },
      bowler: { name: "J. Bumrah", balls: 23, runs: 22, wickets: 2 },
      bowlers: {},
      lastBowler: "",
      currentOverBalls: [
        { label: "1", type: "run" },
        { label: "0", type: "run" },
        { label: "4", type: "run" },
      ],
      previousOvers: [
        { overNum: 16, balls: ["1", "4", "0", "0", "W", "2"] },
        { overNum: 17, balls: ["0", "1", "4", "6", "1", "2"] },
      ],
      freeHit: false,
      awaitingBatter: false,
      awaitingSlot: null,
      awaitingBowler: false,
      result: "",
      extras: { wide: 0, noBall: 0, bye: 0, legBye: 0 },
    };
  }
  function initialKabaddi() {
    return {
      round: "Semi final",
      half: 2,
      halfLengthSeconds: 1200,
      timeRemainingSeconds: 754,
      running: true,
      teamA: { name: "Bengal Warriors", short: "BEN", score: 18, timeouts: 1 },
      teamB: { name: "Patna Pirates", short: "PAT", score: 15, timeouts: 2 },
      raidingTeam: "A",
      raidNumber: 23,
      raidTimeLimit: 30,
      raidTimeLeft: 30,
      raidTimeUp: false,
      raidTimerLocked: false,
      raidTimerPaused: false,
      raider: "P. Narwal",
      raiderId: 1,
      raiderIdx: { A: 1, B: 0 },
      outSeq: 3,
      doOrDie: false,
      result: "",
    };
  }
  function initialFootball() {
    return {
      round: "Group stage",
      home: { name: "FC Union", short: "UNI", score: 2 },
      away: { name: "Athletic Rovers", short: "ATR", score: 1 },
      half: 1,
      seconds: 45 * 60 + 32,
      running: true,
      addedTime: 2,
      selectedSide: "home",
      cards: {},
      result: "",
      events: [
        { time: "45:32", type: "Goal", team: "UNI" },
        { time: "38:12", type: "Yellow card", team: "ATR" },
        { time: "31:44", type: "Substitution", team: "UNI" },
        { time: "17:20", type: "Goal", team: "ATR" },
      ],
    };
  }
  function withSquads(s, squads) {
    s.squads = squads;
    return s;
  }
  function pl(list) {
    return list.map(function (r, i) {
      return { id: i + 1, name: r[0], role: r[1] || "", status: r[2] || "yet" };
    });
  }
  function cricketSquads() {
    return {
      A: {
        name: "Team A",
        short: "A",
        color: "#1e5bff",
        players: [],
      },
      B: {
        name: "Team B",
        short: "B",
        color: "#f5b50a",
        players: [],
      },
    };
  }

  async function loadRealSquads() {
    if (!state.matchId) return Promise.resolve();

    return fetch("/api/public/matches/" + state.matchId + "/cricket/squads")
      .then(async function (r) {
        if (!r.ok) {
          var errorText = await r.text();

          console.error("Squad API failed:", {
            status: r.status,
            response: errorText,
          });

          throw new Error("Squad loading failed: " + r.status);
        }

        return r.json();
      })
      .then(function (d) {
        var c = state.cricket;

        root.dataset.teamAId = String(d.teamAId);
        root.dataset.teamBId = String(d.teamBId);

        // Actual team names in scoreboard AND squads popup
        c.teamA.name = d.teamAName;
        c.teamB.name = d.teamBName;

        c.squads.A.name = d.teamAName;
        c.squads.B.name = d.teamBName;

        c.squads.A.short = d.teamAName
          ? d.teamAName.substring(0, 3).toUpperCase()
          : "A";

        c.squads.B.short = d.teamBName
          ? d.teamBName.substring(0, 3).toUpperCase()
          : "B";

        function convertPlayers(players) {
          return (players || []).map(function (p) {
            return {
              id: p.playerId,
              name: p.fullName,
              role: p.roleInTeam || "",
              roleInTeam: p.roleInTeam,
              jerseyNumber: p.jerseyNumber,
              profileImage: p.profileImage,

              // Restore actual player status from backend
              status: p.dismissed ? "out" : p.currentlyBatting ? "bat" : "yet",

              runs: p.runs != null ? p.runs : 0,
              balls: p.ballsFaced != null ? p.ballsFaced : 0,

              how: p.dismissed
                ? p.dismissalType === "CAUGHT"
                  ? "Caught by " +
                    (p.fielderName || "Unknown fielder") +
                    (p.bowlerName ? ", bowled by " + p.bowlerName : "")
                  : p.dismissalType
                : p.currentlyBatting
                ? "NOT OUT"
                : "",
            };
          });
        }

        c.squads.A.players = convertPlayers(d.teamASquad);
        c.squads.B.players = convertPlayers(d.teamBSquad);

        // Identify the batting team from actual batter IDs
        var strikerId = c.striker && c.striker.id;
        var nonStrikerId = c.nonStriker && c.nonStriker.id;

        function findTeamForPlayer(playerId) {
          if (playerId == null) return null;

          if (
            c.squads.A.players.some(function (p) {
              return String(p.id) === String(playerId);
            })
          )
            return "A";

          if (
            c.squads.B.players.some(function (p) {
              return String(p.id) === String(playerId);
            })
          )
            return "B";

          return null;
        }

        c.battingTeamKey =
          findTeamForPlayer(strikerId) ||
          findTeamForPlayer(nonStrikerId) ||
          c.battingTeamKey;

        // Mark the actual batters at the crease
        [c.striker, c.nonStriker].forEach(function (b) {
          if (!b || b.id == null) return;

          var teamKey = findTeamForPlayer(b.id);
          if (!teamKey) return;

          var player = c.squads[teamKey].players.find(function (p) {
            return String(p.id) === String(b.id);
          });

          if (player && player.status !== "out") {
            player.status = "bat";
            player.runs = b.runs || 0;
            player.balls = b.balls || 0;
            player.how = "NOT OUT";
          }
        });

        console.log("Actual batting team:", c.battingTeamKey);
        console.log("Actual Team A:", c.squads.A);
        console.log("Actual Team B:", c.squads.B);
      })
      .catch(function (e) {
        console.error("Could not load real squads:", e);
        throw e;
      });
  }

  function kbTeam(name, short, color, rows) {
    return {
      name: name,
      short: short,
      color: color,
      players: rows.map(function (r, i) {
        return {
          id: i + 1,
          name: r[0],
          role: r[1],
          on: r[2] !== 0,
          out: false,
          outSeq: 0,
        };
      }),
    };
  }
  function kabaddiSquads() {
    var sq = {
      A: kbTeam("Bengal Warriors", "BEN", "#16a34a", [
        ["P. Narwal", "Raider"],
        ["M. Singh", "Raider"],
        ["S. Kumar", "All-rounder"],
        ["R. Das", "Defender"],
        ["A. Sheikh", "Defender"],
        ["V. Roy", "Defender"],
        ["K. Paul", "Defender"],
        ["D. Ghosh", "Raider", 0],
        ["T. Sen", "Defender", 0],
      ]),
      B: kbTeam("Patna Pirates", "PAT", "#7c3aed", [
        ["S. Goyat", "Raider"],
        ["N. Kumar", "Raider"],
        ["A. Yadav", "All-rounder"],
        ["M. Khan", "Defender"],
        ["R. Jha", "Defender"],
        ["V. Mishra", "Raider"],
        ["D. Singh", "Defender"],
        ["P. Thakur", "Defender", 0],
      ]),
    };
    // starting position: some players already out (order = revival order)
    function markOut(L, idx, seq) {
      var p = sq[L].players[idx];
      p.out = true;
      p.outSeq = seq;
    }
    markOut("A", 6, 1);
    markOut("B", 5, 2);
    markOut("B", 6, 3);
    return sq;
  }
  function fbTeam(name, short, color, rows) {
    return {
      name: name,
      short: short,
      color: color,
      players: rows.map(function (r, i) {
        return {
          id: i + 1,
          name: r[0],
          pos: r[1],
          no: r[2],
          on: r[3] !== 0,
          sentOff: false,
        };
      }),
    };
  }
  function footballSquads() {
    return {
      A: fbTeam("FC Union", "UNI", "#dc2626", [
        ["Keller", "GK", 1],
        ["Brandt", "DEF", 2],
        ["Vogel", "DEF", 4],
        ["Hahn", "DEF", 5],
        ["Roth", "DEF", 3],
        ["Meyer", "MID", 8],
        ["Lang", "MID", 6],
        ["Beck", "MID", 10],
        ["Kraus", "FWD", 7],
        ["Wolf", "FWD", 9],
        ["Stein", "FWD", 11],
        ["Fuchs", "SUB", 12, 0],
        ["Pohl", "SUB", 14, 0],
        ["Arnold", "SUB", 20, 0],
      ]),
      B: fbTeam("Athletic Rovers", "ATR", "#0ea5e9", [
        ["Hall", "GK", 1],
        ["Cole", "DEF", 2],
        ["Reid", "DEF", 5],
        ["Shaw", "DEF", 4],
        ["Dunn", "DEF", 3],
        ["Webb", "MID", 8],
        ["Page", "MID", 6],
        ["Hunt", "MID", 10],
        ["Cross", "FWD", 7],
        ["Ford", "FWD", 9],
        ["Lowe", "FWD", 11],
        ["Gray", "SUB", 12, 0],
        ["Marsh", "SUB", 14, 0],
      ]),
    };
  }
  function createState() {
    return {
      matchId: (root && root.dataset.matchId) || "",
      matchName: (root && root.dataset.matchName) || "",
      scorekeeper: (root && root.dataset.scorekeeper) || "",
      sport: "cricket",
      status: "live",
      online: typeof navigator !== "undefined" ? navigator.onLine : true,
      queuedCount: 0,
      cricket: withSquads(initialCricket(), cricketSquads()),
      kabaddi: withSquads(initialKabaddi(), kabaddiSquads()),
      football: withSquads(initialFootball(), footballSquads()),
      started: false,
      startDialog: null,
      history: [],
      eventLog: [],
      pendingConfirm: null,
      picker: null,
      toss: { cricket: null, kabaddi: null, football: null },
      tossDialog: null,
    };
  }

  /* ---------------- MATCH RULES (saved by the Match Rules tab) ---------------- */
  function applyCricketRules(c, r) {
    if (!r) return;
    if (Number(r.overs) > 0) c.oversLimit = Number(r.overs);
    if (Number(r.maxWickets) > 0) c.maxWickets = Number(r.maxWickets);
    else if (Number(r.players) > 1) c.maxWickets = Number(r.players) - 1;
    if (Number(r.maxOversPerBowler) > 0)
      c.maxOversPerBowler = Number(r.maxOversPerBowler);
    c.rules = r;
  }

  function loadMatchRules(d) {
    var c = state.cricket;

    // 1) the match state from the server already carries the rules
    if (d && d.rules) {
      try {
        applyCricketRules(
          c,
          typeof d.rules === "string" ? JSON.parse(d.rules) : d.rules
        );
      } catch (e) {
        console.warn("Bad rules JSON", e);
      }
      return Promise.resolve();
    }

    // 3) fallback: rules saved in this browser by the Match Rules tab
    function fromLocal() {
      try {
        var tidEl = document.getElementById("tournamentId");
        var rootEl = document.getElementById("scorekeeperRoot");
        var tid =
          (tidEl && tidEl.value) ||
          (rootEl && rootEl.getAttribute("data-tournament-id")) ||
          "";
        if (!tid) return;
        var raw = localStorage.getItem("cc_match_rules_" + tid);
        var saved = raw ? JSON.parse(raw) : null;
        if (saved && saved.sport === "cricket" && saved.rules)
          applyCricketRules(c, saved.rules);
      } catch (e) {
        /* ignore */
      }
    }

    if (!state.matchId) {
      fromLocal();
      return Promise.resolve();
    }

    // 2) ask the server for the match rules
    return fetch("/api/public/matches/" + state.matchId + "/rules")
      .then(function (r) {
        if (!r.ok) throw new Error("no rules endpoint");
        return r.json();
      })
      .then(function (data) {
        var rules = data.rules || data;
        applyCricketRules(
          c,
          typeof rules === "string" ? JSON.parse(rules) : rules
        );
      })
      .catch(fromLocal);
  }

  function loadRealMatch() {
    if (!state.matchId) return Promise.resolve();

    return fetch("/api/public/matches/" + state.matchId + "/cricket/state")
      .then(function (r) {
        if (!r.ok) throw new Error("state load failed");
        return r.json();
      })
      .then(function (d) {
        var c = state.cricket;

        // Store actual database team IDs
        root.dataset.teamAId = d.teamAId != null ? String(d.teamAId) : "";

        root.dataset.teamBId = d.teamBId != null ? String(d.teamBId) : "";

        console.log("Loaded Team A ID:", root.dataset.teamAId);
        console.log("Loaded Team B ID:", root.dataset.teamBId);

        // Reset demo scores for both teams
        c.teamA.score = 0;
        c.teamA.wickets = 0;
        c.teamA.overs = "0.0";

        c.teamB.score = 0;
        c.teamB.wickets = 0;
        c.teamB.overs = "0.0";

        // Reset demo player information
        c.striker = {
          name: "—",
          runs: 0,
          balls: 0,
        };

        c.nonStriker = {
          name: "—",
          runs: 0,
          balls: 0,
        };

        c.bowler = {
          name: "—",
          balls: 0,
          runs: 0,
          wickets: 0,
        };

        // Reset demo over information
        c.previousOvers = [];
        c.currentOverBalls = [];

        // Reset toss
        state.toss[state.sport] = null;

        // Reset match started state
        state.started = false;

        c.target = d.target || 0;
        c.innings = d.inningsNumber || 1;

        c.latestEventId = d.latestEventId || null;
        state.status = d.matchStatus === "COMPLETED" ? "completed" : "live";

        // Load actual striker
        if (d.currentStriker) {
          c.striker = {
            id: d.currentStriker.playerId,
            name: d.currentStriker.playerName,
            runs: d.currentStriker.runs || 0,
            balls: d.currentStriker.ballsFaced || 0,
          };
        } else {
          c.striker = null;
        }

        // Load actual non-striker
        if (d.currentNonStriker) {
          c.nonStriker = {
            id: d.currentNonStriker.playerId,
            name: d.currentNonStriker.playerName,
            runs: d.currentNonStriker.runs || 0,
            balls: d.currentNonStriker.ballsFaced || 0,
          };
        } else {
          c.nonStriker = null;
        }

        // Load actual bowler
        if (d.currentBowler) {
          c.bowler = {
            id: d.currentBowler.playerId,
            name: d.currentBowler.playerName,
            balls:
              (d.currentBowler.overs || 0) * 6 + (d.currentBowler.balls || 0),
            runs: d.currentBowler.runsConceded || 0,
            wickets: d.currentBowler.wickets || 0,
          };
        } else {
          c.bowler = null;
        }

        // Load actual extras
        c.extras = {
          wide: d.wides || 0,
          noBall: d.noBalls || 0,
          bye: d.byes || 0,
          legBye: d.legByes || 0,
        };

        // Load recent deliveries
        c.currentOverBalls = (d.recentBalls || []).map(function (b) {
          return {
            label: b,
            type: "run",
          };
        });

        console.log("Real cricket scoreboard loaded:", d);

        // Load match rules first, then actual squads
        return loadMatchRules(d)
          .then(loadRealSquads)
          .then(function () {
            // Restore saved toss AFTER actual team names are loaded
            state.toss[state.sport] = null;

            if (d.tossWinnerTeamId != null && d.tossDecision) {
              var winner = null;

              if (String(d.tossWinnerTeamId) === String(d.teamAId)) {
                winner = "A";
              } else if (String(d.tossWinnerTeamId) === String(d.teamBId)) {
                winner = "B";
              }

              if (winner) {
                var teams = tossTeams(state.sport);
                var options = tossOptions(state.sport);

                var selectedOption = options.find(function (o) {
                  return o.value === d.tossDecision;
                });

                state.toss[state.sport] = {
                  winner: winner,
                  tossWinnerTeamId: d.tossWinnerTeamId,
                  tossDecision: d.tossDecision,
                  text:
                    teams[winner].name +
                    " won the toss and chose: " +
                    (selectedOption ? selectedOption.label : d.tossDecision),
                };

                console.log("Restored saved toss:", state.toss[state.sport]);
              }
            }

            // Identify the actual batting team
            c.battingTeamKey =
              d.battingTeam === c.teamA.name
                ? "A"
                : d.battingTeam === c.teamB.name
                ? "B"
                : null;

            // Load the current innings score into the actual batting team
            if (c.battingTeamKey === "A") {
              c.teamA.score = d.totalRuns != null ? d.totalRuns : 0;
              c.teamA.wickets = d.wickets != null ? d.wickets : 0;
              c.teamA.overs = (d.overs || 0) + "." + (d.balls || 0);
            } else if (c.battingTeamKey === "B") {
              c.teamB.score = d.totalRuns != null ? d.totalRuns : 0;
              c.teamB.wickets = d.wickets != null ? d.wickets : 0;
              c.teamB.overs = (d.overs || 0) + "." + (d.balls || 0);
            } else {
              console.error(
                "Could not identify the batting team:",
                d.battingTeam
              );
            }

            if (d.inningsNumber === 2 && c.battingTeamKey) {
              var firstTeam = c.battingTeamKey === "A" ? c.teamB : c.teamA;

              firstTeam.score = d.firstInningsTotalRuns || 0;
              firstTeam.wickets = d.firstInningsWickets || 0;
              firstTeam.overs =
                (d.firstInningsOvers || 0) + "." + (d.firstInningsBalls || 0);
            }

            c.legalBalls = (d.overs || 0) * 6 + (d.balls || 0);

            // Check whether an incoming batter is required
            var needsOpeners =
              d.matchStatus === "LIVE" &&
              d.inningsNumber === 2 &&
              !d.currentStriker &&
              !d.currentNonStriker;

            var needsIncomingBatter =
              d.matchStatus === "LIVE" && !needsOpeners && !d.currentStriker;

            c.awaitingBatter = needsIncomingBatter;
            c.awaitingSlot = needsIncomingBatter ? "striker" : null;

            state.startDialog = needsOpeners
              ? {
                  striker: "",
                  nonStriker: "",
                  bowler: "",
                  error: "",
                  battingKey: c.battingTeamKey,
                  bowlingKey: c.battingTeamKey === "A" ? "B" : "A",
                  secondInnings: true,
                }
              : null;

            // Keep match active while waiting for the next batter
            state.matchState = d;

            state.started = d.matchStatus === "LIVE";

            c.awaitingBatter = needsIncomingBatter;

            c.awaitingSlot = !d.currentStriker
              ? "striker"
              : !d.currentNonStriker
              ? "non-striker"
              : null;

            // Check whether the next bowler is required
            var needsNextBowler =
              d.matchStatus === "LIVE" &&
              !needsIncomingBatter &&
              d.awaitingNextBowler === true;

            c.awaitingBowler = needsNextBowler;

            console.log("Striker:", c.striker);
            console.log("Non-striker:", c.nonStriker);
            console.log("Bowler:", c.bowler);
            console.log("Actual Team A:", c.teamA.name);
            console.log("Actual Team B:", c.teamB.name);
            console.log("Batting team:", c.battingTeamKey);
            console.log("Awaiting incoming batter:", needsIncomingBatter);
            console.log("Final restored toss:", state.toss[state.sport]);

            // Refresh scoreboard after all data is loaded
            render();

            // Automatically open the required selection popup
            if (needsIncomingBatter && !window.__ccIncomingBatterPopupOpen) {
              window.__ccIncomingBatterPopupOpen = true;
              openSquads("cricket");
            } else if (needsNextBowler) {
              state.picker = bowlerPicker();
              render();
            }
          });
      })
      .catch(function (e) {
        console.warn("Could not load real match:", e);
      });
  }

  /* ---------------- Log / history ---------------- */
  function logEvent(label, detail, highlight) {
    state.eventLog.unshift({
      id: eventIdCounter++,
      time: nowLabel(),
      label: label,
      detail: detail,
      highlight: !!highlight,
    });
    if (state.eventLog.length > 40) state.eventLog.length = 40;
    if (!state.online) state.queuedCount++;
  }
  function pushHistory(sportName) {
    state.history.push({
      sport: sportName,
      state: clone(state[sportName]),
      status: state.status,
      eventLog: clone(state.eventLog),
      queuedCount: state.queuedCount,
    });
    if (state.history.length > 25) state.history.shift();
  }
  function notice(title, body) {
    state.pendingConfirm = {
      title: title,
      body: body,
      confirmLabel: "OK",
      danger: false,
      kind: "notice",
    };
    render();
  }

  /* =========================================================
     CRICKET
     ========================================================= */
  function swapStrike(c) {
    var x = c.striker;
    c.striker = c.nonStriker;
    c.nonStriker = x;
  }
  function dismissalText(how, bowler, fielder) {
    var f = fielder || "";
    if (how === "Caught") return (f ? "c " + f : "caught") + " b " + bowler;
    if (how === "Stumped") return "st " + (f ? f + " " : "") + "b " + bowler;
    if (how === "Run out") return "run out" + (f ? " (" + f + ")" : "");
    if (how === "LBW") return "lbw b " + bowler;
    if (how === "Hit wicket") return "hit wicket b " + bowler;
    return "b " + bowler;
  }
  // copies live striker / non-striker runs into the squad table
  function syncBatters(c) {
    [c.striker, c.nonStriker].forEach(function (b) {
      c.squads.A.players.forEach(function (p) {
        if (p.name === b.name && p.status === "bat") {
          p.runs = b.runs;
          p.balls = b.balls;
          p.how = "not out";
        }
      });
    });
  }

  function fielderPicker(how) {
    var c = state.cricket;

    var bowlingTeamKey = c.battingTeamKey === "A" ? "B" : "A";

    var opts = c.squads[bowlingTeamKey].players.map(function (p) {
      return {
        label: p.name,
        value: p.id,
      };
    });

    opts.push({ label: "Skip", value: null });

    return {
      kind: "fielder",
      how: how,
      title: how + " — fielder",
      body: "Who took the catch / run out / stumping?",
      options: opts,
    };
  }

  function legalBall(next, label, type) {
    next.legalBalls++;
    next.bowler.balls++;
    next.currentOverBalls.push({ label: label, type: type || "run" });
    if (next.legalBalls % 6 === 0) {
      next.previousOvers.push({
        overNum: Math.floor(next.legalBalls / 6),
        balls: next.currentOverBalls.map(function (b) {
          return b.label;
        }),
      });
      next.currentOverBalls = [];
      swapStrike(next);
      next.lastBowler = next.bowler.name;
      if (next.legalBalls < next.oversLimit * 6) next.awaitingBowler = true;
    }
  }

  function dismissalPicker() {
    return {
      kind: "dismissal",
      title: "How was the batter out?",
      body: "Select the dismissal type.",
      options: [
        "Bowled",
        "Caught",
        "LBW",
        "Run out",
        "Stumped",
        "Hit wicket",
      ].map(function (h) {
        return { label: h, value: h };
      }),
    };
  }
  function extraPicker(type) {
    var cfg = {
      WIDE: {
        title: "Wide",
        body: "Extra runs run in addition to the 1 wide.",
        vals: [0, 1, 2, 3, 4],
      },
      NO_BALL: {
        title: "No ball",
        body: "Runs scored off the bat (plus 1 no ball).",
        vals: [0, 1, 2, 3, 4, 6],
      },
      BYE: {
        title: "Byes",
        body: "How many byes were run?",
        vals: [1, 2, 3, 4],
      },
      LEG_BYE: {
        title: "Leg byes",
        body: "How many leg byes were run?",
        vals: [1, 2, 3, 4],
      },
    }[type];
    return {
      kind: "extra",
      extraType: type,
      title: cfg.title,
      body: cfg.body,
      options: cfg.vals.map(function (v) {
        return { label: String(v), value: v };
      }),
    };
  }

  function bowlerPicker() {
    var c = state.cricket;
    var maxBalls = (c.maxOversPerBowler || Math.ceil(c.oversLimit / 5)) * 6;

    var bowlingTeamKey = c.battingTeamKey === "A" ? "B" : "A";

    var opts = c.squads[bowlingTeamKey].players
      .filter(function (p) {
        // Previous bowler cannot bowl consecutive overs
        if (String(p.id) === String(c.bowler.id)) return false;

        var st = c.bowlers[p.name];
        return !(st && st.balls >= maxBalls);
      })
      .map(function (p) {
        var st = c.bowlers[p.name];

        return {
          label: p.name + (st ? " (" + ov(st.balls) + " ov)" : ""),
          value: String(p.id),
        };
      });

    return {
      kind: "bowler",
      title: "Select next bowler",
      body: "Over complete. Select a different bowler for the next over.",
      options: opts,
    };
  }

  function setBowler(playerId) {
    // flow of working for choosing the next bowler
    // 1. Scorer selects a bowler from the popup.
    // 2. pickerChoose() calls setBowler() with the player's database ID.
    // 3. setBowler() sends that ID to your Spring Boot endpoint.
    // 4. Backend validates and saves the new bowler.
    // 5. loadRealMatch() reloads the updated scoreboard.
    var c = state.cricket;

    if (!c.awaitingBowler) return;

    fetch("/api/scorer/match/" + state.matchId + "/next-bowler", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        playerId: Number(playerId),
      }),
    })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) {
            throw new Error(
              data.message || data.error || "Could not select next bowler"
            );
          }
          return data;
        });
      })
      .then(function () {
        return loadRealMatch();
      })
      .then(function () {
        logEvent("New bowler", state.cricket.bowler.name + " to bowl", true);
        render();
      })
      .catch(function (error) {
        console.error("Next bowler selection failed:", error);

        notice("Bowler selection failed", error.message);

        // Allow the scorer to try again.
        state.cricket.awaitingBowler = true;
        state.picker = bowlerPicker();
        render();
      });
  }

  function checkCricketResult() {
    var c = state.cricket;
    if (c.result) return;
    var a = c.teamA,
      b = c.teamB,
      res = "";
    var maxW = c.maxWickets || 10;
    var inningsEnded = a.wickets >= maxW || c.legalBalls >= c.oversLimit * 6;

    // 1st innings: NEVER declare a winner. Only mark the innings as finished.
    if (c.innings !== 2) {
      if (inningsEnded && !c.inningsOver) {
        c.inningsOver = true;
        c.nextTarget = a.score + 1;
        c.awaitingBowler = false;
        c.awaitingBatter = false;
        logEvent(
          "Innings break",
          a.name +
            " " +
            a.score +
            "/" +
            a.wickets +
            " — target " +
            c.nextTarget,
          true
        );
      }
      return;
    }

    // 2nd innings: a target must exist before anyone can win
    if (!(c.target > 0)) return;

    if (a.score >= c.target) {
      res = a.name + " won by " + plural(maxW - a.wickets, "wicket");
    } else if (inningsEnded) {
      if (a.score === c.target - 1) res = "Match tied";
      else res = b.name + " won by " + plural(c.target - 1 - a.score, "run");
    }
    if (res) {
      c.result = res;
      c.awaitingBowler = false;
      c.awaitingBatter = false;
      state.status = "completed";
      logEvent("Result", res, true);
    }
  }

  function cricketDispatch(action) {
    var c = state.cricket;
    if (action.type === "UNDO_CONFIRM") {
      handleUndoConfirm();
      return;
    }
    if (c.result) {
      notice("Match completed", c.result);
      return;
    }
    if (c.inningsOver) {
      notice(
        "Innings complete",
        c.teamA.name +
          " finished on " +
          c.teamA.score +
          "/" +
          c.teamA.wickets +
          ". The target is " +
          c.nextTarget +
          ". Start the 2nd innings to continue."
      );
      return;
    }
    if (c.awaitingBatter) {
      notice(
        "Select next batter",
        "Choose the next batter from SQUADS before recording another ball."
      );
      return;
    }
    if (c.awaitingBowler) {
      state.picker = bowlerPicker();
      render();
      return;
    }
    // Never allow scoring without all required players
    if (
      ["RUN", "WIDE", "NO_BALL", "BYE", "LEG_BYE", "WICKET_CONFIRM"].includes(
        action.type
      ) &&
      (!c.striker || !c.nonStriker || !c.bowler)
    ) {
      notice(
        "Players missing",
        "Please select the striker, non-striker and bowler before scoring."
      );
      return;
    }
    if (action.type === "WICKET_CONFIRM") {
      state.pendingConfirm = {
        title: "Confirm wicket",
        body:
          "Record a wicket for " +
          c.striker.name +
          "? This ends the batter's innings.",
        confirmLabel: "Confirm wicket",
        danger: true,
        kind: "cricket-wicket",
      };
      render();
      return;
    }
    if (
      action.type === "WIDE" ||
      action.type === "NO_BALL" ||
      action.type === "BYE" ||
      action.type === "LEG_BYE"
    ) {
      state.picker = extraPicker(action.type);
      render();
      return;
    }
    // Send scoring event to backend
    if (action.type === "RUN") {
      var c = state.cricket;

      if (!window.CricketWS || !CricketWS.isConnected()) {
        notice("Connection error", "Scoring server is not connected.");
        return;
      }

      CricketWS.sendBall({
        runsOffBat: Number(action.value) || 0,
        completedRuns: Number(action.value) || 0,
        extraType: "NONE",
        extraRuns: 0,
        wicket: false,
      });

      return;
    }
    applyCricket(action);
  }

  function applyCricket(action) {
    var prev = state.cricket;
    if (prev.awaitingBatter || prev.awaitingBowler || prev.result) return;
    pushHistory("cricket");
    var next = clone(prev),
      v = Number(action.value) || 0,
      legal = true,
      t = action.type;

    if (t === "RUN") {
      next.teamA.score += v;
      next.striker.runs += v;
      next.striker.balls++;
      next.bowler.runs += v;
      legalBall(next, String(v), "run");
      if (v % 2 === 1) swapStrike(next);
      logEvent(
        v === 4 || v === 6 ? "Boundary" : v === 0 ? "Dot ball" : "Run",
        plural(v, "run") + " — " + prev.striker.name,
        v === 4 || v === 6
      );
    } else if (t === "WICKET") {
      var how = action.how || "Bowled",
        outName = prev.striker.name;
      var outRuns = prev.striker.runs,
        outBalls = prev.striker.balls + 1;
      next.teamA.wickets++;
      next.striker.balls++;
      if (how !== "Run out") next.bowler.wickets++;
      legalBall(next, "W", "wicket");
      next.squads.A.players.forEach(function (p) {
        if (p.name === outName) {
          p.status = "out";
          p.runs = outRuns;
          p.balls = outBalls;
          p.how = dismissalText(how, prev.bowler.name, action.fielder);
        }
      });
      if (next.teamA.wickets < (next.maxWickets || 10)) {
        var slot = next.striker.name === outName ? "striker" : "nonStriker";
        var queued = next.squads.A.players.filter(function (p) {
          return p.status === "next";
        })[0];
        if (queued) {
          queued.status = "bat";
          next[slot] = { name: queued.name, runs: 0, balls: 0 };
          next.awaitingBatter = false;
          next.awaitingSlot = null;
        } else {
          next[slot] = { name: "New batter", runs: 0, balls: 0 };
          next.awaitingBatter = true;
          next.awaitingSlot = slot;
        }
      }
      logEvent(
        "Wicket",
        outName + " out (" + how + ") b " + prev.bowler.name,
        true
      );
    } else if (t === "WIDE") {
      var wr = 1 + v;
      next.teamA.score += wr;
      next.bowler.runs += wr;
      next.extras.wide += wr;
      next.currentOverBalls.push({
        label: v ? "Wd+" + v : "Wd",
        type: "extra",
      });
      legal = false;
      if (v % 2 === 1) swapStrike(next);
      logEvent("Wide", "+" + plural(wr, "run") + " — extra");
    } else if (t === "NO_BALL") {
      var nr = 1 + v;
      next.teamA.score += nr;
      next.bowler.runs += nr;
      next.extras.noBall += 1;
      next.striker.runs += v;
      next.striker.balls++;
      next.freeHit = true;
      legal = false;
      next.currentOverBalls.push({
        label: v ? "Nb+" + v : "Nb",
        type: "extra",
      });
      if (v % 2 === 1) swapStrike(next);
      logEvent(
        "No ball",
        "+" + plural(nr, "run") + " — free hit next legal ball"
      );
    } else if (t === "BYE" || t === "LEG_BYE") {
      var br = v || 1;
      next.teamA.score += br;
      next.striker.balls++;
      next.extras[t === "BYE" ? "bye" : "legBye"] += br;
      legalBall(next, (t === "BYE" ? "B" : "Lb") + (br > 1 ? br : ""), "extra");
      if (br % 2 === 1) swapStrike(next);
      logEvent(
        t === "BYE" ? "Bye" : "Leg bye",
        "+" + plural(br, "run") + " — extra"
      );
    } else if (t === "SWAP_STRIKE") {
      swapStrike(next);
      legal = false;
      logEvent("Strike swapped", next.striker.name + " on strike");
    } else {
      state.history.pop();
      return;
    }

    if (legal && prev.freeHit) next.freeHit = false;
    syncBatters(next);
    state.cricket = next;
    checkCricketResult();
    render();

    var c = state.cricket;
    if (state.status === "live" && !c.result) {
      if (c.awaitingBatter) openSquads("cricket");
      else if (c.awaitingBowler) {
        state.picker = bowlerPicker();
        render();
      }
    }
  }

  /* =========================================================
     KABADDI
     ========================================================= */
  /* ---- helpers (team keys are "A" / "B") ---- */
  function otherL(L) {
    return L === "A" ? "B" : "A";
  }
  function kbTeamObj(k, L) {
    return L === "A" ? k.teamA : k.teamB;
  }
  function kbFindPlayer(k, L, id) {
    return (
      k.squads[L].players.filter(function (p) {
        return p.id === id;
      })[0] || null
    );
  }
  function onMatPlayers(k, L) {
    return k.squads[L].players.filter(function (p) {
      return p.on && !p.out;
    });
  }
  function activeCount(k, L) {
    return onMatPlayers(k, L).length;
  }
  function setRaider(k, p) {
    k.raiderId = p ? p.id : null;
    k.raider = p ? p.name : "—";
  }
  // players go out; remembers the order so the first one out is the first one revived
  function setOutIds(k, L, ids) {
    var names = [];
    ids.forEach(function (id) {
      var p = kbFindPlayer(k, L, id);
      if (p && p.on && !p.out) {
        p.out = true;
        k.outSeq++;
        p.outSeq = k.outSeq;
        names.push(p.name);
      }
    });
    return names;
  }
  function reviveN(k, L, n) {
    var outs = k.squads[L].players
      .filter(function (p) {
        return p.on && p.out;
      })
      .sort(function (a, b) {
        return a.outSeq - b.outSeq;
      });
    var names = [];
    for (var i = 0; i < n && i < outs.length; i++) {
      outs[i].out = false;
      outs[i].outSeq = 0;
      names.push(outs[i].name);
    }
    return names;
  }
  function reviveAll(k, L) {
    k.squads[L].players.forEach(function (p) {
      p.out = false;
      p.outSeq = 0;
    });
  }
  function rotateRaid(k) {
    k.raidingTeam = otherL(k.raidingTeam);
    k.raidTimeLeft = k.raidTimeLimit || 0; // fresh raid clock for every new raid
    k.raidTimeUp = false;
    k.raidTimerPaused = false;
    var onMat = onMatPlayers(k, k.raidingTeam);
    if (!onMat.length) {
      setRaider(k, null);
      return;
    }
    var idx = k.raiderIdx[k.raidingTeam] || 0;
    setRaider(k, onMat[idx % onMat.length]);
    k.raiderIdx[k.raidingTeam] = idx + 1;
  }
  // keep the raider valid (must be a player of the raiding team who is on the mat)
  function ensureRaider(k) {
    var p =
      k.raiderId != null ? kbFindPlayer(k, k.raidingTeam, k.raiderId) : null;
    if (p && p.on && !p.out) return;
    setRaider(k, onMatPlayers(k, k.raidingTeam)[0] || null);
  }
  function endRaid(k) {
    k.raidNumber++;
    k.doOrDie = false;
    rotateRaid(k);
  }
  function autoAllOut(k, loserL, winnerL) {
    if (activeCount(k, loserL) > 0) return;
    if (
      !k.squads[loserL].players.some(function (p) {
        return p.on;
      })
    )
      return;
    kbTeamObj(k, winnerL).score += 2;
    reviveAll(k, loserL);
    logEvent("All out", kbTeamObj(k, loserL).name + " all out (+2)", true);
  }

  /* ---- pickers ---- */
  function playerOptions(list) {
    return list.map(function (p) {
      return { label: p.name + (p.role ? " · " + p.role : ""), value: p.id };
    });
  }
  function touchPicker(isSuper) {
    var k = state.kabaddi,
      defL = otherL(k.raidingTeam),
      opts = playerOptions(onMatPlayers(k, defL));
    return {
      kind: "kb-touch",
      multi: true,
      isSuper: !!isSuper,
      title: isSuper ? "Super raid (3+ touch points)" : "Raid point",
      body:
        k.raider +
        " is raiding. Select every defender the raider touched — they all go out." +
        (isSuper ? " Select at least 3." : ""),
      showBonus: true,
      bonus: false,
      selected: [],
      options: opts,
    };
  }
  function tacklePicker() {
    var k = state.kabaddi,
      defL = otherL(k.raidingTeam);
    return {
      kind: "kb-tackle",
      multi: true,
      title: "Tackle point",
      body:
        "Who tackled " +
        k.raider +
        "? Select the defender(s) — the raider goes out.",
      showBonus: false,
      selected: [],
      options: playerOptions(onMatPlayers(k, defL)),
    };
  }
  function raiderPicker() {
    var k = state.kabaddi;
    return {
      kind: "kb-raider",
      title: "Select raider",
      body: kbTeamObj(k, k.raidingTeam).name + " — choose who raids next.",
      options: onMatPlayers(k, k.raidingTeam).map(function (p) {
        return {
          label: p.name + (p.id === k.raiderId ? " (current)" : ""),
          value: p.id,
        };
      }),
    };
  }
  function technicalPicker() {
    var k = state.kabaddi;
    return {
      kind: "kb-tech",
      title: "Technical point",
      body: "Which team gets the technical point?",
      options: [
        { label: k.teamA.name, value: "A" },
        { label: k.teamB.name, value: "B" },
      ],
    };
  }
  function setKabaddiRaider(id) {
    var k = state.kabaddi,
      p = kbFindPlayer(k, k.raidingTeam, id);
    if (!p || !p.on || p.out) return;
    pushHistory("kabaddi");
    setRaider(state.kabaddi, p);
    logEvent(
      "Raider selected",
      p.name + " — " + kbTeamObj(k, k.raidingTeam).name
    );
    render();
  }

  function kabaddiDispatch(action) {
    if (action.type === "UNDO_CONFIRM") {
      handleUndoConfirm();
      return;
    }
    if (action.type === "ALL_OUT_CONFIRM") {
      state.pendingConfirm = {
        title: "Confirm all out",
        body: "Mark the defending team all out? This awards 2 points to the raiding team and brings back all defending players.",
        confirmLabel: "Confirm all out",
        danger: false,
        kind: "kabaddi-allout",
      };
      render();
      return;
    }
    var k = state.kabaddi,
      t = action.type,
      defL = otherL(k.raidingTeam);

    if (
      t === "RAID_POINT" ||
      t === "SUPER_RAID" ||
      t === "TACKLE_POINT" ||
      t === "CHANGE_RAIDER"
    ) {
      ensureRaider(k);
      if (!k.raiderId) {
        notice(
          "No raider on the mat",
          "The raiding team has nobody on the mat. Bring a player to the mat from SQUADS or use Switch raid team."
        );
        return;
      }
      if (t === "CHANGE_RAIDER") {
        state.picker = raiderPicker();
        render();
        return;
      }
      if (!activeCount(k, defL)) {
        notice(
          "No defenders on the mat",
          "The defending team has nobody on the mat. Use All out or fix the squads first."
        );
        return;
      }
      state.picker =
        t === "TACKLE_POINT" ? tacklePicker() : touchPicker(t === "SUPER_RAID");
      render();
      return;
    }
    if (t === "TECHNICAL_POINT") {
      state.picker = technicalPicker();
      render();
      return;
    }
    applyKabaddi(action);
  }

  function applyKabaddi(action) {
    pushHistory("kabaddi");
    var next = clone(state.kabaddi),
      raidL = next.raidingTeam,
      defL = otherL(raidL),
      raidTeam = kbTeamObj(next, raidL),
      defTeam = kbTeamObj(next, defL),
      t = action.type;

    if (t === "RAID_POINT") {
      var bonus = !!action.bonus,
        outNames = setOutIds(next, defL, action.touched || []),
        n = outNames.length + (bonus ? 1 : 0);
      if (n < 1) {
        state.history.pop();
        return;
      }
      raidTeam.score += n;
      var back = reviveN(next, raidL, n);
      logEvent(
        outNames.length >= 3 ? "Super raid" : "Raid point",
        raidTeam.name +
          " — " +
          next.raider +
          " (" +
          plural(n, "point") +
          (outNames.length ? "; out: " + outNames.join(", ") : "") +
          (bonus ? "; bonus" : "") +
          (back.length ? "; back: " + back.join(", ") : "") +
          ")",
        true
      );
      autoAllOut(next, defL, raidL);
      endRaid(next);
    } else if (t === "TACKLE_POINT") {
      var raiderP = kbFindPlayer(next, raidL, next.raiderId);
      if (!raiderP) {
        state.history.pop();
        return;
      }
      var tacklers = (action.tacklers || [])
        .map(function (id) {
          var d = kbFindPlayer(next, defL, id);
          return d ? d.name : "";
        })
        .filter(Boolean);
      setOutIds(next, raidL, [raiderP.id]);
      defTeam.score++;
      var back2 = reviveN(next, defL, 1);
      logEvent(
        "Tackle point",
        defTeam.name +
          " — " +
          (tacklers.join(", ") || "defence") +
          " tackled " +
          raiderP.name +
          (back2.length ? " (back: " + back2.join(", ") + ")" : ""),
        true
      );
      autoAllOut(next, raidL, defL);
      endRaid(next);
    } else if (t === "EMPTY_RAID") {
      if (next.doOrDie) {
        var dp = kbFindPlayer(next, raidL, next.raiderId);
        if (dp) setOutIds(next, raidL, [dp.id]);
        defTeam.score++;
        var back3 = reviveN(next, defL, 1);
        logEvent(
          "Do-or-die failed",
          next.raider +
            " is out, " +
            defTeam.name +
            " +1" +
            (back3.length ? " (back: " + back3.join(", ") + ")" : ""),
          true
        );
        autoAllOut(next, raidL, defL);
      } else {
        logEvent("Empty raid", raidTeam.name + " — " + next.raider);
      }
      endRaid(next);
    } else if (t === "BONUS") {
      raidTeam.score++;
      var back4 = reviveN(next, raidL, 1);
      logEvent(
        "Bonus point",
        raidTeam.name +
          " — " +
          next.raider +
          (back4.length ? " (back: " + back4.join(", ") + ")" : "")
      );
      endRaid(next);
    } else if (t === "ALL_OUT") {
      raidTeam.score += 2;
      reviveAll(next, defL);
      logEvent("All out", defTeam.name + " all out (+2)", true);
    } else if (t === "TECHNICAL_POINT") {
      var tl = action.team === "B" ? "B" : "A";
      kbTeamObj(next, tl).score++;
      logEvent("Technical point", kbTeamObj(next, tl).name);
    } else if (t === "DO_OR_DIE") {
      next.doOrDie = !next.doOrDie;
      logEvent(
        "Do-or-die",
        next.doOrDie ? "Next raid marked do-or-die" : "Do-or-die cleared"
      );
    } else if (t === "TIMEOUT") {
      var tkL =
          action.team === "A" || action.team === "B" ? action.team : raidL,
        tk = kbTeamObj(next, tkL);
      if (tk.timeouts > 0) {
        tk.timeouts--;
        logEvent("Timeout", tk.name);
      } else {
        state.history.pop();
        return;
      }
    } else if (t === "SWITCH_RAID_TEAM") {
      rotateRaid(next);
      logEvent(
        "Raid team switched",
        kbTeamObj(next, next.raidingTeam).name + " — " + next.raider
      );
    } else if (t === "TOGGLE_CLOCK") {
      if (next.timeRemainingSeconds > 0) next.running = !next.running;
      logEvent(
        next.running ? "Clock resumed" : "Clock paused",
        clockLabel(next.timeRemainingSeconds)
      );
    } else if (t === "NEXT_HALF") {
      next.running = false;
      if (next.half === 1) {
        next.half = 2;
        next.timeRemainingSeconds = next.halfLengthSeconds;
        logEvent(
          "Half time",
          next.teamA.name +
            " " +
            next.teamA.score +
            " - " +
            next.teamB.score +
            " " +
            next.teamB.name,
          true
        );
      } else {
        var kres =
          next.teamA.score === next.teamB.score
            ? "Match tied"
            : (next.teamA.score > next.teamB.score
                ? next.teamA.name
                : next.teamB.name) +
              " won by " +
              plural(Math.abs(next.teamA.score - next.teamB.score), "point");
        next.result = kres;
        state.status = "completed";
        logEvent("Full time", kres, true);
      }
    } else {
      state.history.pop();
      return;
    }
    state.kabaddi = next;
    render();
  }

  /* =========================================================
     FOOTBALL
     ========================================================= */
  var SIDE_L = { home: "A", away: "B" };
  function fbPlayers(f, side) {
    return f.squads[SIDE_L[side === "away" ? "away" : "home"]].players;
  }
  function fbOnField(f, side) {
    return fbPlayers(f, side).filter(function (p) {
      return p.on && !p.sentOff;
    });
  }
  function fbBench(f, side) {
    return fbPlayers(f, side).filter(function (p) {
      return !p.on && !p.sentOff;
    });
  }
  function fbFind(f, side, id) {
    return (
      fbPlayers(f, side).filter(function (p) {
        return p.id === id;
      })[0] || null
    );
  }
  function fbName(f, side, id) {
    var p = id != null ? fbFind(f, side, id) : null;
    return p ? p.name : "";
  }
  function fbOptions(list) {
    return list.map(function (p) {
      return {
        label: "#" + p.no + "  " + p.name + " (" + p.pos + ")",
        value: p.id,
      };
    });
  }
  function fbTeamInfo(f, side) {
    return side === "away" ? f.away : f.home;
  }

  function scorerPicker(side) {
    var f = state.football;
    return {
      kind: "fb-scorer",
      side: side,
      title: "Goal — " + fbTeamInfo(f, side).name,
      body: "Who scored the goal?",
      options: fbOptions(fbOnField(f, side)).concat([
        { label: "Unknown / skip", value: null },
      ]),
    };
  }
  function assistPicker(side, scorerId) {
    var f = state.football;
    return {
      kind: "fb-assist",
      side: side,
      scorerId: scorerId,
      title: "Assist (optional) — " + fbName(f, side, scorerId) + " scored",
      body: "Who gave the assist?",
      options: fbOptions(
        fbOnField(f, side).filter(function (p) {
          return p.id !== scorerId;
        })
      ).concat([{ label: "No assist", value: null }]),
    };
  }
  function ownGoalPicker(side) {
    var f = state.football,
      other = side === "home" ? "away" : "home";
    return {
      kind: "fb-own",
      side: side,
      title: "Own goal — " + fbTeamInfo(f, side).name,
      body:
        "Which " +
        fbTeamInfo(f, side).short +
        " player scored it? The goal counts for " +
        fbTeamInfo(f, other).name +
        ".",
      options: fbOptions(fbOnField(f, side)),
    };
  }
  function cardPicker(side, card) {
    var f = state.football;
    return {
      kind: "fb-card",
      side: side,
      card: card,
      title: card + " — " + fbTeamInfo(f, side).name,
      body: "Who received the " + card.toLowerCase() + "?",
      options: fbOptions(fbOnField(f, side)),
    };
  }
  function subOffPicker(side) {
    var f = state.football;
    return {
      kind: "fb-suboff",
      side: side,
      title: "Substitution — " + fbTeamInfo(f, side).name,
      body: "Which player is going OFF?",
      options: fbOptions(fbOnField(f, side)),
    };
  }
  function subOnPicker(side, offId) {
    var f = state.football;
    return {
      kind: "fb-subon",
      side: side,
      offId: offId,
      title: "Substitution — " + fbTeamInfo(f, side).name,
      body: fbName(f, side, offId) + " goes off. Which substitute comes ON?",
      options: fbOptions(fbBench(f, side)),
    };
  }

  function footballDispatch(action) {
    if (action.type === "UNDO_CONFIRM") {
      handleUndoConfirm();
      return;
    }
    var f = state.football,
      t = action.type,
      side;

    // buttons open a player picker first; the picker (or the squads popup) re-enters with playerId set
    if (t === "GOAL" && action.playerId === undefined) {
      side = action.side === "away" ? "away" : "home";
      if (!fbOnField(f, side).length) {
        notice("No players on the field", "Add players from SQUADS first.");
        return;
      }
      state.picker = scorerPicker(side);
      render();
      return;
    }
    if (t === "OWN_GOAL" && action.playerId === undefined) {
      side = f.selectedSide;
      if (!fbOnField(f, side).length) {
        notice("No players on the field", "Add players from SQUADS first.");
        return;
      }
      state.picker = ownGoalPicker(side);
      render();
      return;
    }
    if (t === "CARD" && action.playerId === undefined) {
      side = action.side || f.selectedSide;
      if (!fbOnField(f, side).length) {
        notice("No players on the field", "Add players from SQUADS first.");
        return;
      }
      state.picker = cardPicker(side, action.card);
      render();
      return;
    }
    if (t === "SUBSTITUTION" && action.offId === undefined) {
      side = f.selectedSide;
      if (!fbBench(f, side).length) {
        notice(
          "No substitutes available",
          "There is nobody left on the bench for " +
            fbTeamInfo(f, side).name +
            "."
        );
        return;
      }
      state.picker = subOffPicker(side);
      render();
      return;
    }
    applyFootball(action);
  }

  function applyFootball(action) {
    pushHistory("football");
    var next = clone(state.football),
      cl = clockLabel(next.seconds),
      t = action.type;
    if (t === "GOAL") {
      var key = action.side === "away" ? "away" : "home",
        scorer = fbName(next, key, action.playerId),
        assist = fbName(next, key, action.assistId);
      next[key].score++;
      next.events.unshift({
        time: cl,
        type: "Goal",
        team:
          next[key].short +
          (scorer ? " · " + scorer : "") +
          (assist ? " (assist " + assist + ")" : ""),
      });
      logEvent(
        "Goal",
        (scorer ? scorer + " — " : "") +
          next[key].name +
          (assist ? " (assist: " + assist + ")" : ""),
        true
      );
    } else if (t === "OWN_GOAL") {
      var ogSide = action.side || next.selectedSide,
        scoringSide = ogSide === "home" ? "away" : "home",
        ogName = fbName(next, ogSide, action.playerId);
      next[scoringSide].score++;
      next.events.unshift({
        time: cl,
        type: "Own goal",
        team: next[ogSide].short + (ogName ? " · " + ogName : ""),
      });
      logEvent(
        "Own goal",
        (ogName ? ogName + " — " : "") +
          next[ogSide].name +
          " (counts for " +
          next[scoringSide].name +
          ")",
        true
      );
    } else if (t === "CARD") {
      var cardSide = action.side || next.selectedSide,
        short = next[cardSide].short,
        cardPlayer =
          action.playerId != null
            ? fbFind(next, cardSide, action.playerId)
            : null,
        cname = cardPlayer ? cardPlayer.name : "",
        sendOff = action.card === "Red card";
      next.events.unshift({
        time: cl,
        type: action.card,
        team: short + (cname ? " · " + cname : ""),
      });
      logEvent(action.card, (cname ? cname + " — " : "") + short);
      if (action.card === "Yellow card" && cardPlayer) {
        var ck = cardSide + ":" + cardPlayer.id;
        next.cards[ck] = (next.cards[ck] || 0) + 1;
        if (next.cards[ck] >= 2) {
          sendOff = true;
          next.events.unshift({
            time: cl,
            type: "Red card",
            team: short + " · " + cname + " (2nd yellow)",
          });
          logEvent("Red card", cname + " — " + short + " (2nd yellow)", true);
        }
      }
      if (sendOff && cardPlayer) {
        cardPlayer.on = false;
        cardPlayer.sentOff = true;
      }
    } else if (t === "SUBSTITUTION") {
      var subSide = action.side || next.selectedSide,
        off = fbFind(next, subSide, action.offId),
        on = fbFind(next, subSide, action.onId);
      if (!off || !on || !off.on || on.on || on.sentOff) {
        state.history.pop();
        return;
      }
      off.on = false;
      on.on = true;
      next.events.unshift({
        time: cl,
        type: "Substitution",
        team: next[subSide].short + " · " + off.name + " → " + on.name,
      });
      logEvent(
        "Substitution",
        next[subSide].name + ": " + off.name + " off, " + on.name + " on"
      );
    } else if (t === "EVENT") {
      var short2 =
        next.selectedSide === "home" ? next.home.short : next.away.short;
      next.events.unshift({ time: cl, type: action.event, team: short2 });
      logEvent(action.event, short2);
    } else if (t === "SELECT_SIDE") {
      next.selectedSide = action.side === "away" ? "away" : "home";
    } else if (t === "TOGGLE_CLOCK") {
      next.running = !next.running;
      logEvent(next.running ? "Clock resumed" : "Clock paused", cl);
    } else if (t === "ADD_TIME") {
      next.addedTime++;
      logEvent("Stoppage time", "+" + next.addedTime + " min announced");
    } else if (t === "NEXT_HALF") {
      next.running = false;
      if (next.half === 1) {
        next.half = 2;
        next.seconds = 45 * 60;
        next.addedTime = 0;
        logEvent(
          "Half time",
          next.home.name +
            " " +
            next.home.score +
            " - " +
            next.away.score +
            " " +
            next.away.name,
          true
        );
      } else {
        var fres =
          next.home.score === next.away.score
            ? "Match drawn"
            : (next.home.score > next.away.score
                ? next.home.name
                : next.away.name) +
              " won " +
              Math.max(next.home.score, next.away.score) +
              "-" +
              Math.min(next.home.score, next.away.score);
        next.result = fres;
        state.status = "completed";
        logEvent("Full time", fres, true);
      }
    } else {
      state.history.pop();
      return;
    }
    if (next.events.length > 40) next.events.length = 40;
    state.football = next;
    render();
  }

  /* =========================================================
     UNDO
     ========================================================= */

  function handleUndoConfirm() {
    // For live cricket, use the latest ball from backend state
    if (state.sport === "cricket" && state.cricket.latestEventId) {
      var last =
        state.cricket.recentBalls && state.cricket.recentBalls.length > 0
          ? state.cricket.recentBalls[0]
          : null;

      state.pendingConfirm = {
        title: "Undo last ball",
        body: last
          ? "Undo: " +
            (last.label || "Ball") +
            (last.detail ? " — " + last.detail : "")
          : "Undo the last recorded ball?",
        confirmLabel: "Undo",
        danger: true,
        kind: "undo",
      };

      render();
      return;
    }

    // Existing local undo check for other sports
    if (!state.history.length) {
      notice("Nothing to undo", "There are no recorded actions to undo.");
      return;
    }

    var last = state.eventLog[0];

    state.pendingConfirm = {
      title: "Undo last action",
      body: last
        ? "Undo: " + last.label + " — " + last.detail
        : "Undo the last recorded action?",
      confirmLabel: "Undo",
      danger: true,
      kind: "undo",
    };

    render();
  }

  function doUndo() {
    var snap = state.history.pop();
    if (!snap) return;
    state[snap.sport] = snap.state;
    state.status = snap.status;
    state.eventLog = snap.eventLog;
    state.queuedCount = snap.queuedCount;
  }

  /* =========================================================
     CCSquads popup
     ========================================================= */
  window.CCSquads = (function () {
    var overlayEl = null;
    function open(opts) {
      close();
      var sport = opts.sport || "cricket",
        dataFn = opts.getData,
        onAction = opts.onAction,
        currentTeam = "A",
        subIn = null,
        selPid = null,
        msg = "";

      // Automatically open the batting team's squad
      if (sport === "cricket") {
        var initialData = dataFn();
        currentTeam = initialData.battingTeam || "A";
      }
      overlayEl = document.createElement("div");
      overlayEl.className = "cc-sq-overlay";

      function renderPlayerDot(p) {
        return (
          '<div class="cc-sq-fbp' +
          (selPid === p.id ? " sel" : "") +
          '" data-pid="' +
          p.id +
          '"><div class="cc-sq-fbdot">' +
          p.no +
          '</div><span class="cc-sq-fbn">' +
          escapeHtml(p.name) +
          "</span></div>"
        );
      }

      function renderModal() {
        if (!overlayEl) return;
        var data = dataFn(),
          teams = data.teams,
          tObj = teams[currentTeam],
          tc = tObj.color || "#ff6a13",
          contentHtml = "";

        if (sport === "cricket") {
          contentHtml =
            '<div class="cc-sq-list">' +
            tObj.players
              .map(function (p, idx) {
                var stClass =
                  p.status === "bat"
                    ? "bat"
                    : p.status === "out"
                    ? "out"
                    : p.status === "next"
                    ? "next"
                    : "";
                var stText =
                  p.status === "bat"
                    ? "BATTING"
                    : p.status === "out"
                    ? "OUT"
                    : p.status === "next"
                    ? "NEXT IN"
                    : "YET TO BAT";
                var tagHtml = p.role
                  ? '<span class="cc-sq-tag ' +
                    escapeHtml(p.role.toLowerCase()) +
                    '">' +
                    escapeHtml(p.role) +
                    "</span>"
                  : "";
                var actionBtn = "";
                if (
                  currentTeam === (data.battingTeam || "A") &&
                  p.status === "yet"
                )
                  actionBtn =
                    '<button class="cc-sq-act" data-pid="' +
                    p.id +
                    '" data-action="next">' +
                    (data.awaiting ? "Send In" : "Send Next") +
                    "</button>";
                else if (
                  currentTeam === (data.battingTeam || "A") &&
                  p.status === "next"
                )
                  actionBtn =
                    '<button class="cc-sq-act red" data-pid="' +
                    p.id +
                    '" data-action="next">Cancel Next</button>';
                var showStats =
                  currentTeam === (data.battingTeam || "A") &&
                  (p.status === "bat" || p.status === "out");
                var howHtml =
                  showStats && p.how
                    ? '<small class="cc-sq-how">' +
                      escapeHtml(p.how) +
                      "</small>"
                    : "";
                var hasStats = p.runs !== undefined && p.runs !== null;
                var scoreHtml =
                  showStats && hasStats
                    ? '<span class="cc-sq-runs"><b>' +
                      p.runs +
                      "</b><small>(" +
                      (p.balls || 0) +
                      ")</small></span>"
                    : "";
                return (
                  '<div class="cc-sq-row ' +
                  stClass +
                  '"><span class="no">' +
                  (idx + 1) +
                  '</span><span class="nm">' +
                  escapeHtml(p.name) +
                  howHtml +
                  "</span>" +
                  tagHtml +
                  scoreHtml +
                  '<span class="cc-sq-st">' +
                  stText +
                  "</span>" +
                  actionBtn +
                  "</div>"
                );
              })
              .join("") +
            "</div>";
        } else if (sport === "kabaddi") {
          contentHtml =
            '<div class="cc-sq-kbgrid">' +
            tObj.players
              .map(function (p) {
                return (
                  '<div class="cc-sq-kb ' +
                  (p.on ? "on" : "") +
                  (p.on && p.out ? " out" : "") +
                  '" data-pid="' +
                  p.id +
                  '" data-action="' +
                  (p.on ? "to_bench" : "to_mat") +
                  '"><div class="ph">' +
                  p.id +
                  '</div><div class="nm">' +
                  escapeHtml(p.name) +
                  '</div><div class="rl">' +
                  escapeHtml(p.role) +
                  (p.on && p.out ? " · OUT" : "") +
                  "</div></div>"
                );
              })
              .join("") +
            "</div>";
        } else if (sport === "football") {
          var starters = tObj.players.filter(function (p) {
              return p.on;
            }),
            subs = tObj.players.filter(function (p) {
              return !p.on && !p.sentOff;
            }),
            selPlayer = starters.filter(function (p) {
              return p.id === selPid;
            })[0],
            actBar = selPlayer
              ? '<div class="cc-sq-actbar"><b>' +
                escapeHtml(selPlayer.name) +
                '</b><button class="cc-sq-act" data-fa="goal">GOAL</button>' +
                '<button class="cc-sq-act" data-fa="yellow" style="background:#facc15;border-color:#facc15;color:#1a1400;">YELLOW CARD</button>' +
                '<button class="cc-sq-act" data-fa="red" style="background:#dc2626;border-color:#dc2626;color:#fff;">RED CARD</button></div>'
              : "";
          contentHtml =
            '<div class="cc-sq-pitch">' +
            ["FWD", "MID", "DEF", "GK"]
              .map(function (pos) {
                return (
                  '<div class="cc-sq-fbline">' +
                  starters
                    .filter(function (p) {
                      return p.pos === pos;
                    })
                    .map(renderPlayerDot)
                    .join("") +
                  "</div>"
                );
              })
              .join("") +
            "</div>" +
            actBar +
            '<div class="cc-sq-bench">' +
            subs
              .map(function (p) {
                return (
                  '<div class="cc-sq-chip' +
                  (subIn === p.id ? " sel" : "") +
                  '" data-pid="' +
                  p.id +
                  '" data-action="substitute">' +
                  p.no +
                  ". " +
                  escapeHtml(p.name) +
                  " (" +
                  escapeHtml(p.pos) +
                  ")</div>"
                );
              })
              .join("") +
            '</div><div class="cc-sq-footnote">' +
            (subIn !== null
              ? "Now tap the starter who is going off."
              : "Tap a starter for goal / card actions, or tap a bench player first to make a substitution.") +
            "</div>";
        }

        var alertHtml =
          (data.awaiting
            ? '<div class="cc-sq-alert">Batter is out! Please select the next batter from the squad.</div>'
            : "") +
          (msg ? '<div class="cc-sq-alert">' + escapeHtml(msg) + "</div>" : "");

        overlayEl.innerHTML =
          '<div class="cc-sq-modal"><div class="cc-sq-top"><div class="cc-sq-title">SQUADS MANAGEMENT</div><div class="cc-sq-pills"><button class="cc-sq-pill ' +
          (currentTeam === "A" ? "on" : "") +
          '" data-team="A">' +
          escapeHtml(teams.A.name) +
          '</button><button class="cc-sq-pill ' +
          (currentTeam === "B" ? "on" : "") +
          '" data-team="B">' +
          escapeHtml(teams.B.name) +
          '</button></div><button class="cc-sq-close" aria-label="Close">&times;</button></div>' +
          alertHtml +
          '<div class="cc-sq-tv" style="--tc:' +
          escapeHtml(tc) +
          '"><div class="cc-sq-head"><div class="cc-sq-badge">' +
          escapeHtml(tObj.short) +
          '</div><div><div class="cc-sq-name">' +
          escapeHtml(tObj.name) +
          '</div><div class="cc-sq-sub">Squad Lineup &amp; Actions</div></div></div>' +
          contentHtml +
          '<div class="cc-sq-foot"><span>ChampionCall Match Manager</span><span>Click actions to update match state</span></div></div></div>';
      }

      overlayEl.addEventListener("click", function (e) {
        if (e.target === overlayEl) {
          close();
          return;
        }
        if (e.target.closest(".cc-sq-close")) {
          close();
          return;
        }
        msg = "";

        var pill = e.target.closest("[data-team]");
        if (pill) {
          currentTeam = pill.getAttribute("data-team");
          subIn = null;
          selPid = null;
          renderModal();
          return;
        }

        var fa = e.target.closest("[data-fa]");
        if (fa && selPid !== null) {
          onAction({
            sport: sport,
            team: currentTeam,
            playerId: selPid,
            action: fa.getAttribute("data-fa"),
          });
          selPid = null;
          renderModal();
          return;
        }

        var target = e.target.closest("[data-pid]");
        if (!target) return;
        var pid = parseInt(target.getAttribute("data-pid"), 10),
          act = target.getAttribute("data-action");

        if (sport === "football") {
          if (act === "substitute") {
            subIn = subIn === pid ? null : pid;
            selPid = null;
            renderModal();
            return;
          }
          if (subIn !== null) {
            onAction({
              sport: sport,
              team: currentTeam,
              playerId: subIn,
              outId: pid,
              action: "substitute",
            });
            subIn = null;
            renderModal();
            return;
          }
          selPid = selPid === pid ? null : pid;
          renderModal();
          return;
        }

        if (sport === "kabaddi" && act === "to_mat") {
          var onMat = dataFn().teams[currentTeam].players.filter(function (x) {
            return x.on;
          }).length;
          if (onMat >= 7) {
            msg =
              "Only 7 players can be on the mat. Move someone to the bench first.";
            renderModal();
            return;
          }
        }

        onAction({
          sport: sport,
          team: currentTeam,
          playerId: pid,
          action: act || (sport === "kabaddi" ? "to_mat" : "next"),
        });
        renderModal();
      });

      document.body.appendChild(overlayEl);
      renderModal();
    }
    function close() {
      if (overlayEl && overlayEl.parentNode)
        overlayEl.parentNode.removeChild(overlayEl);
      overlayEl = null;
    }
    return { open: open, close: close };
  })();

  function openSquads(sportName) {
    if (!window.CCSquads || !state) return;

    var sp = sportName || state.sport;

    window.CCSquads.open({
      sport: sp,

      getData: function () {
        var s = state[sp];

        return {
          teams: s.squads,
          battingTeam: sp === "cricket" ? s.battingTeamKey || "A" : null,
          awaiting: sp === "cricket" && !!s.awaitingBatter,
        };
      },

      onAction: squadsAction,
    });
  }

  function squadsAction(a) {
    if (!state) return;
    var s = state[a.sport],
      p =
        s &&
        s.squads[a.team] &&
        s.squads[a.team].players.filter(function (x) {
          return x.id === a.playerId;
        })[0];
    if (!p) return;

    if (a.sport === "cricket" && a.action === "next") {
      if (p.status === "out" || p.status === "bat") return;

      var filling = s.awaitingBatter;
      var battingKey = s.battingTeamKey || "A";

      // Incoming batter selection
      if (filling) {
        // Only select a player from the batting team
        if (a.team !== battingKey) {
          notice("Invalid player", "Select a player from the batting team.");
          return;
        }

        // Prevent duplicate requests
        if (s.incomingBatterPending) return;

        s.incomingBatterPending = true;

        fetch("/api/scorer/match/" + state.matchId + "/incoming-batter", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            playerId: Number(p.id),
          }),
        })
          .then(function (r) {
            return r.json().then(function (data) {
              if (!r.ok) {
                throw new Error(
                  data.error ||
                    data.message ||
                    "Could not select incoming batter"
                );
              }

              return data;
            });
          })
          .then(function (matchState) {
            s.incomingBatterPending = false;

            console.log("Incoming batter selected:", matchState);

            // Close squad popup
            window.CCSquads.close();

            window.__ccIncomingBatterPopupOpen = false;

            // Reload actual match state from database
            return loadRealMatch();
          })
          .catch(function (error) {
            s.incomingBatterPending = false;

            console.error("Incoming batter error:", error);

            notice("Selection failed", error.message);
          });

        return;
      }

      // Normal next-batter queue behaviour
      var wasNext = p.status === "next";

      pushHistory("cricket");

      s.squads[battingKey].players.forEach(function (x) {
        if (x.status === "next") {
          x.status = "yet";
        }
      });

      if (wasNext) {
        logEvent("Next batter cancelled", p.name);
      } else {
        p.status = "next";

        logEvent("Next batter", p.name + " is next in");
      }

      render();
    } else if (a.sport === "kabaddi") {
      var goOn = a.action === "to_mat";
      if (p.on === goOn) return;
      pushHistory("kabaddi");
      p.on = goOn;
      if (!goOn) {
        p.out = false;
        p.outSeq = 0;
      }
      ensureRaider(s);
      logEvent(
        goOn ? "To mat" : "To bench",
        p.name + " — " + kbTeamObj(s, a.team).name
      );
      render();
    } else if (a.sport === "football") {
      var sideKey = a.team === "A" ? "home" : "away";
      if (a.action === "substitute") {
        if (p.on || p.sentOff || a.outId == null) return;
        footballDispatch({
          type: "SUBSTITUTION",
          side: sideKey,
          offId: a.outId,
          onId: p.id,
        });
      } else if (a.action === "goal") {
        footballDispatch({ type: "GOAL", side: sideKey, playerId: p.id });
      } else if (a.action === "yellow" || a.action === "red") {
        footballDispatch({
          type: "CARD",
          side: sideKey,
          card: a.action === "yellow" ? "Yellow card" : "Red card",
          playerId: p.id,
        });
      }
    }
  }

  /* =========================================================
     TOSS
     ========================================================= */
  var TOSS_URL = "/api/scorer/match/{matchId}/toss"; // when backend is ready: "/api/scorer/match/{matchId}/toss"

  function tossTeams(sport) {
    if (sport === "football")
      return { A: state.football.home, B: state.football.away };
    return { A: state[sport].teamA, B: state[sport].teamB };
  }
  function tossTeamId(L) {
    return (root && root.dataset["team" + L + "Id"]) || null;
  }
  function tossOptions(sport) {
    if (sport === "kabaddi")
      return [
        { value: "RAID", label: "Raid first" },
        { value: "COURT", label: "Choose court side" },
      ];
    if (sport === "football")
      return [
        { value: "KICK_OFF", label: "Kick-off" },
        { value: "SIDE", label: "Choose goal end" },
      ];
    return [
      { value: "BAT", label: "Bat first" },
      { value: "BOWL", label: "Bowl first" },
    ];
  }
  function openToss() {
    console.log("Open toss is calledd...");
    console.log("Current sport:", state.sport);
    console.log("Current toss state:", state.toss[state.sport]);

    var done = state.toss[state.sport];

    if (done) {
      notice("Toss recorded", done.text);
      return;
    }

    state.tossDialog = { winner: null, decision: null, error: "" };
    render();
  }
  function swapCricketSides(c) {
    var t = c.teamA;
    c.teamA = c.teamB;
    c.teamB = t;
    var s = c.squads.A;
    c.squads.A = c.squads.B;
    c.squads.B = s;
    c.teamA.score = 0;
    c.teamA.wickets = 0;
    c.teamB.score = 0;
    c.teamB.wickets = 0;
    c.teamB.overs = "0.0";
    c.squads.A.players.forEach(function (p, i) {
      p.status = i < 2 ? "bat" : "yet";
      p.runs = 0;
      p.balls = 0;
      p.how = "";
    });
    c.squads.B.players.forEach(function (p) {
      p.status = "yet";
    });
    c.striker = { name: c.squads.A.players[0].name, runs: 0, balls: 0 };
    c.nonStriker = { name: c.squads.A.players[1].name, runs: 0, balls: 0 };
    c.bowler = {
      name: c.squads.B.players[0].name,
      balls: 0,
      runs: 0,
      wickets: 0,
    };
    c.bowlers = {};
    c.lastBowler = "";
    c.legalBalls = 0;
    c.currentOverBalls = [];
    c.previousOvers = [];
    c.extras = { wide: 0, noBall: 0, bye: 0, legBye: 0 };
    c.freeHit = false;
  }
  function applyTossToMatch(sport, rec) {
    if (sport === "cricket") {
      var battingL = rec.decision === "BAT" ? rec.winner : otherL(rec.winner);
      if (battingL === "B") swapCricketSides(state.cricket); // batting team is always "A" on screen
    } else if (sport === "kabaddi") {
      var k = state.kabaddi;
      k.raidingTeam = rec.decision === "RAID" ? rec.winner : otherL(rec.winner);
      k.raidTimeLeft = k.raidTimeLimit || 0;
      k.raidTimeUp = false;
      setRaider(k, null);
      ensureRaider(k);
    }
  }
  function saveToss() {
    var d = state.tossDialog;
    if (!d) return;
    if (!d.winner) {
      d.error = "Select who won the toss.";
      render();
      return;
    }
    if (!d.decision) {
      d.error = "Select the toss decision.";
      render();
      return;
    }
    var sport = state.sport,
      L = d.winner,
      teams = tossTeams(sport),
      opt = tossOptions(sport).filter(function (o) {
        return o.value === d.decision;
      })[0],
      first = "",
      suffix = "";
    if (sport === "cricket") {
      first = d.decision === "BAT" ? L : otherL(L);
      suffix = " — " + teams[first].name + " bat first";
    } else if (sport === "kabaddi") {
      first = d.decision === "RAID" ? L : otherL(L);
      suffix = " — " + teams[first].name + " raid first";
    } else {
      first = d.decision === "KICK_OFF" ? L : otherL(L);
      suffix = " — " + teams[first].name + " kick off";
    }
    var rec = {
      winner: L,
      tossWinnerTeamId: tossTeamId(L),
      tossDecision: d.decision,
      text: teams[L].name + " won the toss and chose: " + opt.label + suffix,
    };
    function finish() {
      if (!state) return;
      state.toss[sport] = rec;
      state.tossDialog = null;
      applyTossToMatch(sport, rec);
      logEvent("Toss", rec.text, true);
      render();
    }
    if (!TOSS_URL) {
      finish();
      return;
    }
    // fetch(TOSS_URL.replace("{matchId}", state.matchId), {
    //   method: "POST",
    //   headers: { "Content-Type": "application/json" },
    //   body: JSON.stringify({
    //     tossWinnerTeamId: rec.tossWinnerTeamId,
    //     tossDecision: rec.tossDecision,
    //   }),
    // })
    //   .then(function (r) {
    //     if (!r.ok) throw new Error("toss save failed");
    //     finish();
    //   })
    //   .catch(function () {
    //     if (!state || !state.tossDialog) return;
    //     state.tossDialog.error = "Could not save the toss. Try again.";
    //     render();
    //   });
    console.log("Team A ID:", root.dataset.teamAId);
    console.log("Team B ID:", root.dataset.teamBId);
    console.log("Selected toss winner:", L);
    console.log("Toss winner database ID:", rec.tossWinnerTeamId);
    fetch(TOSS_URL.replace("{matchId}", state.matchId), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tossWinnerTeamId: rec.tossWinnerTeamId,
        tossDecision: rec.tossDecision,
      }),
    })
      .then(async function (response) {
        var result = await response.json();

        console.log("TOSS API STATUS:", response.status);
        console.log("TOSS API RESPONSE:", result);

        if (!response.ok) {
          throw new Error(result.error || "Toss save failed");
        }

        finish();
      })
      .catch(function (error) {
        console.error("TOSS ERROR:", error);

        if (!state || !state.tossDialog) return;

        state.tossDialog.error = error.message;
        render();
      });
  }
  function renderToss() {
    var d = state.tossDialog;
    if (!d) return "";
    var teams = tossTeams(state.sport),
      sel = "background:#ff6a13;border-color:#ff6a13;color:#111;";
    function btn(attr, val, label, on) {
      return (
        '<button type="button" ' +
        attr +
        '="' +
        escapeHtml(val) +
        '"' +
        (on ? ' class="cc-pick-sel" style="' + sel + '"' : "") +
        ">" +
        (on ? "✓ " : "") +
        escapeHtml(label) +
        "</button>"
      );
    }
    var wins = ["A", "B"]
      .map(function (L) {
        return btn("data-toss-team", L, teams[L].name, d.winner === L);
      })
      .join("");
    var decs = tossOptions(state.sport)
      .map(function (o) {
        return btn("data-toss-dec", o.value, o.label, d.decision === o.value);
      })
      .join("");
    return (
      '<div class="cc-modal-backdrop"><div class="cc-modal"><div class="cc-modal-title">Toss — ' +
      escapeHtml(state.sport.toUpperCase()) +
      "</div>" +
      '<div class="cc-modal-body">Record the toss to unlock scoring.</div>' +
      '<div class="cc-picker-meta">Who won the toss?</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px;">' +
      wins +
      "</div>" +
      '<div class="cc-picker-meta">What was their decision?</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px;">' +
      decs +
      "</div>" +
      (d.error
        ? '<div class="cc-picker-err">' + escapeHtml(d.error) + "</div>"
        : "") +
      '<div class="cc-modal-actions"><button type="button" id="ccTossCancel">Close</button>' +
      '<button type="button" id="ccTossSave">Save toss</button></div></div></div>'
    );
  }
  function openStart() {
    var toss = state.toss[state.sport];

    if (!toss) {
      openToss();
      return;
    }

    // Determine batting and bowling teams from toss
    var battingKey =
      toss.tossDecision === "BAT"
        ? toss.winner
        : toss.winner === "A"
        ? "B"
        : "A";

    var bowlingKey = battingKey === "A" ? "B" : "A";

    // Load actual database squads before opening dialog
    loadRealSquads()
      .then(function () {
        var c = state.cricket;

        var battingSquad = c.squads[battingKey];
        var bowlingSquad = c.squads[bowlingKey];

        if (!battingSquad || !bowlingSquad) {
          throw new Error("Team squads are missing.");
        }

        var battingPlayers = battingSquad.players || [];
        var bowlingPlayers = bowlingSquad.players || [];

        console.log("Batting team:", battingSquad.name);
        console.log("Bowling team:", bowlingSquad.name);
        // Check batting team players

        // Check batting team players
        if (battingPlayers.length < 2) {
          alert(
            battingSquad.name + " must have at least 2 registered players."
          );
          return;
        }

        // Check bowling team players
        if (bowlingPlayers.length < 1) {
          alert(bowlingSquad.name + " must have at least 1 registered player.");
          return;
        }

        state.startDialog = {
          striker: "",
          nonStriker: "",
          bowler: "",
          battingKey: battingKey,
          bowlingKey: bowlingKey,
          error: "",
        };

        render();
      })
      .catch(function (e) {
        console.error("Squad loading error:", e);
        alert("Unable to load team squads. Please try again.");
      });
  }

  function renderStart() {
    var d = state.startDialog;
    if (!d) return "";

    var c = state.cricket;

    var battingKey = d.battingKey;
    var bowlingKey = d.bowlingKey;

    var battingTeam = c["team" + battingKey];
    var bowlingTeam = c["team" + bowlingKey];

    var battingPlayers = c.squads[battingKey].players;
    var bowlingPlayers = c.squads[bowlingKey].players;

    function sel(id, label, players, val) {
      return (
        '<div class="cc-picker-meta">' +
        label +
        "</div>" +
        '<select id="' +
        id +
        '" style="width:100%;margin:6px 0 12px;padding:8px;">' +
        '<option value="">Select player</option>' +
        (players.length === 0
          ? '<option value="" disabled>No players available</option>'
          : "") +
        players
          .map(function (p) {
            return (
              '<option value="' +
              p.id +
              '"' +
              (String(val) === String(p.id) ? " selected" : "") +
              ">" +
              escapeHtml(p.name) +
              "</option>"
            );
          })
          .join("") +
        "</select>"
      );
    }

    return (
      '<div class="cc-modal-backdrop"><div class="cc-modal">' +
      '<div class="cc-modal-title">Start match</div>' +
      '<div class="cc-modal-body">Select openers and the first bowler.</div>' +
      sel(
        "ccStartStriker",
        "Striker (" + escapeHtml(battingTeam.name) + ")",
        battingPlayers,
        d.striker
      ) +
      sel(
        "ccStartNonStriker",
        "Non-striker (" + escapeHtml(battingTeam.name) + ")",
        battingPlayers,
        d.nonStriker
      ) +
      sel(
        "ccStartBowler",
        "Opening bowler (" + escapeHtml(bowlingTeam.name) + ")",
        bowlingPlayers,
        d.bowler
      ) +
      (d.error
        ? '<div class="cc-picker-err">' + escapeHtml(d.error) + "</div>"
        : "") +
      '<div class="cc-modal-actions">' +
      '<button type="button" id="ccStartCancel">Cancel</button>' +
      '<button type="button" id="ccStartConfirm">Start</button>' +
      "</div></div></div>"
    );
  }

  function confirmStart() {
    var d = state.startDialog;
    var c = state.cricket;
    var toss = state.toss[state.sport];

    if (!d || !toss) return;

    // Prevent starting an already-started match
    if (
      (state.started || state.matchState?.matchStatus === "LIVE") &&
      !d.secondInnings
    ) {
      console.warn("Match is already LIVE. Ignoring start request.");

      state.startDialog = null;
      render();
      return;
    }

    var battingKey = d.battingKey;
    var bowlingKey = d.bowlingKey;

    var battingSquad = c.squads[battingKey];
    var bowlingSquad = c.squads[bowlingKey];

    if (!battingSquad || !bowlingSquad) {
      d.error = "Could not load the selected team squads.";
      render();
      return;
    }

    var battingPlayers = battingSquad.players || [];
    var bowlingPlayers = bowlingSquad.players || [];

    d.striker = root.querySelector("#ccStartStriker").value;
    d.nonStriker = root.querySelector("#ccStartNonStriker").value;
    d.bowler = root.querySelector("#ccStartBowler").value;

    if (!d.striker || !d.nonStriker || !d.bowler) {
      d.error = "Select all three players.";
      render();
      return;
    }

    if (d.striker === d.nonStriker) {
      d.error = "Striker and non-striker must be different.";
      render();
      return;
    }

    var strikerPlayer = battingPlayers.find(function (p) {
      return String(p.id) === String(d.striker);
    });

    var nonStrikerPlayer = battingPlayers.find(function (p) {
      return String(p.id) === String(d.nonStriker);
    });

    var bowlerPlayer = bowlingPlayers.find(function (p) {
      return String(p.id) === String(d.bowler);
    });

    if (!strikerPlayer || !nonStrikerPlayer || !bowlerPlayer) {
      d.error = "Invalid player selection. Please select again.";
      render();
      return;
    }

    var confirmButton = root.querySelector("#ccStartConfirm");

    if (confirmButton) {
      confirmButton.disabled = true;
      confirmButton.textContent = "STARTING...";
    }

    var startUrl = d.secondInnings
      ? "/api/scorer/match/" + state.matchId + "/start-second-innings"
      : "/api/scorer/match/" + state.matchId + "/start";

    fetch(startUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        strikerId: Number(d.striker),
        nonStrikerId: Number(d.nonStriker),
        bowlerId: Number(d.bowler),
      }),
    })
      .then(function (r) {
        return r.json().then(function (response) {
          if (!r.ok) {
            throw new Error(
              response.error || response.message || "Could not start match"
            );
          }
          return response;
        });
      })
      .then(function (matchState) {
        // Store the authoritative state returned by the backend.
        state.matchState = matchState;

        strikerPlayer.status = "bat";
        nonStrikerPlayer.status = "bat";

        c.striker = {
          id: strikerPlayer.id,
          name: strikerPlayer.name,
          runs: 0,
          balls: 0,
        };

        c.nonStriker = {
          id: nonStrikerPlayer.id,
          name: nonStrikerPlayer.name,
          runs: 0,
          balls: 0,
        };

        c.bowler = {
          id: bowlerPlayer.id,
          name: bowlerPlayer.name,
          balls: 0,
          runs: 0,
          wickets: 0,
        };

        state.started = true;
        state.startDialog = null;

        logEvent(
          "Match started",
          strikerPlayer.name +
            " & " +
            nonStrikerPlayer.name +
            " opening, " +
            bowlerPlayer.name +
            " to bowl",
          true
        );

        render();

        console.log("MATCH STARTED - BACKEND STATE:", matchState);
      })
      .catch(function (e) {
        d.error = e.message;

        render();

        console.error("START MATCH ERROR:", e);
      });
  }

  /* =========================================================
     RENDERING
     ========================================================= */
  function scoreText(n) {
    return String(n == null ? 0 : n);
  }

  function renderCricket() {
    var c = state.cricket;
    // Identify the actual batting and bowling teams
    var battingTeam = c.battingTeamKey === "B" ? c.teamB : c.teamA;

    var bowlingTeam = c.battingTeamKey === "B" ? c.teamA : c.teamB;

    var bowler = c.bowler || { name: "—", balls: 0, runs: 0, wickets: 0 };

    var remaining = Math.max(0, c.oversLimit * 6 - c.legalBalls);

    var need = Math.max(0, c.target - battingTeam.score);

    var runRate = c.legalBalls
      ? (battingTeam.score / (c.legalBalls / 6)).toFixed(2)
      : "0.00";

    var requiredRate = remaining ? (need / (remaining / 6)).toFixed(2) : "—";

    function team(t, overs, cls) {
      return (
        '<div class="cc-cr-team ' +
        cls +
        '"><div class="cc-cr-team-name">' +
        escapeHtml(t.name) +
        '</div><div class="cc-cr-total">' +
        scoreText(t.score) +
        "/" +
        scoreText(t.wickets) +
        '</div><div class="cc-cr-overs">Overs ' +
        escapeHtml(overs) +
        "</div></div>"
      );
    }
    function stat(label, value) {
      return "<div><span>" + label + "</span><b>" + value + "</b></div>";
    }
    function runBtn(v) {
      return (
        '<button data-action="RUN" data-value="' +
        v +
        '"' +
        (v === 4 || v === 6 ? ' class="boundary"' : "") +
        ">" +
        v +
        "</button>"
      );
    }
    function player(p, cls) {
      // Handle missing striker or non-striker
      p = p || {
        name: "—",
        runs: 0,
        balls: 0,
      };

      return (
        '<div class="cc-cr-player' +
        (cls ? " " + cls : "") +
        '"><span>' +
        escapeHtml(p.name) +
        (cls === "striker" ? " <b>*</b>" : "") +
        "</span><strong>" +
        (p.runs || 0) +
        " <small>(" +
        (p.balls || 0) +
        ")</small></strong></div>"
      );
    }

    var banners = "";
    if (c.result)
      banners +=
        '<div class="cc-cr-result"><strong>' +
        escapeHtml(c.result) +
        "</strong></div>";
    if (c.freeHit) banners += '<div class="cc-cr-freehit">FREE HIT</div>';
    if (c.innings === 2 && c.target > 0 && !c.result)
      banners +=
        '<div class="cc-cr-alert"><span>' +
        escapeHtml(battingTeam.name) +
        " need " +
        need +
        " runs in " +
        remaining +
        " balls</span></div>";
    if (c.inningsOver && !c.result)
      banners +=
        '<div class="cc-cr-alert"><span>Innings complete — target ' +
        c.nextTarget +
        "</span></div>";
    if (c.awaitingBatter)
      banners +=
        '<div class="cc-cr-alert"><span>Wicket! Select the next batter to continue.</span><button data-action="OPEN_SQUADS">Select batter</button></div>';
    if (c.awaitingBowler)
      banners +=
        '<div class="cc-cr-alert"><span>Over complete. Select the next bowler.</span><button data-action="SELECT_BOWLER">Select bowler</button></div>';

    return (
      '<div class="cc-scoreboard cc-cricket">' +
      '<div class="cc-match-meta"><span>' +
      escapeHtml(c.round) +
      "</span><span>" +
      escapeHtml(state.status.toUpperCase()) +
      "</span></div>" +
      '<div class="cc-sb-grid">' +
      '<div class="cc-sb-info">' +
      '<div class="cc-cr-score">' +
      (c.battingTeamKey === "B"
        ? team(c.teamB, ov(c.legalBalls), "batting") +
          team(c.teamA, c.teamA.overs || "0.0", "")
        : team(c.teamA, ov(c.legalBalls), "batting") +
          team(c.teamB, c.teamB.overs || "0.0", "")) +
      "</div>" +
      '<div class="cc-cr-stats">' +
      stat("Run rate", runRate) +
      (c.innings === 2 && c.target > 0
        ? stat("Target", c.target) +
          stat("Need", need + " off " + remaining) +
          stat("Req. rate", requiredRate)
        : stat("Innings", "1st") +
          stat("Overs", ov(c.legalBalls) + " / " + c.oversLimit) +
          stat("Wickets", battingTeam.wickets + " / " + (c.maxWickets || 10))) +
      "</div>" +
      '<div class="cc-cr-batters"><div class="cc-cr-section-title">BATTING</div>' +
      player(c.striker, "striker") +
      player(c.nonStriker, "") +
      "</div>" +
      '<div class="cc-cr-bowler"><div class="cc-cr-section-title">BOWLING</div><div class="cc-cr-player"><span>' +
      escapeHtml(c.bowler ? c.bowler.name : "—") +
      "</span><strong>" +
      ov(c.bowler ? c.bowler.balls : 0) +
      " <small>ov</small> · " +
      (c.bowler ? c.bowler.runs : 0) +
      " <small>runs</small> · " +
      (c.bowler ? c.bowler.wickets : 0) +
      " <small>wkts</small></strong></div></div>" +
      '<div class="cc-cr-over"><div class="cc-cr-section-title">THIS OVER</div><div class="cc-cr-balls">' +
      c.currentOverBalls
        .map(function (b) {
          return (
            '<span class="cc-cr-ball ' +
            escapeHtml(b.type) +
            '">' +
            escapeHtml(b.label) +
            "</span>"
          );
        })
        .join("") +
      "</div></div>" +
      "</div>" +
      '<div class="cc-sb-ctrl">' +
      banners +
      '<div class="cc-cr-actions">' +
      [0, 1, 2, 3, 4, 6].map(runBtn).join("") +
      '<button data-action="WICKET_CONFIRM" data-id="wicket-confirm" class="danger">WICKET</button>' +
      '<button data-action="WIDE">WIDE</button><button data-action="NO_BALL">NO BALL</button><button data-action="BYE">BYE</button><button data-action="LEG_BYE">LEG BYE</button></div>' +
      '<div class="cc-cr-tools"><button data-action="OPEN_SQUADS">Manage squads</button><button data-action="SWAP_STRIKE">Swap strike</button><button data-action="UNDO_CONFIRM">' +
      icon("undo", 13) +
      " Undo</button></div>" +
      "</div></div></div>"
    );
  }

  function renderKabaddi() {
    var k = state.kabaddi;
    var raidTeam = kbTeamObj(k, k.raidingTeam);

    function teamHtml(team, key) {
      var lineup = k.squads[key].players.filter(function (p) {
        return p.on;
      });
      var outNames = lineup
        .filter(function (p) {
          return p.out;
        })
        .sort(function (a, b) {
          return a.outSeq - b.outSeq;
        })
        .map(function (p) {
          return p.name;
        });
      return (
        '<div class="cc-kb-team' +
        (k.raidingTeam === key ? " raiding" : "") +
        '"><div class="cc-kb-team-name">' +
        escapeHtml(team.name) +
        '</div><div class="cc-kb-score">' +
        team.score +
        '</div><div class="cc-kb-players">' +
        lineup
          .map(function (p) {
            return (
              '<span class="cc-kb-player ' +
              (p.out ? "inactive" : "active") +
              '" title="' +
              escapeHtml(p.name) +
              '">' +
              (p.out ? "○" : "●") +
              "</span>"
            );
          })
          .join("") +
        '</div><div class="cc-kb-timeouts">On mat ' +
        activeCount(k, key) +
        "/" +
        lineup.length +
        " · Timeouts " +
        team.timeouts +
        "</div>" +
        (outNames.length
          ? '<div class="cc-kb-outlist">Out: ' +
            escapeHtml(outNames.join(", ")) +
            "</div>"
          : "") +
        '<button data-action="TIMEOUT" data-team="' +
        key +
        '">Timeout</button></div>'
      );
    }

    var banners = "";
    if (k.result)
      banners +=
        '<div class="cc-kb-result"><strong>' +
        escapeHtml(k.result) +
        "</strong></div>";
    if (k.doOrDie) banners += '<div class="cc-kb-doordie">DO OR DIE RAID</div>';
    if (k.raidTimeLimit > 0 && k.raidTimeUp && !k.result)
      banners +=
        '<div class="cc-kb-raidup"><span>RAID TIME UP — ' +
        escapeHtml(k.raider) +
        " has not scored." +
        (k.doOrDie ? " Do-or-die: raider is out." : "") +
        '</span><button type="button" data-action="EMPTY_RAID">End raid (empty)</button></div>';

    return (
      '<div class="cc-scoreboard cc-kabaddi">' +
      '<div class="cc-match-meta"><span>' +
      escapeHtml(k.round) +
      "</span><span>HALF " +
      k.half +
      "</span></div>" +
      '<div class="cc-sb-grid">' +
      '<div class="cc-sb-info">' +
      '<div class="cc-kb-scoreboard">' +
      teamHtml(k.teamA, "A") +
      '<div class="cc-kb-center"><div class="cc-kb-clock">' +
      clockLabel(k.timeRemainingSeconds) +
      '</div><div class="cc-kb-status">' +
      (k.running ? "LIVE" : "PAUSED") +
      '</div><div class="cc-kb-raid">Raid #' +
      k.raidNumber +
      "</div>" +
      (k.raidTimeLimit > 0
        ? '<div class="cc-kb-raidtimer' +
          (k.raidTimeUp
            ? " up"
            : k.raidTimerPaused
            ? " paused"
            : k.raidTimeLeft <= 5
            ? " low"
            : "") +
          '"><span class="cc-kb-raidtimer-label">' +
          (k.raidTimerPaused ? "RAID STOPPED" : "RAID") +
          '</span> <b id="ccRaidLeft">' +
          k.raidTimeLeft +
          "</b>s</div>"
        : "") +
      "</div>" +
      teamHtml(k.teamB, "B") +
      "</div>" +
      '<div class="cc-kb-raid-team">Raiding: <strong>' +
      escapeHtml(raidTeam.name) +
      '</strong> &nbsp;·&nbsp; Raider: <button type="button" class="cc-kb-raider-btn" data-action="CHANGE_RAIDER" title="Change raider">' +
      escapeHtml(k.raider) +
      " ▾</button></div>" +
      '<div class="cc-kb-timerset"><label for="ccRaidSecs">Raid timer (sec)</label>' +
      '<input id="ccRaidSecs" type="number" min="0" max="120" step="1" value="' +
      k.raidTimeLimit +
      '"' +
      (k.raidTimerLocked ? " disabled" : "") +
      ">" +
      (k.raidTimerLocked
        ? '<button type="button" id="ccRaidUnlock" title="Raid timer is locked">🔒 Change</button>'
        : '<button type="button" id="ccRaidSet">Set &amp; lock</button>') +
      '<button type="button" id="ccRaidToggle"' +
      (k.raidTimeLimit > 0 ? "" : " disabled") +
      ">" +
      (k.raidTimerPaused ? "▶ Start timer" : "⏸ Stop timer") +
      "</button>" +
      '<button type="button" id="ccRaidReset" title="Restart the raid timer"' +
      (k.raidTimeLimit > 0 ? "" : " disabled") +
      ">↻ Reset</button>" +
      '<span class="cc-kb-timerhint">' +
      (k.raidTimerLocked
        ? "Locked for this match"
        : "0 = no raid timer · locks after Set") +
      "</span></div>" +
      "</div>" +
      '<div class="cc-sb-ctrl">' +
      banners +
      '<div class="cc-kb-actions"><button data-action="RAID_POINT">Raid point</button><button data-action="TACKLE_POINT">Tackle point</button><button data-action="EMPTY_RAID">Empty raid</button><button data-action="BONUS">Bonus</button><button data-action="SUPER_RAID">Super raid (+3)</button><button data-action="TECHNICAL_POINT">Technical point</button><button data-action="DO_OR_DIE">' +
      (k.doOrDie ? "Do or die: ON" : "Do or die") +
      '</button><button data-action="SWITCH_RAID_TEAM">Switch raid team</button><button data-action="TOGGLE_CLOCK">' +
      (k.running ? "Pause clock" : "Resume clock") +
      '</button><button data-action="NEXT_HALF">' +
      (k.half === 1 ? "End half" : "End match") +
      '</button><button data-action="ALL_OUT_CONFIRM" class="danger">All out</button></div>' +
      '<div class="cc-kb-tools"><button data-action="OPEN_SQUADS">Manage squads</button><button data-action="UNDO_CONFIRM">' +
      icon("undo", 13) +
      " Undo</button></div>" +
      "</div></div></div>"
    );
  }

  function renderFootball() {
    var f = state.football;

    function sideBtn(side, team) {
      return (
        '<button data-action="SELECT_SIDE" data-side="' +
        side +
        '"' +
        (f.selectedSide === side ? ' class="active"' : "") +
        ">" +
        escapeHtml(team.short) +
        "</button>"
      );
    }
    function evClass(t) {
      t = String(t).toLowerCase();
      if (t.indexOf("yellow") > -1) return "yc";
      if (t.indexOf("red") > -1) return "rc";
      if (t.indexOf("goal") > -1) return "goal";
      return "";
    }

    var banners = "";
    if (f.result)
      banners +=
        '<div class="cc-fb-result"><strong>' +
        escapeHtml(f.result) +
        "</strong></div>";

    return (
      '<div class="cc-scoreboard cc-football">' +
      '<div class="cc-match-meta"><span>' +
      escapeHtml(f.round) +
      "</span><span>HALF " +
      f.half +
      (f.addedTime ? " +" + f.addedTime : "") +
      "</span></div>" +
      '<div class="cc-sb-grid">' +
      '<div class="cc-sb-info">' +
      '<div class="cc-fb-score"><div class="cc-fb-team"><div class="cc-fb-team-name">' +
      escapeHtml(f.home.name) +
      '</div><div class="cc-fb-total">' +
      f.home.score +
      '</div></div><div class="cc-fb-vs">VS</div><div class="cc-fb-team"><div class="cc-fb-team-name">' +
      escapeHtml(f.away.name) +
      '</div><div class="cc-fb-total">' +
      f.away.score +
      "</div></div></div>" +
      /* ===== CHANGED: clock + START/PAUSE button ===== */
      '<div class="cc-clock-row">' +
      '<div class="cc-fb-clock">' +
      clockLabel(f.seconds) +
      "</div>" +
      '<button type="button" class="cc-clock-btn' +
      (f.running ? "" : " paused") +
      '" data-action="TOGGLE_CLOCK">' +
      (f.running ? icon("pause", 16) + " PAUSE" : icon("play", 16) + " START") +
      "</button>" +
      "</div>" +
      /* ===== END CHANGE ===== */

      '<div class="cc-fb-events"><div class="cc-section-title">MATCH EVENTS</div>' +
      (f.events
        .map(function (e) {
          return (
            '<div class="cc-fb-event ' +
            evClass(e.type) +
            '"><span>' +
            escapeHtml(e.time) +
            "</span><strong>" +
            escapeHtml(e.type) +
            "</strong><span>" +
            escapeHtml(e.team) +
            "</span></div>"
          );
        })
        .join("") || '<div class="cc-eventlog-empty">No events yet</div>') +
      "</div>" +
      "</div>" +
      '<div class="cc-sb-ctrl">' +
      banners +
      '<div class="cc-fb-side">Cards, own goal, substitution &amp; corners apply to: ' +
      sideBtn("home", f.home) +
      sideBtn("away", f.away) +
      "</div>" +
      '<div class="cc-fb-actions"><button data-action="GOAL" data-side="home">Home goal</button><button data-action="GOAL" data-side="away">Away goal</button><button data-action="OWN_GOAL">Own goal</button><button data-action="CARD" data-card="Yellow card">Yellow card</button><button data-action="CARD" data-card="Red card">Red card</button><button data-action="SUBSTITUTION">Substitution</button><button data-action="EVENT" data-event="Corner kick">Corner kick</button><button data-action="ADD_TIME">+1 min stoppage</button><button data-action="TOGGLE_CLOCK">' +
      (f.running ? "Pause clock" : "Resume clock") +
      '</button><button data-action="NEXT_HALF">' +
      (f.half === 1 ? "End half" : "End match") +
      "</button></div>" +
      '<div class="cc-fb-tools"><button data-action="OPEN_SQUADS">Manage squads</button><button data-action="UNDO_CONFIRM">' +
      icon("undo", 13) +
      " Undo</button></div>" +
      "</div></div></div>"
    );
  }
  function renderEventLog() {
    return (
      '<div class="cc-card"><div class="cc-section-title">LIVE EVENT LOG</div><div class="cc-eventlog-list">' +
      (state.eventLog
        .map(function (e) {
          return (
            '<div class="cc-eventlog-row"><span class="cc-eventlog-time">' +
            escapeHtml(e.time) +
            "</span><strong>" +
            escapeHtml(e.label) +
            "</strong><span>" +
            escapeHtml(e.detail) +
            "</span></div>"
          );
        })
        .join("") || '<div class="cc-eventlog-empty">No events yet</div>') +
      "</div></div>"
    );
  }

  function renderModal() {
    var p = state.pendingConfirm;
    if (!p) return "";
    return (
      '<div class="cc-modal-backdrop"><div class="cc-modal"><div class="cc-modal-title">' +
      icon("alert", 16) +
      escapeHtml(p.title) +
      '</div><div class="cc-modal-body">' +
      escapeHtml(p.body) +
      '</div><div class="cc-modal-actions"><button type="button" id="ccModalCancel">Cancel</button><button type="button" id="ccModalConfirm" class="' +
      (p.danger ? "danger" : "") +
      '">' +
      escapeHtml(p.confirmLabel || "Confirm") +
      "</button></div></div></div>"
    );
  }

  function renderPicker() {
    var p = state.picker;
    if (!p) return "";
    var selStyle = "background:#ff6a13;border-color:#ff6a13;color:#111;";
    var opts = p.options
      .map(function (o, i) {
        var on = p.multi && p.selected.indexOf(o.value) !== -1;
        return (
          '<button type="button" data-pick="' +
          i +
          '"' +
          (on ? ' class="cc-pick-sel" style="' + selStyle + '"' : "") +
          ">" +
          (on ? "✓ " : "") +
          escapeHtml(o.label) +
          "</button>"
        );
      })
      .join("");
    var extra = "";
    if (p.multi) {
      extra +=
        '<div class="cc-picker-meta">Selected: ' + p.selected.length + "</div>";
      if (p.showBonus)
        extra +=
          '<div style="margin:10px 0;"><button type="button" id="ccPickerBonus" class="cc-pick-bonus' +
          (p.bonus ? " on" : "") +
          '" aria-pressed="' +
          (p.bonus ? "true" : "false") +
          '"><span class="cc-pick-bonus-box">' +
          (p.bonus ? "✓" : "") +
          '</span><span class="cc-pick-bonus-txt">Bonus point scored too <b>+1</b></span></button></div>';
    }
    if (p.error)
      extra += '<div class="cc-picker-err">' + escapeHtml(p.error) + "</div>";
    return (
      '<div class="cc-modal-backdrop"><div class="cc-modal"><div class="cc-modal-title">' +
      escapeHtml(p.title) +
      "</div>" +
      (p.body
        ? '<div class="cc-modal-body">' + escapeHtml(p.body) + "</div>"
        : "") +
      '<div class="cc-picker-grid" style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;">' +
      opts +
      "</div>" +
      extra +
      '<div class="cc-modal-actions"><button type="button" id="ccPickerCancel">Cancel</button>' +
      (p.multi
        ? '<button type="button" id="ccPickerConfirm">Confirm</button>'
        : "") +
      "</div></div></div>"
    );
  }

  function renderHeader() {
    return (
      '<div class="cc-header">' +
      '<div class="cc-header-title">' +
      "<strong>CHAMPIONCALL</strong>" +
      "<span>SCOREKEEPER</span>" +
      "</div>" +
      '<div class="cc-header-meta">' +
      "<span>" +
      escapeHtml(state.matchName || "Match #" + (state.matchId || "—")) +
      "</span>" +
      "<span>Scorekeeper: " +
      escapeHtml(state.scorekeeper || "—") +
      "</span>" +
      '<span class="' +
      (state.online ? "online" : "offline") +
      '">' +
      (state.online ? "CONNECTED" : "CONNECTION LOST") +
      "</span>" +
      '<select id="ccStatusSelect">' +
      ["upcoming", "live", "paused", "halftime", "innings-break", "completed"]
        .map(function (s) {
          return (
            '<option value="' +
            s +
            '"' +
            (state.status === s ? " selected" : "") +
            ">" +
            s.toUpperCase() +
            "</option>"
          );
        })
        .join("") +
      "</select>" +
      '<button data-toss-open="1">' +
      (state.toss[state.sport] ? "TOSS ✓" : "TOSS") +
      "</button>" +
      '<button data-squads-open="1">SQUADS</button>' +
      (state.sport === "cricket" && !state.started
        ? '<button data-start-open="1"' +
          (state.toss[state.sport] ? "" : " disabled") +
          ">▶ START MATCH</button>"
        : "") +
      '<button data-lock-action="1">' +
      icon("lock", 13) +
      " EXIT / LOCK" +
      "</button>" +
      "</div>" +
      "</div>"
    );
  }

  function renderStatusStrip() {
    return (
      '<div class="cc-statusstrip"><span class="cc-statusbadge">' +
      (state.status === "live"
        ? "● LIVE"
        : escapeHtml(state.status.toUpperCase())) +
      "</span>" +
      '<span class="cc-queue-note">' +
      escapeHtml(
        state.toss[state.sport]
          ? state.toss[state.sport].text
          : "Toss not recorded — scoring locked"
      ) +
      "</span>" +
      (state.queuedCount > 0
        ? '<span class="cc-queue-note">Syncing ' +
          state.queuedCount +
          " queued events</span>"
        : "") +
      "</div>"
    );
  }

  function renderTabs() {
    return (
      '<div class="cc-tabs">' +
      SPORTS.map(function (s) {
        return (
          '<button class="cc-tab' +
          (state.sport === s ? " active" : "") +
          '" data-sport-tab="' +
          s +
          '">' +
          s.toUpperCase() +
          "</button>"
        );
      }).join("") +
      "</div>"
    );
  }

  function render() {
    if (!root || !state) return;
    var locked =
      state.status !== "live" || (state.sport === "cricket" && !state.started);
    var cardHtml = "";
    if (state.sport === "cricket") cardHtml = renderCricket();
    else if (state.sport === "kabaddi") cardHtml = renderKabaddi();
    else if (state.sport === "football") cardHtml = renderFootball();

    root.innerHTML =
      '<div class="cc-wrap">' +
      renderHeader() +
      renderStatusStrip() +
      renderTabs() +
      '<div class="cc-matchcard-wrap">' +
      cardHtml +
      renderEventLog() +
      "</div>" +
      renderModal() +
      renderPicker() +
      renderToss() +
      renderStart() +
      "</div>";

    if (locked) {
      root
        .querySelectorAll(".cc-matchcard-wrap [data-action]")
        .forEach(function (b) {
          var a = b.getAttribute("data-action");
          if (a !== "OPEN_SQUADS" && a !== "UNDO_CONFIRM") b.disabled = true;
        });
    }
    bindEvents();
  }

  /* ---------------- Events ---------------- */
  function bindEvents() {
    var squadsBtn = root.querySelector("[data-squads-open]");
    if (squadsBtn)
      squadsBtn.addEventListener("click", function () {
        openSquads();
      });

    var lockBtn = root.querySelector("[data-lock-action]");
    if (lockBtn)
      lockBtn.addEventListener("click", function () {
        state.pendingConfirm = {
          title: "Exit / lock scorekeeper",
          body: "Pause scoring? Scoring controls will be disabled until the match status is changed.",
          confirmLabel: "Pause match",
          danger: true,
          kind: "lock",
        };
        render();
      });

    var cancel = root.querySelector("#ccModalCancel");
    if (cancel) cancel.addEventListener("click", modalCancel);

    var confirm = root.querySelector("#ccModalConfirm");
    if (confirm) confirm.addEventListener("click", modalConfirm);

    var pickCancel = root.querySelector("#ccPickerCancel");
    if (pickCancel)
      pickCancel.addEventListener("click", function () {
        state.picker = null;
        render();
      });

    root.querySelectorAll("[data-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pickerChoose(parseInt(btn.getAttribute("data-pick"), 10));
      });
    });

    var pickConfirm = root.querySelector("#ccPickerConfirm");
    if (pickConfirm) pickConfirm.addEventListener("click", pickerConfirm);

    var raidSet = root.querySelector("#ccRaidSet");
    if (raidSet)
      raidSet.addEventListener("click", function () {
        var inp = root.querySelector("#ccRaidSecs"),
          v = inp ? parseInt(inp.value, 10) : NaN;
        if (isNaN(v)) v = 0;
        v = Math.max(0, Math.min(120, v));
        var k = state.kabaddi;
        k.raidTimeLimit = v;
        k.raidTimeLeft = v;
        k.raidTimeUp = false;
        k.raidTimerPaused = false;
        k.raidTimerLocked = v > 0; // once a timer is set it is locked
        logEvent(
          "Raid timer",
          v
            ? "Set to " + v + " seconds per raid (locked)"
            : "Raid timer turned off"
        );
        render();
      });

    var raidUnlock = root.querySelector("#ccRaidUnlock");
    if (raidUnlock)
      raidUnlock.addEventListener("click", function () {
        state.pendingConfirm = {
          title: "Change raid timer?",
          body: "The raid timer is locked for this match. Unlock it to set a new value?",
          confirmLabel: "Unlock",
          danger: false,
          kind: "raid-timer-unlock",
        };
        render();
      });

    var raidToggle = root.querySelector("#ccRaidToggle");
    if (raidToggle)
      raidToggle.addEventListener("click", function () {
        var k = state.kabaddi;
        if (!(k.raidTimeLimit > 0)) return;
        k.raidTimerPaused = !k.raidTimerPaused;
        logEvent(
          "Raid timer",
          k.raidTimerPaused
            ? "Stopped at " + k.raidTimeLeft + "s"
            : "Resumed at " + k.raidTimeLeft + "s"
        );
        render();
      });

    var raidReset = root.querySelector("#ccRaidReset");
    if (raidReset)
      raidReset.addEventListener("click", function () {
        var k = state.kabaddi;
        k.raidTimeLeft = k.raidTimeLimit || 0;
        k.raidTimeUp = false;
        render();
      });

    var pickBonus = root.querySelector("#ccPickerBonus");
    if (pickBonus)
      pickBonus.addEventListener("click", function () {
        if (!state.picker) return;
        state.picker.bonus = !state.picker.bonus;
        state.picker.error = "";
        render();
      });

    var tossOpen = root.querySelector("[data-toss-open]");
    if (tossOpen) tossOpen.addEventListener("click", openToss);
    var tossCancel = root.querySelector("#ccTossCancel");
    if (tossCancel)
      tossCancel.addEventListener("click", function () {
        state.tossDialog = null;
        render();
      });
    var tossSave = root.querySelector("#ccTossSave");
    if (tossSave) tossSave.addEventListener("click", saveToss);
    root.querySelectorAll("[data-toss-team]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!state.tossDialog) return;
        state.tossDialog.winner = b.getAttribute("data-toss-team");
        state.tossDialog.error = "";
        render();
      });
    });
    root.querySelectorAll("[data-toss-dec]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!state.tossDialog) return;
        state.tossDialog.decision = b.getAttribute("data-toss-dec");
        state.tossDialog.error = "";
        render();
      });
    });
    var statusSelect = root.querySelector("#ccStatusSelect");
    if (statusSelect)
      statusSelect.addEventListener("change", function (e) {
        var v = e.target.value;
        var s = state[state.sport];
        if (v === "completed" && !(s && s.result)) {
          notice(
            "Match not finished",
            "A match can only be marked COMPLETED after the result is decided."
          );
          return;
        }
        state.status = v;
        render();
      });

    root.querySelectorAll("[data-sport-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var s = btn.getAttribute("data-sport-tab");

        if (SPORTS.indexOf(s) !== -1) {
          state.sport = s;
          render();
        }
      });
    });

    var startOpen = root.querySelector("[data-start-open]");
    if (startOpen) startOpen.addEventListener("click", openStart);

    var startCancel = root.querySelector("#ccStartCancel");
    if (startCancel)
      startCancel.addEventListener("click", function () {
        state.startDialog = null;
        render();
      });

    var startConfirm = root.querySelector("#ccStartConfirm");
    if (startConfirm) startConfirm.addEventListener("click", confirmStart);
    root.querySelectorAll("[data-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.disabled || !state) return;

        if (!state.toss[state.sport]) {
          openToss();
          return;
        }

        var actionType = btn.getAttribute("data-action");
        var value = btn.getAttribute("data-value");
        var side = btn.getAttribute("data-side");
        var card = btn.getAttribute("data-card");
        var event = btn.getAttribute("data-event");
        var team = btn.getAttribute("data-team");

        if (actionType === "OPEN_SQUADS") {
          openSquads();
          return;
        }

        var action = { type: actionType };
        if (value !== null) action.value = parseInt(value, 10);
        if (side !== null) action.side = side;
        if (card !== null) action.card = card;
        if (event !== null) action.event = event;
        if (team !== null) action.team = team;

        if (state.sport === "cricket") cricketDispatch(action);
        else if (state.sport === "kabaddi") kabaddiDispatch(action);
        else if (state.sport === "football") footballDispatch(action);
      });
    });
  }

  function sendCricketWicket(how, fielderId) {
    var c = state.cricket;

    if (!window.CricketWS || !CricketWS.isConnected()) {
      notice("Connection error", "Scoring server is not connected.");
      return;
    }

    if (!c.striker || !c.striker.id) {
      notice("Error", "Could not identify the dismissed batter.");
      return;
    }

    var wicketTypes = {
      Bowled: "BOWLED",
      Caught: "CAUGHT",
      LBW: "LBW",
      "Run out": "RUN_OUT",
      Stumped: "STUMPED",
      "Hit wicket": "HIT_WICKET",
    };

    var wicketType = wicketTypes[how];

    if (!wicketType) {
      notice("Error", "Invalid dismissal type.");
      return;
    }

    var sent = CricketWS.sendBall({
      runsOffBat: 0,
      completedRuns: 0,
      extraType: "NONE",
      extraRuns: 0,
      wicket: true,
      wicketType: wicketType,
      dismissedBatterId: Number(c.striker.id),
      newBatterId: null,
      fielderId: fielderId == null ? null : Number(fielderId),
    });

    if (!sent) {
      notice("Scoring error", "Could not send the wicket to the server.");
    }
  }
  function sendCricketExtra(extraType, selectedRuns) {
    var runs = Number(selectedRuns) || 0;

    var runsOffBat = 0;
    var extraRuns = runs;

    // Wide includes the mandatory 1-run penalty.
    if (extraType === "WIDE") {
      extraRuns = 1 + runs;
    }

    // No-ball includes 1 penalty run plus runs scored off the bat.
    else if (extraType === "NO_BALL") {
      runsOffBat = runs;
      extraRuns = 1;
    }

    if (!window.CricketWS || !CricketWS.isConnected()) {
      notice("Connection error", "Scoring server is not connected.");
      return;
    }

    var sent = CricketWS.sendBall({
      runsOffBat: runsOffBat,
      completedRuns: runs,
      extraType: extraType,
      extraRuns: extraRuns,
      wicket: false,
    });

    if (!sent) {
      notice("Scoring error", "Could not send the extra delivery.");
    }
  }
  function pickerChoose(i) {
    var p = state.picker;
    if (!p) return;
    var o = p.options[i];
    if (!o) return;

    if (p.multi) {
      var at = p.selected.indexOf(o.value);
      if (at === -1) p.selected.push(o.value);
      else p.selected.splice(at, 1);
      p.error = "";
      render();
      return;
    }

    state.picker = null;
    if (p.kind === "dismissal") {
      if (state.cricket.freeHit && o.value !== "Run out") {
        notice(
          "Free hit",
          "On a free hit the batter can only be dismissed run out. Record the ball as a dot or runs instead."
        );
        return;
      }
      if (["Caught", "Stumped", "Run out"].indexOf(o.value) !== -1) {
        state.picker = fielderPicker(o.value);
        render();
      } else sendCricketWicket(o.value, null);
    } else if (p.kind === "fielder") {
      sendCricketWicket(p.how, o.value);
    } else if (p.kind === "extra") {
      sendCricketExtra(p.extraType, o.value);
    } else if (p.kind === "bowler") {
      setBowler(o.value);
    } else if (p.kind === "kb-raider") {
      setKabaddiRaider(o.value);
    } else if (p.kind === "kb-tech") {
      applyKabaddi({ type: "TECHNICAL_POINT", team: o.value });
    } else if (p.kind === "fb-scorer") {
      if (o.value === null)
        applyFootball({ type: "GOAL", side: p.side, playerId: null });
      else {
        state.picker = assistPicker(p.side, o.value);
        render();
      }
    } else if (p.kind === "fb-assist") {
      applyFootball({
        type: "GOAL",
        side: p.side,
        playerId: p.scorerId,
        assistId: o.value,
      });
    } else if (p.kind === "fb-own") {
      applyFootball({ type: "OWN_GOAL", side: p.side, playerId: o.value });
    } else if (p.kind === "fb-card") {
      applyFootball({
        type: "CARD",
        side: p.side,
        card: p.card,
        playerId: o.value,
      });
    } else if (p.kind === "fb-suboff") {
      state.picker = subOnPicker(p.side, o.value);
      render();
    } else if (p.kind === "fb-subon") {
      applyFootball({
        type: "SUBSTITUTION",
        side: p.side,
        offId: p.offId,
        onId: o.value,
      });
    } else render();
  }

  function pickerConfirm() {
    var p = state.picker;
    if (!p || !p.multi) return;
    var sel = p.selected.slice();
    if (p.kind === "kb-touch") {
      if (p.isSuper && sel.length < 3) {
        p.error = "A super raid needs at least 3 touched defenders.";
        render();
        return;
      }
      if (!sel.length && !p.bonus) {
        p.error = "Select the touched defenders, or tick the bonus point.";
        render();
        return;
      }
      state.picker = null;
      applyKabaddi({
        type: "RAID_POINT",
        touched: sel,
        bonus: p.bonus,
        superRaid: p.isSuper,
      });
    } else if (p.kind === "kb-tackle") {
      if (!sel.length) {
        p.error = "Select at least one defender who made the tackle.";
        render();
        return;
      }
      state.picker = null;
      applyKabaddi({ type: "TACKLE_POINT", tacklers: sel });
    }
  }

  function modalConfirm() {
    var pc = state.pendingConfirm;
    if (!pc) return;
    state.pendingConfirm = null;

    if (pc.kind === "cricket-wicket") {
      state.picker = dismissalPicker();
      render();
      return;
    }

    if (pc.kind === "raid-timer-unlock") {
      state.kabaddi.raidTimerLocked = false;
      render();
      return;
    }

    if (pc.kind === "kabaddi-allout") {
      applyKabaddi({ type: "ALL_OUT" });
      return;
    }

    if (pc.kind === "undo") {
      if (state.sport === "cricket") {
        // Get the latest ball event ID from backend state
        var latestEventId = state.cricket.latestEventId;

        if (!latestEventId) {
          notice(
            "Nothing to undo",
            "There is no recorded cricket ball to undo."
          );
          render();
          return;
        }

        // Send Undo request to backend
        if (
          !window.CricketWS ||
          typeof window.CricketWS.sendUndo !== "function"
        ) {
          notice(
            "Undo unavailable",
            "Cricket scoring connection is not ready."
          );
          render();
          return;
        }

        window.CricketWS.sendUndo(latestEventId);
      } else {
        // Preserve existing local Undo for other sports
        doUndo();
      }
    } else if (pc.kind === "lock") {
      state.status = "paused";
    }

    render();
  }

  function modalCancel() {
    state.pendingConfirm = null;
    render();
  }

  function onOnline() {
    if (!state) return;
    state.online = true;
    render();

    if (state.queuedCount > 0) {
      clearTimeout(queuedResetTimer);
      queuedResetTimer = setTimeout(function () {
        if (!state) return;
        state.queuedCount = 0;
        render();
      }, 600);
    }
  }

  function onOffline() {
    if (!state) return;
    state.online = false;
    render();
  }

  /* Clocks update only their own text so open dropdowns / dialogs aren't wiped every second */
  function tick() {
    if (!root || !document.body.contains(root)) {
      window.destroyScorekeeper();
      return;
    }
    if (!state || state.status !== "live") return;

    if (state.sport === "football" && state.football.running) {
      state.football.seconds++;
      var fe = root.querySelector(".cc-fb-clock");
      if (fe) fe.textContent = clockLabel(state.football.seconds);
    } else if (
      state.sport === "kabaddi" &&
      state.kabaddi.running &&
      state.kabaddi.timeRemainingSeconds > 0
    ) {
      state.kabaddi.timeRemainingSeconds--;

      // raid clock: counts down for the current raid, flags "time up" at zero
      var kb = state.kabaddi;
      if (
        kb.raidTimeLimit > 0 &&
        !kb.raidTimeUp &&
        !kb.raidTimerPaused &&
        !kb.result
      ) {
        if (kb.raidTimeLeft > 0) kb.raidTimeLeft--;
        var rl = root.querySelector("#ccRaidLeft");
        if (rl) {
          rl.textContent = kb.raidTimeLeft;
          var rt = rl.parentNode;
          if (rt)
            rt.className =
              "cc-kb-raidtimer" + (kb.raidTimeLeft <= 5 ? " low" : "");
        }
        if (kb.raidTimeLeft === 0) {
          kb.raidTimeUp = true;
          logEvent(
            "Raid time up",
            kb.raider + " — raid clock reached zero",
            true
          );
          render();
          return;
        }
      }

      if (state.kabaddi.timeRemainingSeconds === 0) {
        state.kabaddi.running = false;
        logEvent("Half time", "Kabaddi clock reached zero", true);
        render();
      } else {
        var ke = root.querySelector(".cc-kb-clock");
        if (ke) ke.textContent = clockLabel(state.kabaddi.timeRemainingSeconds);
      }
    }
  }

  /* ---------------- Extra styles for the new controls ---------------- */
  var EXTRA_CSS =
    ".cc-clock-row{display:flex;align-items:center;justify-content:center;gap:14px;margin:6px 0}" +
    ".cc-clock-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 18px;border-radius:999px;border:1px solid #ef4444;background:rgba(239,68,68,.12);color:#fca5a5;font:inherit;font-weight:800;letter-spacing:.05em;cursor:pointer}" +
    ".cc-clock-btn.paused{border-color:#4ade80;background:rgba(74,222,128,.14);color:#4ade80}" +
    ".cc-clock-btn:disabled{opacity:.45;cursor:not-allowed}" +
    ".cc-icon{fill:none;stroke:currentColor;stroke-width:2}" +
    ".cc-kb-raider-btn{background:transparent;border:1px dashed #ff9a4d;color:#ff9a4d;border-radius:6px;padding:2px 10px;font:inherit;font-weight:700;cursor:pointer;margin-left:2px}" +
    ".cc-kb-raider-btn:hover:not(:disabled){background:rgba(255,154,77,.14)}" +
    ".cc-kb-raider-btn{background:transparent;border:1px dashed #ff9a4d;color:#ff9a4d;border-radius:6px;padding:2px 10px;font:inherit;font-weight:700;cursor:pointer;margin-left:2px}" +
    ".cc-kb-raider-btn:hover:not(:disabled){background:rgba(255,154,77,.14)}" +
    ".cc-kb-raider-btn:disabled{opacity:.5;cursor:not-allowed}" +
    ".cc-kb-outlist{margin-top:6px;font-size:11px;line-height:1.3;color:#f87171;opacity:.9}" +
    ".cc-picker-meta{color:#9ca3af;font-size:12px;margin:2px 0}" +
    ".cc-picker-err{color:#f87171;font-size:13px;margin:6px 0}" +
    ".cc-sq-kb.out{opacity:.55;outline:1px dashed #f87171}" +
    /* bonus toggle in the raid-point popup */
    ".cc-pick-bonus{display:inline-flex;align-items:center;gap:10px;padding:10px 16px;border-radius:10px;border:1px solid #3a3f4b;background:#171a21;color:#e5e7eb;font:inherit;font-weight:600;font-size:14px;cursor:pointer;transition:background .15s,border-color .15s,color .15s}" +
    ".cc-pick-bonus:hover{border-color:#facc15}" +
    ".cc-pick-bonus-box{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:6px;border:2px solid #6b7280;font-size:14px;font-weight:800;line-height:1;color:#1a1400}" +
    ".cc-pick-bonus.on{background:rgba(250,204,21,.14);border-color:#facc15;color:#facc15}" +
    ".cc-pick-bonus.on .cc-pick-bonus-box{background:#facc15;border-color:#facc15}" +
    ".cc-pick-bonus b{color:#facc15}" +
    /* raid timer */
    ".cc-kb-raidtimer{margin-top:8px;display:inline-flex;align-items:baseline;gap:6px;padding:4px 14px;border-radius:999px;border:1px solid #3a3f4b;background:#171a21;color:#e5e7eb;font-size:13px;font-weight:700;letter-spacing:.04em}" +
    ".cc-kb-raidtimer b{font-size:20px;font-variant-numeric:tabular-nums;color:#4ade80}" +
    ".cc-kb-raidtimer-label{font-size:11px;color:#9ca3af}" +
    ".cc-kb-raidtimer.low{border-color:#f59e0b}.cc-kb-raidtimer.low b{color:#f59e0b}" +
    ".cc-kb-raidtimer.up{border-color:#ef4444;background:rgba(239,68,68,.12)}.cc-kb-raidtimer.up b{color:#ef4444}" +
    ".cc-kb-timerset{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;padding:8px 12px;border:1px solid #2a2f3a;border-radius:10px;font-size:13px;color:#9ca3af}" +
    ".cc-kb-timerset input{width:70px;padding:6px 8px;border-radius:8px;border:1px solid #3a3f4b;background:#0f1218;color:#fff;font:inherit;font-weight:700;text-align:center}" +
    ".cc-kb-timerset button{padding:6px 14px;border-radius:8px;border:1px solid #3a3f4b;background:#171a21;color:#e5e7eb;font:inherit;font-weight:700;cursor:pointer}" +
    ".cc-kb-timerset button:hover:not(:disabled){border-color:#ff9a4d;color:#ff9a4d}" +
    ".cc-kb-timerhint{font-size:11px;opacity:.7}" +
    ".cc-kb-timerset input:disabled{opacity:.6;cursor:not-allowed;border-style:dashed}" +
    ".cc-kb-timerset button:disabled{opacity:.45;cursor:not-allowed}" +
    ".cc-kb-raidtimer.paused{border-color:#60a5fa;background:rgba(96,165,250,.1)}.cc-kb-raidtimer.paused b{color:#60a5fa}" +
    ".cc-kb-raidup{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;padding:10px 14px;border-radius:10px;border:1px solid #ef4444;background:rgba(239,68,68,.12);color:#fca5a5;font-weight:700;font-size:13px}" +
    ".cc-kb-raidup button{padding:6px 12px;border-radius:8px;border:1px solid #ef4444;background:#ef4444;color:#fff;font:inherit;font-weight:700;cursor:pointer}" +
    ".cc-kb-raidup button{padding:6px 12px;border-radius:8px;border:1px solid #ef4444;background:#ef4444;color:#fff;font:inherit;font-weight:700;cursor:pointer}" +
    /* START MATCH MODAL */
    ".cc-modal-backdrop{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.78);backdrop-filter:blur(5px)}" +
    ".cc-modal{width:100%;max-width:440px;max-height:90vh;overflow-y:auto;padding:26px;background:#171a21;color:#f9fafb;border:1px solid #343a46;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.55);animation:ccStartEnter .2s ease-out}" +
    "@keyframes ccStartEnter{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}" +
    ".cc-modal-title{display:flex;align-items:center;gap:9px;margin-bottom:10px;color:#ff914d;font-size:21px;font-weight:800;letter-spacing:.3px}" +
    ".cc-modal-body{margin-bottom:20px;color:#a5a8b5;font-size:13px;line-height:1.6}" +
    /* PLAYER LABELS */
    ".cc-picker-meta{margin:10px 0 6px;color:#d1d5db;font-size:12px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}" +
    /* PLAYER DROPDOWNS */
    ".cc-modal select{display:block;width:100%;min-height:44px;margin:6px 0 14px;padding:10px 12px;background:#222633;color:#fff;border:1px solid #3a3f4b;border-radius:8px;font:inherit;font-size:14px;outline:none;cursor:pointer}" +
    ".cc-modal select:focus{border-color:#ff914d;box-shadow:0 0 0 2px rgba(255,145,77,.16)}" +
    ".cc-modal select option{background:#222633;color:#fff}" +
    /* ERROR MESSAGE */
    ".cc-picker-err{margin:10px 0;padding:10px 12px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:8px;color:#f87171;font-size:13px}" +
    /* MODAL BUTTONS */
    ".cc-modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}" +
    ".cc-modal-actions button{min-width:90px;padding:10px 18px;border:1px solid #3a3f4b;border-radius:8px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}" +
    ".cc-modal-actions button:first-child{background:#292e3a;color:#e5e7eb}" +
    ".cc-modal-actions button:first-child:hover{background:#393f4d}" +
    ".cc-modal-actions button:last-child{background:#ff914d;border-color:#ff914d;color:#171a21}" +
    ".cc-modal-actions button:last-child:hover{background:#ffa66f;border-color:#ffa66f;transform:translateY(-1px)}" +
    /* START MATCH HEADER BUTTON */
    "[data-start-open]{padding:9px 15px;border:1px solid #ff914d;border-radius:8px;background:#ff914d;color:#171a21;font:inherit;font-size:12px;font-weight:800;cursor:pointer;transition:.2s}" +
    "[data-start-open]:hover:not(:disabled){background:#ffa66f;transform:translateY(-1px)}" +
    "[data-start-open]:disabled{opacity:.4;cursor:not-allowed}" +
    /* MOBILE */
    "@media(max-width:480px){.cc-modal{max-width:100%;padding:20px}.cc-modal-title{font-size:19px}.cc-modal-actions button{flex:1}}";
  function injectStyles() {
    if (document.getElementById("cc-scorekeeper-extra")) return;
    var el = document.createElement("style");
    el.id = "cc-scorekeeper-extra";
    el.textContent = EXTRA_CSS;
    document.head.appendChild(el);
  }

  /* #########################################################################
     ### MATCH RULES — START  (search for "MATCH RULES" to find everything)  ###
     #########################################################################
     Added to this file as separate blocks. No existing code was changed.
       [1/2] the Match Rules screen (rules per sport, saved per tournament)
       [2/2] the "Match Rules" sidebar item (between Participants and Fixtures)
     This file must be loaded ONCE on the tournament MANAGE page itself (a
     <script> tag in the manage page template), NOT only on the Live Scoring /
     scorekeeper screen. Then the sidebar item shows in every section.
     DEBUG: open the browser console and look for lines starting with [MatchRules].
            Turn them off by setting MR_DEBUG = false below.
     ######################################################################### */
  var MR_DEBUG = true;
  function mrLog() {
    if (MR_DEBUG && window.console)
      console.log.apply(
        console,
        ["[MatchRules]"].concat([].slice.call(arguments))
      );
  }

  /* ===== MATCH RULES [1/2]: the Match Rules screen ===== */
  /* =========================================================
     CHAMPIONCALL — MATCH RULES (organizer sidebar section)
     Organizer sets the rules per sport BEFORE creating fixtures.
     Self-contained: renders its own UI and injects its own CSS.

     NEW: the screen opens on the tab of the tournament's own sport
     (cricket / football / kabaddi) instead of always opening cricket.
     The sport is read by detectSport() from one of:
       1) window.TOURNAMENT_SPORT
       2) <input type="hidden" id="tournamentSport" value="FOOTBALL">
       3) any element with data-tournament-sport="FOOTBALL"
       4) <meta name="tournament-sport" content="FOOTBALL">
     If none is found it falls back to cricket.

     Public API
       window.initMatchRules()     mount into #matchRulesRoot
       window.destroyMatchRules()  unmount
       window.CCMatchRules.get(tournamentId, sport)  -> saved rules or null
         (sport: "cricket" | "football" | "kabaddi" | "tournament")

     Storage
       - Server (when available):
           GET  /api/organizer/tournament/{id}/rules
           POST /api/organizer/tournament/{id}/rules
       - Always also saved in this browser (localStorage) as a fallback:
           cc_match_rules_{id}_{sport}
           cc_match_rules_{id}   (cricket only, the key the scorekeeper already reads)
     ========================================================= */
  (function () {
    "use strict";

    var SPORTS = [
      ["cricket", "CRICKET"],
      ["football", "FOOTBALL"],
      ["kabaddi", "KABADDI"],
      ["tournament", "ALL SPORTS"],
    ];
    var root = null;
    var S = null;

    /* ---------------- helpers ---------------- */
    function esc(v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c];
      });
    }
    function clone(o) {
      return JSON.parse(JSON.stringify(o));
    }
    function getPath(o, p) {
      return p.split(".").reduce(function (a, k) {
        return a == null ? undefined : a[k];
      }, o);
    }
    function setPath(o, p, v) {
      var ks = p.split("."),
        c = o;
      for (var i = 0; i < ks.length - 1; i++) {
        if (typeof c[ks[i]] !== "object" || c[ks[i]] === null) c[ks[i]] = {};
        c = c[ks[i]];
      }
      c[ks[ks.length - 1]] = v;
    }
    function isNum(v) {
      return typeof v === "number" && isFinite(v);
    }
    function deepMerge(base, over) {
      Object.keys(over || {}).forEach(function (k) {
        var b = base[k],
          o = over[k];
        if (
          o &&
          typeof o === "object" &&
          !Array.isArray(o) &&
          b &&
          typeof b === "object" &&
          !Array.isArray(b)
        )
          deepMerge(b, o);
        else base[k] = o;
      });
      return base;
    }

    /* ---------------- default rules (from the rules we agreed) ---------------- */
    var DEFAULTS = {
      cricket: {
        overs: 20,
        players: 11,
        maxWickets: 10,
        ballsPerOver: 6,
        maxOversPerBowler: 4,
        powerplayOvers: 6,
        wideAddsRun: true,
        noBallAddsRun: true,
        freeHitOnNoBall: true,
        superOver: true,
        minOversForResult: 5,
        points: { win: 2, tie: 1, noResult: 1, loss: 0 },
        tieBreakers: ["points", "netRunRate"],
      },
      football: {
        playersOnField: 11,
        squadSize: 18,
        substitutes: 7,
        halves: 2,
        minutesPerHalf: 45,
        halfTimeMinutes: 15,
        drawAllowed: true,
        extraTime: false,
        extraTimeMinutes: 15,
        penaltyShootout: false,
        penaltyKicks: 5,
        offside: true,
        yellowsForSuspension: 2,
        points: { win: 3, draw: 1, loss: 0 },
        tieBreakers: [
          "points",
          "goalDifference",
          "goalsScored",
          "headToHead",
          "fewestCards",
        ],
      },
      kabaddi: {
        playersOnMat: 7,
        squadSize: 12,
        substitutes: 5,
        halves: 2,
        minutesPerHalf: 20,
        breakMinutes: 5,
        raidSeconds: 30,
        doOrDie: true,
        bonusMinDefenders: 6,
        superTackle: true,
        superTackleMaxDefenders: 3,
        allOutBonus: 2,
        timeoutsPerHalf: 2,
        timeoutSeconds: 30,
        tieBreak: "GOLDEN_RAID",
        pointsMode: "SIMPLE",
        pointsSimple: { win: 2, tie: 1, loss: 0 },
        pointsPro: { win: 5, tie: 3, lossWithin7: 1, loss: 0 },
        tieBreakers: ["points", "scoreDifference"],
      },
      tournament: {
        tournamentType: "LEAGUE",
        minPlayers: 11,
        maxPlayers: 15,
        category: "MEN",
        walkoverRule: "OPPONENT_WINS",
        abandonedRule: "ORGANIZER_DECIDES",
      },
    };

    var PRESETS = {
      cricket: [
        {
          id: "T20",
          label: "T20 · 20 overs",
          set: { overs: 20, powerplayOvers: 6, minOversForResult: 5 },
        },
        {
          id: "T10",
          label: "T10 · 10 overs",
          set: { overs: 10, powerplayOvers: 3, minOversForResult: 3 },
        },
        {
          id: "T5",
          label: "5 overs",
          set: { overs: 5, powerplayOvers: 2, minOversForResult: 2 },
        },
      ],
      football: [
        {
          id: "F11",
          label: "11-a-side",
          set: {
            playersOnField: 11,
            squadSize: 18,
            substitutes: 7,
            minutesPerHalf: 45,
            halfTimeMinutes: 15,
            offside: true,
          },
        },
        {
          id: "F7",
          label: "7-a-side",
          set: {
            playersOnField: 7,
            squadSize: 12,
            substitutes: 5,
            minutesPerHalf: 25,
            halfTimeMinutes: 10,
            offside: false,
          },
        },
        {
          id: "F5",
          label: "5-a-side",
          set: {
            playersOnField: 5,
            squadSize: 9,
            substitutes: 4,
            minutesPerHalf: 15,
            halfTimeMinutes: 5,
            offside: false,
          },
        },
      ],
      kabaddi: [
        {
          id: "KS",
          label: "Standard · simple points",
          set: { pointsMode: "SIMPLE" },
        },
        { id: "KP", label: "Pro style points", set: { pointsMode: "PRO" } },
      ],
    };

    var TB_LABEL = {
      points: "Points",
      netRunRate: "Net run rate",
      goalDifference: "Goal difference",
      goalsScored: "Goals scored",
      headToHead: "Head-to-head",
      fewestCards: "Fewest cards",
      scoreDifference: "Score difference",
    };

    var INTRO = {
      cricket:
        "Overs, players, wickets, bowler limits and special rules. The scorekeeper follows exactly these values.",
      football:
        "Squad, halves, extra time, penalties and cards. Set draw rules to match league or knockout.",
      kabaddi:
        "Raid timer, do-or-die, bonus, super tackle, all-out and timeouts.",
      tournament: "Rules shared by every sport in this tournament.",
    };
    var TOSS_NOTE = {
      cricket: "Who bats first is decided by the toss on match day.",
      football: "Who kicks off is decided by the toss on match day.",
      kabaddi: "Who raids first is decided by the toss on match day.",
      tournament: "",
    };

    /* ---------------- form definition ---------------- */
    function N(k, label, min, max, extra) {
      return Object.assign(
        { k: k, label: label, t: "num", min: min, max: max },
        extra || {}
      );
    }
    function B(k, label, extra) {
      return Object.assign({ k: k, label: label, t: "bool" }, extra || {});
    }
    function SEL(k, label, opts, extra) {
      return Object.assign(
        { k: k, label: label, t: "sel", opts: opts },
        extra || {}
      );
    }

    var GROUPS = {
      cricket: [
        {
          title: "Match format",
          items: [
            N("overs", "Overs per innings", 1, 50, {
              unit: "overs",
              hint: "20, 10, 5 or any custom number",
            }),
            N("players", "Players per team", 2, 15, { hint: "Usually 11" }),
            N("maxWickets", "Max wickets", 1, 14, {
              hint: "Players minus 1 (filled automatically)",
            }),
            N("ballsPerOver", "Balls per over", 1, 10, { hint: "Normally 6" }),
            N("maxOversPerBowler", "Max overs per bowler", 1, 50, {
              unit: "overs",
              hint: "Total overs ÷ 5 (filled automatically)",
            }),
            N("powerplayOvers", "Powerplay overs", 0, 50, {
              unit: "overs",
              hint: "Optional. 0 means no powerplay",
            }),
          ],
        },
        {
          title: "Extras & special rules",
          items: [
            B("wideAddsRun", "Wide gives 1 extra run, ball bowled again"),
            B("noBallAddsRun", "No ball gives 1 extra run, ball bowled again"),
            B("freeHitOnNoBall", "Free hit after a no ball"),
            B("superOver", "Super over if the match ties"),
            N("minOversForResult", "Min overs needed for a result", 1, 50, {
              unit: "overs",
              hint: "If rain stops play",
            }),
          ],
        },
        {
          title: "Points",
          items: [
            N("points.win", "Win", 0, 20),
            N("points.tie", "Tie", 0, 20),
            N("points.noResult", "No result", 0, 20),
            N("points.loss", "Loss", 0, 20),
          ],
        },
      ],
      football: [
        {
          title: "Match format",
          items: [
            SEL("playersOnField", "Players on the field", [
              [11, "11 a side"],
              [7, "7 a side"],
              [5, "5 a side"],
            ]),
            N("squadSize", "Squad size", 5, 30),
            N("substitutes", "Substitutes allowed", 0, 20),
            N("halves", "Number of halves", 1, 4),
            N("minutesPerHalf", "Minutes per half", 5, 60, { unit: "min" }),
            N("halfTimeMinutes", "Half-time break", 0, 30, { unit: "min" }),
          ],
        },
        {
          title: "Draws, extra time & penalties",
          items: [
            B("drawAllowed", "Draw allowed", {
              hint: "Yes in league, no in knockout",
            }),
            B("extraTime", "Extra time"),
            N("extraTimeMinutes", "Extra time per half", 1, 30, {
              unit: "min",
              showIf: function (r) {
                return !!r.extraTime;
              },
            }),
            B("penaltyShootout", "Penalty shootout"),
            N("penaltyKicks", "Kicks each before sudden death", 1, 10, {
              showIf: function (r) {
                return !!r.penaltyShootout;
              },
            }),
          ],
        },
        {
          title: "Game rules",
          items: [
            B("offside", "Offside rule", {
              hint: "Small-sided games often turn it off",
            }),
            N("yellowsForSuspension", "Yellow cards for a sending-off", 1, 5),
          ],
        },
        {
          title: "Points",
          items: [
            N("points.win", "Win", 0, 20),
            N("points.draw", "Draw", 0, 20),
            N("points.loss", "Loss", 0, 20),
          ],
        },
      ],
      kabaddi: [
        {
          title: "Match format",
          items: [
            N("playersOnMat", "Players on the mat", 3, 9),
            N("squadSize", "Squad size", 5, 20, { hint: "Usually 12" }),
            N("substitutes", "Substitutes", 0, 10),
            N("halves", "Number of halves", 1, 4),
            N("minutesPerHalf", "Minutes per half", 5, 30, { unit: "min" }),
            N("breakMinutes", "Half-time break", 0, 15, { unit: "min" }),
          ],
        },
        {
          title: "Raid rules",
          items: [
            N("raidSeconds", "Raid time limit", 0, 120, {
              unit: "sec",
              hint: "0 means no raid timer",
            }),
            B("doOrDie", "Do-or-die raid on the 3rd empty raid"),
            N("bonusMinDefenders", "Bonus point needs defenders", 1, 9, {
              hint: "Only if the defending team has this many or more",
            }),
            B("superTackle", "Super tackle"),
            N(
              "superTackleMaxDefenders",
              "Super tackle when defenders are",
              1,
              6,
              {
                unit: "or fewer",
                showIf: function (r) {
                  return !!r.superTackle;
                },
              }
            ),
            N("allOutBonus", "All-out bonus points", 0, 5),
          ],
        },
        {
          title: "Timeouts & tie-break",
          items: [
            N("timeoutsPerHalf", "Timeouts per half", 0, 5),
            N("timeoutSeconds", "Timeout length", 10, 120, { unit: "sec" }),
            SEL("tieBreak", "If the match is tied", [
              ["GOLDEN_RAID", "Golden raid"],
              ["FIVE_RAIDS", "5 raids each"],
            ]),
          ],
        },
        {
          title: "Points",
          items: [
            SEL("pointsMode", "Points style", [
              ["SIMPLE", "Simple: win 2, tie 1, loss 0"],
              ["PRO", "Pro style: win 5, tie 3, small loss 1"],
            ]),
            N("pointsSimple.win", "Win", 0, 20, {
              showIf: function (r) {
                return r.pointsMode !== "PRO";
              },
            }),
            N("pointsSimple.tie", "Tie", 0, 20, {
              showIf: function (r) {
                return r.pointsMode !== "PRO";
              },
            }),
            N("pointsSimple.loss", "Loss", 0, 20, {
              showIf: function (r) {
                return r.pointsMode !== "PRO";
              },
            }),
            N("pointsPro.win", "Win", 0, 20, {
              showIf: function (r) {
                return r.pointsMode === "PRO";
              },
            }),
            N("pointsPro.tie", "Tie", 0, 20, {
              showIf: function (r) {
                return r.pointsMode === "PRO";
              },
            }),
            N("pointsPro.lossWithin7", "Loss by 7 points or less", 0, 20, {
              showIf: function (r) {
                return r.pointsMode === "PRO";
              },
            }),
            N("pointsPro.loss", "Big loss", 0, 20, {
              showIf: function (r) {
                return r.pointsMode === "PRO";
              },
            }),
          ],
        },
      ],
      tournament: [
        {
          title: "Tournament",
          items: [
            SEL("tournamentType", "Tournament type", [
              ["LEAGUE", "League"],
              ["KNOCKOUT", "Knockout"],
              ["GROUPS_KNOCKOUT", "Groups + knockout"],
            ]),
            SEL("category", "Player category", [
              ["MEN", "Men"],
              ["WOMEN", "Women"],
              ["UNDER_18", "Under-18"],
              ["MIXED", "Mixed"],
            ]),
            N("minPlayers", "Min players per team", 1, 30),
            N("maxPlayers", "Max players per team", 1, 40),
          ],
        },
        {
          title: "Special situations",
          items: [
            SEL("walkoverRule", "Team does not show up (walkover)", [
              ["OPPONENT_WINS", "Opponent gets the win"],
              ["MATCH_CANCELLED", "Match is cancelled"],
              ["ORGANIZER_DECIDES", "Organizer decides"],
            ]),
            SEL("abandonedRule", "Match abandoned or postponed", [
              ["REPLAY", "Replay the match"],
              ["SHARE_POINTS", "Share the points"],
              ["ORGANIZER_DECIDES", "Organizer decides"],
            ]),
          ],
        },
      ],
    };

    function fieldMap(sport) {
      var m = {};
      GROUPS[sport].forEach(function (g) {
        g.items.forEach(function (f) {
          m[f.k] = f;
        });
      });
      return m;
    }

    /* ---------------- derived values (cricket) ---------------- */
    function applyAuto(sport) {
      if (sport !== "cricket") return;
      var r = S.data.cricket;
      if (S.auto.maxWickets && isNum(r.players))
        r.maxWickets = Math.max(1, r.players - 1);
      if (S.auto.maxOversPerBowler && isNum(r.overs))
        r.maxOversPerBowler = Math.max(1, Math.ceil(r.overs / 5));
    }
    function computeAuto() {
      var r = S.data.cricket;
      S.auto = {
        maxWickets: r.maxWickets === r.players - 1,
        maxOversPerBowler:
          r.maxOversPerBowler === Math.max(1, Math.ceil(r.overs / 5)),
      };
    }

    /* ---------------- validation ---------------- */
    function validate(sport) {
      var r = S.data[sport],
        errs = [];
      GROUPS[sport].forEach(function (g) {
        g.items.forEach(function (f) {
          if (f.showIf && !f.showIf(r)) return;
          if (f.t !== "num") return;
          var v = getPath(r, f.k);
          if (!isNum(v)) errs.push(f.label + " must be a number.");
          else if (v % 1 !== 0) errs.push(f.label + " must be a whole number.");
          else if (v < f.min || v > f.max)
            errs.push(
              f.label + " must be between " + f.min + " and " + f.max + "."
            );
        });
      });
      if (errs.length) return errs;
      if (sport === "cricket") {
        if (r.maxWickets > r.players - 1)
          errs.push("Max wickets cannot be more than players minus 1.");
        if (r.powerplayOvers > r.overs)
          errs.push(
            "Powerplay overs cannot be more than the overs per innings."
          );
        if (r.minOversForResult > r.overs)
          errs.push(
            "Min overs for a result cannot be more than the overs per innings."
          );
        if (r.maxOversPerBowler > r.overs)
          errs.push(
            "Max overs per bowler cannot be more than the overs per innings."
          );
      } else if (sport === "football") {
        if (r.squadSize < r.playersOnField)
          errs.push("Squad size must be at least the players on the field.");
      } else if (sport === "kabaddi") {
        if (r.squadSize < r.playersOnMat)
          errs.push("Squad size must be at least the players on the mat.");
        if (r.bonusMinDefenders > r.playersOnMat)
          errs.push(
            "Bonus point defenders cannot be more than the players on the mat."
          );
      } else if (sport === "tournament") {
        if (r.minPlayers > r.maxPlayers)
          errs.push("Min players cannot be more than max players.");
      }
      return errs;
    }

    /* ---------------- storage ---------------- */
    function tournamentId() {
      var h = root && root.getAttribute("data-tournament-id");
      if (h) return h;
      var el = document.getElementById("tournamentId");
      if (el && el.value) return el.value;
      var m = /\/tournament\/manage\/(\d+)/.exec(location.pathname);
      return m ? m[1] : "";
    }

    /* which sport does this tournament use? */
    function detectSport() {
      function norm(v) {
        v = String(v == null ? "" : v).toLowerCase();
        return (
          ["cricket", "football", "kabaddi"].filter(function (s) {
            return v.indexOf(s) !== -1;
          })[0] || ""
        );
      }
      var found = "";

      // 1) global variable set by the page
      if (window.TOURNAMENT_SPORT) found = norm(window.TOURNAMENT_SPORT);

      // 2) hidden input: <input type="hidden" id="tournamentSport" value="FOOTBALL">
      if (!found) {
        var inp = document.getElementById("tournamentSport");
        if (inp) found = norm(inp.value || inp.textContent);
      }

      // 3) any element with data-tournament-sport="..."
      if (!found) {
        var el = document.querySelector("[data-tournament-sport]");
        if (el) found = norm(el.getAttribute("data-tournament-sport"));
      }

      // 4) meta tag: <meta name="tournament-sport" content="FOOTBALL">
      if (!found) {
        var meta = document.querySelector('meta[name="tournament-sport"]');
        if (meta) found = norm(meta.getAttribute("content"));
      }

      mrLog("detected tournament sport:", found || "(none, using cricket)");
      return found;
    }

    function lsKey(tid, sport) {
      return "cc_match_rules_" + tid + "_" + sport;
    }
    function readLocal(tid, sport) {
      try {
        var raw = localStorage.getItem(lsKey(tid, sport));
        var o = raw ? JSON.parse(raw) : null;
        return o && o.rules ? o.rules : null;
      } catch (e) {
        return null;
      }
    }
    function writeLocal(tid, sport, rules) {
      try {
        localStorage.setItem(
          lsKey(tid, sport),
          JSON.stringify({ sport: sport, rules: rules, savedAt: Date.now() })
        );
        // the scorekeeper already reads this key for cricket
        if (sport === "cricket")
          localStorage.setItem(
            "cc_match_rules_" + tid,
            JSON.stringify({ sport: "cricket", rules: rules })
          );
      } catch (e) {
        /* storage full or blocked */
      }
    }
    function csrfHeaders() {
      var o = {},
        t = document.querySelector('meta[name="_csrf"]'),
        h = document.querySelector('meta[name="_csrf_header"]');
      if (t && h) o[h.getAttribute("content")] = t.getAttribute("content");
      return o;
    }
    function apiBase() {
      return (
        "/api/organizer/tournament/" + encodeURIComponent(S.tid) + "/rules"
      );
    }

    function loadAll() {
      var fromServer = null;
      var p = S.tid
        ? fetch(apiBase(), {
            headers: { Accept: "application/json" },
            credentials: "same-origin",
          })
            .then(function (r) {
              if (!r.ok) throw new Error("no rules endpoint");
              return r.json();
            })
            .then(function (d) {
              fromServer = d || {};
            })
            .catch(function () {
              fromServer = null;
            })
        : Promise.resolve();
      return p.then(function () {
        S.source = fromServer ? "server" : "browser";
        S.locked = !!(fromServer && fromServer.locked);
        mrLog("rules loaded from", S.source);
        SPORTS.forEach(function (s) {
          var key = s[0],
            saved =
              fromServer && fromServer[key]
                ? fromServer[key].rules || fromServer[key]
                : null;
          if (!saved && !fromServer && S.tid) saved = readLocal(S.tid, key);
          var data = clone(DEFAULTS[key]);
          if (saved && typeof saved === "object") {
            deepMerge(data, saved);
            S.saved[key] = true;
          }
          S.data[key] = data;
        });
        computeAuto();
      });
    }

    function putServer() {
      return fetch(apiBase(), {
        method: "POST",
        credentials: "same-origin",
        headers: Object.assign(
          {
            "Content-Type": "application/json",
          },
          csrfHeaders()
        ),
        body: JSON.stringify(buildRequestPayload()),
      }).then(function (response) {
        if (!response.ok) {
          // 409 = a match started while this page was open
          if (response.status === 409 && S) S.locked = true;
          return response
            .json()
            .then(function (data) {
              throw new Error(data.message || "Failed to save match rules.");
            })
            .catch(function (error) {
              if (error instanceof SyntaxError) {
                throw new Error("Failed to save match rules.");
              }
              throw error;
            });
        }

        return response.json();
      });
    }

    function buildRequestPayload() {
      var sport = S.sport;
      var rules = S.data[sport];
      var payload = {};

      // Common tournament rules (optional)
      var common = S.data.tournament;

      if (common) {
        payload.tournament = {
          tournamentType: common.tournamentType,
          minPlayers: common.minPlayers,
          maxPlayers: common.maxPlayers,
          category: common.category,
          walkoverRule: common.walkoverRule,
          abandonedRule: common.abandonedRule,
        };
      }

      // Cricket
      if (sport === "cricket") {
        payload.cricket = {
          formatPreset: rules.formatPreset,

          oversPerInnings: rules.overs,
          playersPerTeam: rules.players,
          maxWickets: rules.maxWickets,
          ballsPerOver: rules.ballsPerOver,
          maxOversPerBowler: rules.maxOversPerBowler,
          powerplayOvers: rules.powerplayOvers,

          wideExtraRuns: rules.wideAddsRun ? 1 : 0,
          noBallExtraRuns: rules.noBallAddsRun ? 1 : 0,

          freeHitAfterNoBall: rules.freeHitOnNoBall,
          superOverOnTie: rules.superOver,
          minimumOversForResult: rules.minOversForResult,

          pointsForWin: rules.points.win,
          pointsForTie: rules.points.tie,
          pointsForNoResult: rules.points.noResult,
          pointsForLoss: rules.points.loss,

          tableTieBreakers: Array.isArray(rules.tieBreakers)
            ? rules.tieBreakers.join(",")
            : rules.tieBreakers,
        };
      }

      // Football
      else if (sport === "football") {
        payload.football = {
          formatPreset: rules.formatPreset,

          playersOnField: rules.playersOnField,
          squadSize: rules.squadSize,
          substitutesAllowed: rules.substitutes,

          numberOfHalves: rules.halves,
          minutesPerHalf: rules.minutesPerHalf,
          halfTimeBreakMinutes: rules.halfTimeMinutes,

          drawAllowed: rules.drawAllowed,
          extraTimeEnabled: rules.extraTime,
          extraTimeMinutesPerHalf: rules.extraTimeMinutes,

          penaltyShootoutEnabled: rules.penaltyShootout,
          kicksBeforeSuddenDeath: rules.penaltyKicks,

          offsideEnabled: rules.offside,
          yellowCardsForSendingOff: rules.yellowsForSuspension,

          pointsForWin: rules.points.win,
          pointsForDraw: rules.points.draw,
          pointsForLoss: rules.points.loss,

          tableTieBreakers: Array.isArray(rules.tieBreakers)
            ? rules.tieBreakers.join(",")
            : rules.tieBreakers,
        };
      }

      // Kabaddi
      else if (sport === "kabaddi") {
        payload.kabaddi = {
          formatPreset: rules.formatPreset,

          playersOnMat: rules.playersOnMat,
          squadSize: rules.squadSize,
          substitutesAllowed: rules.substitutes,

          numberOfHalves: rules.halves,
          minutesPerHalf: rules.minutesPerHalf,
          halfTimeBreakMinutes: rules.breakMinutes,

          raidTimeLimitSeconds: rules.raidSeconds,
          doOrDieOnThirdEmptyRaid: rules.doOrDie,

          defendersRequiredForBonus: rules.bonusMinDefenders,
          superTackleDefenderCount: rules.superTackle
            ? rules.superTackleMaxDefenders
            : 0,
          allOutBonusPoints: rules.allOutBonus,

          timeoutsPerHalf: rules.timeoutsPerHalf,
          timeoutLengthMinutes: rules.timeoutLengthMinutes,

          tieBreakMethod:
            rules.tieBreak === "FIVE_RAIDS"
              ? "FIVE_RAIDS_EACH"
              : rules.tieBreak,

          pointsStyle: rules.pointsMode,

          simpleWinPoints: rules.pointsSimple.win,
          simpleTiePoints: rules.pointsSimple.tie,
          simpleLossPoints: rules.pointsSimple.loss,

          proWinPoints: rules.pointsPro.win,
          proTiePoints: rules.pointsPro.tie,
          proCloseLossMaxMargin: 7,
          proCloseLossPoints: rules.pointsPro.lossWithin7,
          proBigLossPoints: rules.pointsPro.loss,
        };
      }

      return payload;
    }

    /* ---------------- rendering ---------------- */
    function fmt(f, v) {
      if (f.t === "bool") return v ? "Yes" : "No";
      if (f.t === "sel") {
        var o = f.opts.filter(function (x) {
          return String(x[0]) === String(v);
        })[0];
        return o ? o[1] : String(v);
      }
      if (v === "" || v == null || (typeof v === "number" && !isFinite(v)))
        return "—";
      if (f.k === "powerplayOvers" && v === 0) return "None";
      if (f.k === "raidSeconds" && v === 0) return "Off";
      return v + (f.unit ? " " + f.unit : "");
    }

    function fieldHtml(sport, f) {
      var r = S.data[sport],
        v = getPath(r, f.k),
        hidden = f.showIf && !f.showIf(r),
        ctl = "";
      if (f.t === "num")
        ctl =
          '<div class="mr-numwrap"><input type="number" step="1" data-k="' +
          esc(f.k) +
          '" min="' +
          f.min +
          '" max="' +
          f.max +
          '" value="' +
          esc(v) +
          '">' +
          (f.unit ? "<em>" + esc(f.unit) + "</em>" : "") +
          "</div>";
      else if (f.t === "bool")
        ctl =
          '<label class="mr-switch"><input type="checkbox" data-k="' +
          esc(f.k) +
          '"' +
          (v ? " checked" : "") +
          '><span class="mr-track"></span><b>' +
          (v ? "Yes" : "No") +
          "</b></label>";
      else
        ctl =
          '<select data-k="' +
          esc(f.k) +
          '">' +
          f.opts
            .map(function (o) {
              return (
                '<option value="' +
                esc(o[0]) +
                '"' +
                (String(o[0]) === String(v) ? " selected" : "") +
                ">" +
                esc(o[1]) +
                "</option>"
              );
            })
            .join("") +
          "</select>";
      return (
        '<div class="mr-field' +
        (f.t === "bool" ? " bool" : "") +
        (hidden ? " mr-hide" : "") +
        '" data-field="' +
        esc(f.k) +
        '"><label>' +
        esc(f.label) +
        "</label>" +
        ctl +
        (f.hint ? "<small>" + esc(f.hint) + "</small>" : "") +
        "</div>"
      );
    }

    function summaryHtml(sport) {
      var r = S.data[sport],
        rows = [];
      GROUPS[sport].forEach(function (g) {
        g.items.forEach(function (f) {
          if (f.showIf && !f.showIf(r)) return;
          rows.push(
            '<div class="mr-sum-row"><span>' +
              esc(f.label) +
              "</span><b>" +
              esc(fmt(f, getPath(r, f.k))) +
              "</b></div>"
          );
        });
      });
      if (r.tieBreakers)
        rows.push(
          '<div class="mr-sum-row"><span>Table tie-breakers</span><b>' +
            esc(
              r.tieBreakers
                .map(function (t) {
                  return TB_LABEL[t] || t;
                })
                .join(" → ")
            ) +
            "</b></div>"
        );
      return rows.join("");
    }

    function tabsHtml() {
      return SPORTS.map(function (s) {
        var key = s[0],
          status = S.dirty[key]
            ? '<i class="mr-st unsaved">UNSAVED</i>'
            : S.saved[key]
            ? '<i class="mr-st set">✓ SET</i>'
            : '<i class="mr-st">NOT SET</i>';
        return (
          '<button type="button" class="mr-tab' +
          (S.sport === key ? " active" : "") +
          '" data-tab="' +
          key +
          '">' +
          s[1] +
          status +
          "</button>"
        );
      }).join("");
    }

    function msgHtml() {
      var m = S.msg;
      if (!m) return "";
      if (m.list)
        return (
          '<div class="mr-msg err"><b>Fix these first:</b><ul>' +
          m.list
            .map(function (e) {
              return "<li>" + esc(e) + "</li>";
            })
            .join("") +
          "</ul></div>"
        );
      return '<div class="mr-msg ' + m.type + '">' + esc(m.text) + "</div>";
    }

    function statusStripHtml() {
      var done = SPORTS.filter(function (s) {
        return S.saved[s[0]];
      }).length;
      return (
        '<div class="mr-strip"><span>' +
        done +
        " of " +
        SPORTS.length +
        ' sections saved</span><span class="mr-src">' +
        (S.source === "server"
          ? "Loaded from server"
          : "Stored on this browser only") +
        "</span></div>"
      );
    }

    /* ---------------- lock while a match is ongoing ---------------- */
    var LOCK_MSG = "A match is in progress. Match rules cannot be changed now.";

    function applyLock() {
      if (!root || !S || !S.locked) return;

      // tabs stay clickable so the rules can still be viewed
      root
        .querySelectorAll("[data-k], [data-preset], [data-reset], [data-save]")
        .forEach(function (el) {
          el.disabled = true;
        });

      var box = root.querySelector("#mrMsg");
      if (box)
        box.innerHTML = '<div class="mr-msg warn">' + LOCK_MSG + "</div>";
    }

    function renderAll() {
      if (!root || !S) return;
      var sport = S.sport,
        presets = PRESETS[sport]
          ? '<div class="mr-presets"><span>Quick presets</span>' +
            PRESETS[sport]
              .map(function (p) {
                return (
                  '<button type="button" data-preset="' +
                  p.id +
                  '">' +
                  esc(p.label) +
                  "</button>"
                );
              })
              .join("") +
            "</div>"
          : "";
      var groups = GROUPS[sport]
        .map(function (g) {
          return (
            '<section class="mr-card"><div class="mr-card-title">' +
            esc(g.title.toUpperCase()) +
            '</div><div class="mr-grid">' +
            g.items
              .map(function (f) {
                return fieldHtml(sport, f);
              })
              .join("") +
            "</div></section>"
          );
        })
        .join("");
      var tb = DEFAULTS[sport].tieBreakers
        ? '<div class="mr-note">Table tie-breakers: <b>' +
          esc(
            DEFAULTS[sport].tieBreakers
              .map(function (t) {
                return TB_LABEL[t];
              })
              .join(" → ")
          ) +
          "</b></div>"
        : "";
      root.innerHTML =
        '<div class="mr-page">' +
        '<div class="mr-kicker"><span class="mr-dots"></span>MATCH FORMAT SETUP</div>' +
        '<h1 class="mr-title">MATCH RULES</h1>' +
        '<p class="mr-sub">Set the rules for each sport before creating fixtures. Scorekeepers and results follow exactly what you save here.</p>' +
        '<div id="mrStrip">' +
        statusStripHtml() +
        "</div>" +
        (S.saved[S.sport] && S.source === "server"
          ? '<div class="mr-note">✅ Your tournament is ready to go live!</div>'
          : "") +
        '<div class="mr-tabs" id="mrTabs">' +
        tabsHtml() +
        "</div>" +
        '<p class="mr-intro">' +
        esc(INTRO[sport]) +
        "</p>" +
        '<div class="mr-layout"><div class="mr-form">' +
        presets +
        groups +
        tb +
        "</div>" +
        '<aside class="mr-side"><section class="mr-card sticky"><div class="mr-card-title">RULES SUMMARY</div>' +
        '<div id="mrSummary">' +
        summaryHtml(sport) +
        "</div>" +
        (TOSS_NOTE[sport]
          ? '<div class="mr-note">' + esc(TOSS_NOTE[sport]) + "</div>"
          : "") +
        '<div id="mrMsg">' +
        msgHtml() +
        "</div>" +
        '<div class="mr-actions"><button type="button" class="mr-ghost" data-reset="1">Reset to defaults</button>' +
        '<button type="button" class="mr-primary" id="mrSave" data-save="1">Save ' +
        esc(
          SPORTS.filter(function (s) {
            return s[0] === sport;
          })[0][1].toLowerCase()
        ) +
        " rules</button></div>" +
        "</section></aside></div></div>";
      applyLock();
    }

    /* updates only what changed, so typing never loses focus */
    function refresh() {
      if (!root || !S) return;
      var sport = S.sport,
        r = S.data[sport],
        map = fieldMap(sport);
      root.querySelectorAll(".mr-field").forEach(function (div) {
        var k = div.getAttribute("data-field"),
          f = map[k];
        if (!f) return;
        div.classList.toggle("mr-hide", !!(f.showIf && !f.showIf(r)));
        var inp = div.querySelector("[data-k]");
        if (inp && inp !== document.activeElement) {
          var v = getPath(r, k);
          if (f.t === "num") inp.value = v === "" || v == null ? "" : v;
          else if (f.t === "bool") inp.checked = !!v;
          else inp.value = String(v);
        }
        if (f.t === "bool") {
          var b = div.querySelector(".mr-switch b");
          if (b) b.textContent = getPath(r, k) ? "Yes" : "No";
        }
      });
      var el;
      if ((el = root.querySelector("#mrSummary")))
        el.innerHTML = summaryHtml(sport);
      if ((el = root.querySelector("#mrTabs"))) el.innerHTML = tabsHtml();
      if ((el = root.querySelector("#mrStrip")))
        el.innerHTML = statusStripHtml();
      if ((el = root.querySelector("#mrMsg"))) el.innerHTML = msgHtml();
      if ((el = root.querySelector("#mrSave"))) el.disabled = !!S.saving;
      applyLock();
    }

    /* ---------------- events ---------------- */
    function onInput(e) {
      var el = e.target,
        k = el.getAttribute && el.getAttribute("data-k");
      if (!k || !S) return;
      var sport = S.sport,
        def = fieldMap(sport)[k];
      if (!def) return;
      var v;
      if (def.t === "num") v = el.value === "" ? "" : Number(el.value);
      else if (def.t === "bool") v = el.checked;
      else v = typeof def.opts[0][0] === "number" ? Number(el.value) : el.value;
      setPath(S.data[sport], k, v);
      if (
        sport === "cricket" &&
        (k === "maxWickets" || k === "maxOversPerBowler")
      )
        S.auto[k] = false;
      S.dirty[sport] = true;
      S.msg = null;
      applyAuto(sport);
      refresh();
    }

    function onClick(e) {
      if (!S) return;
      var t = e.target.closest("[data-tab]");
      if (t) {
        S.sport = t.getAttribute("data-tab");
        S.msg = null;
        renderAll();
        return;
      }
      var p = e.target.closest("[data-preset]");
      if (p) {
        var sport = S.sport,
          preset = (PRESETS[sport] || []).filter(function (x) {
            return x.id === p.getAttribute("data-preset");
          })[0];
        if (!preset) return;
        Object.keys(preset.set).forEach(function (k) {
          S.data[sport][k] = preset.set[k];
        });
        if (sport === "cricket") {
          S.auto = { maxWickets: true, maxOversPerBowler: true };
          applyAuto("cricket");
        }
        S.dirty[sport] = true;
        S.msg = null;
        renderAll();
        return;
      }
      if (e.target.closest("[data-reset]")) {
        if (
          !window.confirm(
            "Reset the " +
              S.sport +
              " rules on this screen to the defaults? Nothing is saved until you press Save."
          )
        )
          return;
        S.data[S.sport] = clone(DEFAULTS[S.sport]);
        if (S.sport === "cricket") computeAuto();
        S.dirty[S.sport] = true;
        S.msg = null;
        renderAll();
        return;
      }
      if (e.target.closest("[data-save]")) save();
    }

    function save() {
      if (S.locked) return;
      var sport = S.sport;
      var errs = validate(sport);

      if (errs.length) {
        S.msg = { list: errs };
        refresh();
        return;
      }

      var rules = clone(S.data[sport]);

      mrLog("saving rules for", sport, rules);

      if (!S.tid) {
        S.msg = {
          type: "warn",
          text: "Tournament ID is missing.",
        };
        refresh();
        return;
      }

      S.saving = true;
      S.msg = {
        type: "info",
        text: "Saving rules...",
      };
      refresh();

      var label = SPORTS.filter(function (s) {
        return s[0] === sport;
      })[0][1].toLowerCase();

      putServer()
        .then(function () {
          if (!S) return;

          // Save locally only after server confirms success
          writeLocal(S.tid, sport, rules);

          S.saved[sport] = true;
          S.dirty[sport] = false;
          S.source = "server";

          // Tell manageTournament.js that setup is done so it can unlock sections
          window.dispatchEvent(new CustomEvent("matchRulesSaved"));

          S.msg = {
            type: "ok",
            text: "Saved " + label + " rules successfully.",
          };
        })
        .catch(function (error) {
          if (!S) return;

          console.error("Match rules save error:", error);

          var msg = error.message || "Failed to save " + label + " rules.";
          S.msg = { type: "err", text: msg };

          Swal.fire({
            icon: "error",
            title: "Unable to save rules",
            text: msg,
            confirmButtonText: "OK",
            buttonsStyling: false,
            background: "#0e0f13",
            color: "#9a9ca5",
            customClass: {
              popup: "cc-swal-popup",
              title: "cc-swal-title",
              htmlContainer: "cc-swal-text",
              confirmButton: "cc-swal-confirm",
            },
          });
        })
        .then(function () {
          if (!S) return;

          S.saving = false;
          renderAll();
          refresh();
        });
    }
    /* ---------------- styles: matched to the Fixtures / Overview sections ---------------- */
    var CSS =
      ".mr-page{max-width:1180px;margin:0 auto;padding:8px 4px 48px;color:#f4f4f5;font-family:inherit}" +
      ".mr-kicker{display:flex;align-items:center;gap:8px;color:#ff9f1a;font-size:12px;font-weight:800;letter-spacing:.14em}" +
      ".mr-dots{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff9f1a;margin-right:0}" +
      ".mr-title{margin:8px 0 6px;font-family:'Barlow Condensed',Inter,sans-serif;font-style:normal;font-weight:800;font-size:40px;line-height:1.1;letter-spacing:.01em;text-transform:uppercase;color:#fff}" +
      ".mr-sub{margin:0 0 18px;color:#9a9ca5;font-size:15px;max-width:760px}" +
      ".mr-strip{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;color:#8b8d96;font-size:12px;font-weight:600}" +
      ".mr-src{color:#6b6d76}" +
      ".mr-tabs{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px}" +
      ".mr-tab{display:inline-flex;align-items:center;gap:10px;padding:10px 18px;border-radius:12px;border:1px solid #1f2128;background:#0e0f13;color:#9a9ca5;font:inherit;font-size:13px;font-weight:800;letter-spacing:.06em;cursor:pointer}" +
      ".mr-tab:hover{color:#fff;border-color:#ff9f1a}" +
      /* ---- SweetAlert theme ---- */
      ".cc-swal-popup{background:#0e0f13!important;border:1px solid #1c1e25!important;border-radius:18px!important;padding:28px 24px 24px!important;box-shadow:0 20px 60px rgba(0,0,0,.6)!important;font-family:inherit!important}" +
      ".cc-swal-title{color:#fff!important;font-family:'Barlow Condensed',Inter,sans-serif!important;font-size:28px!important;font-weight:800!important;letter-spacing:.03em!important;text-transform:uppercase!important}" +
      ".cc-swal-text{color:#9a9ca5!important;font-size:14px!important;line-height:1.5!important}" +
      ".cc-swal-confirm{min-width:110px;padding:11px 22px!important;border:1px solid #ff9f1a!important;border-radius:12px!important;background:linear-gradient(90deg,#ff9f1a,#ffb340)!important;color:#14100a!important;font:inherit;font-size:13px!important;font-weight:800!important;letter-spacing:.04em;cursor:pointer;box-shadow:none!important}" +
      ".cc-swal-confirm:hover{filter:brightness(1.08)}" +
      ".cc-swal-confirm:focus-visible{outline:none;box-shadow:0 0 0 2px rgba(255,159,26,.4)!important}" +
      ".cc-swal-popup .swal2-icon.swal2-error{border-color:#f87171!important;color:#f87171!important}" +
      ".cc-swal-popup .swal2-icon.swal2-error [class^=swal2-x-mark-line]{background-color:#f87171!important}" +
      ".cc-swal-popup .swal2-icon.swal2-success{border-color:#4ade80!important;color:#4ade80!important}" +
      ".cc-swal-popup .swal2-icon.swal2-success [class^=swal2-success-line]{background-color:#4ade80!important}" +
      ".cc-swal-popup .swal2-icon.swal2-success .swal2-success-ring{border-color:rgba(74,222,128,.3)!important}" +
      ".mr-tab.active{background:rgba(255,159,26,.1);border-color:#ff9f1a;color:#ff9f1a}" +
      ".mr-st{font-style:normal;font-size:10px;font-weight:800;letter-spacing:.08em;padding:2px 8px;border-radius:999px;background:#1a1c22;color:#8b8d96}" +
      ".mr-st.set{background:rgba(74,222,128,.12);color:#4ade80}" +
      ".mr-st.unsaved{background:rgba(255,159,26,.14);color:#ff9f1a}" +
      ".mr-intro{margin:6px 0 16px;color:#8b8d96;font-size:14px}" +
      ".mr-layout{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;align-items:start}" +
      ".mr-form{display:flex;flex-direction:column;gap:16px;min-width:0}" +
      ".mr-card{padding:22px;background:#0e0f13;border:1px solid #1c1e25;border-radius:18px}" +
      ".mr-card.sticky{position:sticky;top:16px}" +
      ".mr-card-title{margin-bottom:16px;color:#fff;font-family:'Barlow Condensed',Inter,sans-serif;font-size:22px;font-weight:800;letter-spacing:.03em;text-transform:uppercase}" +
      ".mr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}" +
      ".mr-field{display:flex;flex-direction:column;gap:6px;min-width:0}" +
      ".mr-field>label{color:#d4d4d8;font-size:12px;font-weight:700;letter-spacing:.03em}" +
      ".mr-field small{color:#6b6d76;font-size:11px;line-height:1.4}" +
      ".mr-field.bool{flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid #1f2128;border-radius:12px;background:#13141a}" +
      ".mr-field.bool small{flex-basis:100%}" +
      ".mr-hide{display:none!important}" +
      ".mr-numwrap{display:flex;align-items:center;gap:8px}" +
      ".mr-numwrap em{font-style:normal;color:#8b8d96;font-size:12px;white-space:nowrap}" +
      ".mr-field input[type=number],.mr-field select{width:100%;min-height:42px;padding:9px 12px;background:#0a0b0e;color:#fff;border:1px solid #23252d;border-radius:12px;font:inherit;font-size:14px;font-weight:700;outline:none}" +
      ".mr-field input[type=number]:focus,.mr-field select:focus{border-color:#ff9f1a;box-shadow:0 0 0 2px rgba(255,159,26,.16)}" +
      ".mr-field select option{background:#13141a;color:#fff}" +
      ".mr-switch{display:inline-flex;align-items:center;gap:10px;cursor:pointer}" +
      ".mr-switch input{position:absolute;opacity:0;pointer-events:none}" +
      ".mr-track{position:relative;width:42px;height:24px;border-radius:999px;background:#2a2d36;transition:background .15s}" +
      ".mr-track::after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}" +
      ".mr-switch input:checked+.mr-track{background:#ff9f1a}" +
      ".mr-switch input:checked+.mr-track::after{transform:translateX(18px)}" +
      ".mr-switch input:focus-visible+.mr-track{box-shadow:0 0 0 2px rgba(255,159,26,.4)}" +
      ".mr-switch b{min-width:26px;font-size:13px;color:#e4e4e7}" +
      ".mr-presets{display:flex;flex-wrap:wrap;align-items:center;gap:8px}" +
      ".mr-presets span{color:#8b8d96;font-size:12px;font-weight:700;margin-right:4px}" +
      ".mr-presets button{padding:8px 14px;border-radius:999px;border:1px solid #1f2128;background:#0e0f13;color:#e4e4e7;font:inherit;font-size:12px;font-weight:700;cursor:pointer}" +
      ".mr-presets button:hover{border-color:#ff9f1a;color:#ff9f1a}" +
      ".mr-note{margin:10px 0 0;color:#8b8d96;font-size:12px;line-height:1.5}" +
      ".mr-note b{color:#e4e4e7}" +
      ".mr-sum-row{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #1a1c22;font-size:13px;color:#8b8d96}" +
      ".mr-sum-row b{color:#f4f4f5;text-align:right;font-weight:700}" +
      ".mr-sum-row:last-child{border-bottom:0}" +
      ".mr-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}" +
      ".mr-actions button{flex:1;min-width:120px;padding:11px 14px;border-radius:12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;border:1px solid #23252d}" +
      ".mr-ghost{background:#13141a;color:#e4e4e7}.mr-ghost:hover{background:#1a1c22}" +
      ".mr-primary{background:linear-gradient(90deg,#ff9f1a,#ffb340);border-color:#ff9f1a!important;color:#14100a}.mr-primary:hover:not(:disabled){filter:brightness(1.08)}" +
      ".mr-primary:disabled{opacity:.5;cursor:not-allowed}" +
      ".mr-msg{margin-top:14px;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.5}" +
      ".mr-msg ul{margin:6px 0 0 18px;padding:0}" +
      ".mr-msg.ok{background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.3);color:#4ade80}" +
      ".mr-msg.warn{background:rgba(255,159,26,.1);border:1px solid rgba(255,159,26,.3);color:#ff9f1a}" +
      ".mr-msg.err{background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);color:#f87171}" +
      ".mr-msg.info{background:#13141a;border:1px solid #1f2128;color:#8b8d96}" +
      "@media(max-width:1000px){.mr-layout{grid-template-columns:1fr}.mr-card.sticky{position:static}.mr-title{font-size:32px}}" +
      "@media(max-width:480px){.mr-grid{grid-template-columns:1fr}}" +
      ".mr-page button[data-preset]:disabled,.mr-page button[data-reset]:disabled,.mr-page input:disabled,.mr-page select:disabled,.mr-page input:disabled+.mr-track{opacity:.5;cursor:not-allowed}";

    function injectStyles() {
      if (document.getElementById("cc-match-rules-css")) return;
      var el = document.createElement("style");
      el.id = "cc-match-rules-css";
      el.textContent = CSS;
      document.head.appendChild(el);
    }

    /* ---------------- public API ---------------- */
    window.initMatchRules = function () {
      if (typeof window.destroyMatchRules === "function")
        window.destroyMatchRules();
      var host = document.getElementById("matchRulesRoot");
      if (!host) return;
      root = host;
      injectStyles();

      // NEW: open on the tournament's own sport (falls back to cricket)
      var first =
        (host.getAttribute("data-sport") || "").toLowerCase().trim() ||
        detectSport();

      S = {
        tid: tournamentId(),
        sport:
          ["cricket", "football", "kabaddi"].indexOf(first) !== -1
            ? first
            : "cricket",
        data: {},
        saved: {},
        dirty: {},
        auto: { maxWickets: true, maxOversPerBowler: true },
        msg: null,
        saving: false,
        locked: false,
        source: "browser",
      };
      root.innerHTML =
        '<div class="mr-page"><p class="mr-sub">Loading match rules…</p></div>';
      root.addEventListener("input", onInput);
      root.addEventListener("change", onInput);
      root.addEventListener("click", onClick);
      var mine = S;
      loadAll()
        .then(function () {
          if (S !== mine) return;
          renderAll();
        })
        .catch(function (e) {
          console.error("Match rules failed to load:", e);
          if (S !== mine) return;
          SPORTS.forEach(function (s) {
            S.data[s[0]] = clone(DEFAULTS[s[0]]);
          });
          computeAuto();
          renderAll();
        });
    };

    window.destroyMatchRules = function () {
      if (root) {
        root.removeEventListener("input", onInput);
        root.removeEventListener("change", onInput);
        root.removeEventListener("click", onClick);
        root.innerHTML = "";
      }
      root = null;
      S = null;
    };

    /* other pages (fixtures, scorekeeper) can read the saved rules */
    window.CCMatchRules = {
      get: function (tid, sport) {
        return readLocal(tid, sport);
      },
    };

    /* mount automatically when the section is loaded into the page */
    if (document.getElementById("matchRulesRoot")) {
      setTimeout(function () {
        if (!S) window.initMatchRules();
      }, 0);
    }
  })();

  /* ===== MATCH RULES [2/2]: the sidebar item ===== */
  /* =========================================================
     SIDEBAR ITEM — adds "Match Rules" to the tournament sidebar
     (between Participants and Fixtures) and opens the Match Rules
     screen beside it.

     UPDATED: the item now shows in EVERY section of the manage page
     (Overview, Participants, Fixtures, Live Scoring, ...), not only
     after Live Scoring -> match is opened. A MutationObserver puts the
     item back whenever a section switch or re-render removes it.
     Safe to load more than once: an older copy cleans itself up.
     ========================================================= */
  (function () {
    "use strict";

    var NAV_ID = "ccMatchRulesNav";
    var OVERLAY_ID = "ccMatchRulesOverlay";
    var ICON =
      '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/>' +
      '<line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/>' +
      '<line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/>' +
      '<line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/>' +
      '<line x1="16" x2="16" y1="18" y2="22"/>';
    var st = {
      item: null,
      list: null,
      side: null,
      overlay: null,
      tokens: [],
      prev: [],
      listClickHandler: null,
      observer: null,
      timer: null,
    };

    /* if this file is loaded again (section change), remove the old copy first */
    if (typeof window.__ccMatchRulesNavCleanup === "function") {
      try {
        window.__ccMatchRulesNavCleanup();
      } catch (e) {
        /* ignore */
      }
    }

    function norm(s) {
      return (s || "").replace(/\s+/g, " ").trim();
    }

    /* the sidebar entries are siblings: find "Participants" next to "Fixtures" */
    function findNav() {
      var w = document.createTreeWalker(document.body, 4, null),
        n;
      while ((n = w.nextNode())) {
        if (norm(n.nodeValue) !== "Participants") continue;
        var el = n.parentElement;
        while (el && el !== document.body) {
          var p = el.parentElement;
          if (!p) break;
          var fx = Array.prototype.filter.call(p.children, function (c) {
            return (
              c !== el && c.id !== NAV_ID && norm(c.textContent) === "Fixtures"
            );
          })[0];
          if (fx) return { item: el, fixtures: fx, list: p };
          el = p;
        }
      }
      return null;
    }

    function findSidebar(list) {
      var best = list,
        el = list;
      while (el && el !== document.body) {
        var r = el.getBoundingClientRect();
        if (r.width >= window.innerWidth * 0.45) break;
        if (r.width > 0 && r.left <= 2) best = el;
        el = el.parentElement;
      }
      return best;
    }

    function activeTokens(list) {
      var kids = Array.prototype.slice.call(list.children),
        freq = {},
        out = [];
      function toks(k) {
        return String(k.getAttribute("class") || "")
          .split(/\s+/)
          .filter(Boolean);
      }
      kids.forEach(function (k) {
        toks(k).forEach(function (t) {
          freq[t] = (freq[t] || 0) + 1;
        });
      });
      kids.forEach(function (k) {
        toks(k).forEach(function (t) {
          if (
            freq[t] === 1 &&
            /active|current|selected/i.test(t) &&
            out.indexOf(t) === -1
          )
            out.push(t);
        });
      });
      return out;
    }

    function buildItem(src) {
      var c = src.cloneNode(true);
      [c]
        .concat(Array.prototype.slice.call(c.querySelectorAll("*")))
        .forEach(function (e) {
          Array.prototype.slice.call(e.attributes).forEach(function (a) {
            if (/^(data-|on|id$|href$|aria-current$)/i.test(a.name))
              e.removeAttribute(a.name);
          });
        });
      c.id = NAV_ID;
      c.setAttribute("role", "button");
      c.setAttribute("tabindex", "0");
      c.style.cursor = "pointer";
      var w = document.createTreeWalker(c, 4, null),
        n;
      while ((n = w.nextNode())) {
        if (norm(n.nodeValue) === "Participants") {
          n.nodeValue = n.nodeValue.replace("Participants", "Match Rules");
          break;
        }
      }
      var old = c.querySelector("svg, i, img");
      if (old) {
        if (old.tagName.toLowerCase() === "svg") old.innerHTML = ICON;
        else {
          var svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
          );
          ["class", "width", "height"].forEach(function (a) {
            if (old.getAttribute(a)) svg.setAttribute(a, old.getAttribute(a));
          });
          if (!svg.getAttribute("width")) {
            svg.setAttribute("width", "20");
            svg.setAttribute("height", "20");
          }
          svg.setAttribute("viewBox", "0 0 24 24");
          svg.setAttribute("fill", "none");
          svg.setAttribute("stroke", "currentColor");
          svg.setAttribute("stroke-width", "2");
          svg.setAttribute("stroke-linecap", "round");
          svg.innerHTML = ICON;
          old.parentNode.replaceChild(svg, old);
        }
      }
      return c;
    }

    function markActive(on) {
      var item = st.item;
      if (!item || !st.list) return;
      if (st.tokens.length) {
        if (on) {
          st.prev = [];
          Array.prototype.forEach.call(st.list.children, function (k) {
            if (
              k !== item &&
              st.tokens.some(function (t) {
                return k.classList.contains(t);
              })
            ) {
              st.prev.push(k);
              st.tokens.forEach(function (t) {
                k.classList.remove(t);
              });
            }
          });
          st.tokens.forEach(function (t) {
            item.classList.add(t);
          });
        } else {
          st.tokens.forEach(function (t) {
            item.classList.remove(t);
          });
          var someoneActive = Array.prototype.some.call(
            st.list.children,
            function (k) {
              return st.tokens.some(function (t) {
                return k.classList.contains(t);
              });
            }
          );
          if (!someoneActive)
            st.prev.forEach(function (k) {
              st.tokens.forEach(function (t) {
                k.classList.add(t);
              });
            });
        }
      } else {
        item.style.background = on ? "rgba(255,145,77,.14)" : "";
        item.style.color = on ? "#ff9f1a" : "";
      }
    }

    function place() {
      if (!st.overlay || !st.side) return;
      var r = st.side.getBoundingClientRect();
      st.overlay.style.left = Math.round(r.right) + "px";
      st.overlay.style.top = Math.max(0, Math.round(r.top)) + "px";
    }

    function open() {
      if (st.overlay) return;
      var bg = getComputedStyle(document.body).backgroundColor;
      if (!bg || bg === "transparent" || /rgba\(0, 0, 0, 0\)/.test(bg))
        bg = "#0b0d12";
      var m = /\/tournament\/manage\/(\d+)/.exec(location.pathname);
      var ov = document.createElement("div");
      ov.id = OVERLAY_ID;
      ov.style.cssText =
        "position:fixed;z-index:900;right:0;bottom:0;overflow:auto;box-sizing:border-box;padding:28px 50px 60px;background:" +
        bg +
        ";";
      var sportEl = document.querySelector("[data-tournament-sport]");
      ov.innerHTML =
        '<div id="matchRulesRoot" class="cc-root" data-tournament-id="' +
        (m ? m[1] : "") +
        '" data-sport="' +
        (sportEl ? sportEl.getAttribute("data-tournament-sport") : "") +
        '"></div>';
      document.body.appendChild(ov);
      st.overlay = ov;
      mrLog("Match Rules opened");
      place();
      markActive(true);
      window.addEventListener("resize", place);
      window.initMatchRules();
    }

    function close() {
      if (!st.overlay) return;
      window.removeEventListener("resize", place);
      window.destroyMatchRules();
      if (st.overlay.parentNode) st.overlay.parentNode.removeChild(st.overlay);
      st.overlay = null;
      mrLog("Match Rules closed");
      markActive(false);
    }

    /* put the item into the sidebar; returns true when it is in place */
    function install() {
      if (st.item && st.item.isConnected) return true;

      /* the sidebar was re-rendered and our item is gone: forget old refs */
      if (st.item && !st.item.isConnected) {
        if (st.overlay) close();
        if (st.list && st.listClickHandler)
          st.list.removeEventListener("click", st.listClickHandler, true);
        st.item = null;
        st.list = null;
        st.listClickHandler = null;
      }

      var stray = document.getElementById(NAV_ID);
      if (stray && stray.parentNode) stray.parentNode.removeChild(stray);

      var f = findNav();
      if (!f) return false;
      st.list = f.list;
      st.side = findSidebar(f.list);
      st.tokens = activeTokens(f.list);
      st.item = buildItem(f.item);
      f.list.insertBefore(st.item, f.fixtures);
      mrLog("sidebar item inserted between Participants and Fixtures");
      st.item.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        open();
      });
      st.item.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
      // any other sidebar entry closes Match Rules (runs before that entry's own handler)
      st.listClickHandler = function (e) {
        if (st.overlay && st.item && !st.item.contains(e.target)) close();
      };
      f.list.addEventListener("click", st.listClickHandler, true);
      return true;
    }

    /* cheap check on every page change; the full search runs only when needed */
    function check() {
      st.timer = null;
      if (st.item && st.item.isConnected) return;
      install();
    }
    function schedule() {
      if (st.timer) return;
      st.timer = setTimeout(check, 200);
    }

    function cleanup() {
      if (st.observer) {
        st.observer.disconnect();
        st.observer = null;
      }
      if (st.timer) {
        clearTimeout(st.timer);
        st.timer = null;
      }
      if (st.overlay) close();
      if (st.list && st.listClickHandler)
        st.list.removeEventListener("click", st.listClickHandler, true);
      var el = document.getElementById(NAV_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
      st.item = null;
      st.list = null;
      st.listClickHandler = null;
    }

    function start() {
      install();
      var m = /\/tournament\/manage\/(\d+)/.exec(location.pathname);
      if (m) {
        fetch("/api/organizer/tournament/" + m[1] + "/rules", {
          credentials: "same-origin",
        })
          .then(function (r) {
            return r.ok ? r.json() : null;
          })
          .then(function (d) {
            if (d && !d.cricket && !d.football && !d.kabaddi) open();
          });
      }
      /* keep the item alive across section switches and sidebar re-renders */
      if (window.MutationObserver && !st.observer) {
        st.observer = new MutationObserver(function () {
          if (st.item && st.item.isConnected) return;
          schedule();
        });
        st.observer.observe(document.body, { childList: true, subtree: true });
      }
      window.addEventListener("popstate", schedule);
      window.addEventListener("hashchange", schedule);
    }

    window.__ccMatchRulesNavCleanup = function () {
      window.removeEventListener("popstate", schedule);
      window.removeEventListener("hashchange", schedule);
      cleanup();
    };

    window.openMatchRules = open;
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", start);
    else start();
  })();

  /* #########################################################################
     ### MATCH RULES — END                                                 ###
     ######################################################################### */

  /* ---------------- Public API ---------------- */
  window.initScorekeeper = function () {
    if (typeof window.destroyScorekeeper === "function") {
      window.destroyScorekeeper();
    }

    var host = document.getElementById("scorekeeperRoot");
    if (!host) return;

    const matchId = host.dataset.matchId;

    // Retrieve the scorer's token saved after successful OTP verification.
    const storedMatchId = sessionStorage.getItem("scorerMatchId");

    // Only use the token if it belongs to this particular match.
    const scorerToken =
      storedMatchId === String(matchId)
        ? sessionStorage.getItem("scorerToken")
        : null;

    // Scorer sends the token; organizer connects without a scorer token.
    window.CricketWS.connect(
      matchId,
      function (updatedState) {
        console.log("New score state:", updatedState);

        if (!state || !state.cricket || !root) {
          return;
        }

        var c = state.cricket;
        var d = updatedState;

        if (
          (d.inningsNumber || 1) !== c.innings ||
          (d.matchStatus === "COMPLETED") !== (state.status === "completed")
        ) {
          loadRealMatch().then(render);
          return;
        }

        // Store the latest active ball event ID for Undo
        c.latestEventId = d.latestEventId || null;

        c.battingTeamKey =
          d.battingTeam === c.teamA.name
            ? "A"
            : d.battingTeam === c.teamB.name
            ? "B"
            : c.battingTeamKey;

        // Update score for the actual batting team
        if (c.battingTeamKey === "A") {
          c.teamA.score = d.totalRuns != null ? d.totalRuns : 0;
          c.teamA.wickets = d.wickets != null ? d.wickets : 0;
          c.teamA.overs = (d.overs || 0) + "." + (d.balls || 0);
        } else if (c.battingTeamKey === "B") {
          c.teamB.score = d.totalRuns != null ? d.totalRuns : 0;
          c.teamB.wickets = d.wickets != null ? d.wickets : 0;
          c.teamB.overs = (d.overs || 0) + "." + (d.balls || 0);
        }

        // Update total legal balls
        c.legalBalls = (d.overs || 0) * 6 + (d.balls || 0);

        // Update target and innings
        c.target = d.target || 0;
        c.innings = d.inningsNumber || 1;

        // Update striker
        if (d.currentStriker) {
          c.striker = {
            id: d.currentStriker.playerId,
            name: d.currentStriker.playerName,
            runs: d.currentStriker.runs || 0,
            balls: d.currentStriker.ballsFaced || 0,
          };
        } else {
          c.striker = null;
        }

        // Update non-striker
        if (d.currentNonStriker) {
          c.nonStriker = {
            id: d.currentNonStriker.playerId,
            name: d.currentNonStriker.playerName,
            runs: d.currentNonStriker.runs || 0,
            balls: d.currentNonStriker.ballsFaced || 0,
          };
        } else {
          c.nonStriker = null;
        }

        // Update bowler
        if (d.currentBowler) {
          c.bowler = {
            id: d.currentBowler.playerId,
            name: d.currentBowler.playerName,
            balls:
              (d.currentBowler.overs || 0) * 6 + (d.currentBowler.balls || 0),
            runs: d.currentBowler.runsConceded || 0,
            wickets: d.currentBowler.wickets || 0,
          };
        } else {
          c.bowler = null;
        }

        // Update extras
        c.extras = {
          wide: d.wides || 0,
          noBall: d.noBalls || 0,
          bye: d.byes || 0,
          legBye: d.legByes || 0,
        };

        // Update recent deliveries
        c.currentOverBalls = (d.recentBalls || []).map(function (ball) {
          return {
            label: ball,
            type: "run",
          };
        });

        // Check whether an incoming batter is required
        // Check whether an incoming batter is required
        var needsIncomingBatter =
          d.matchStatus === "LIVE" &&
          (!d.currentStriker || !d.currentNonStriker);

        c.awaitingBatter = needsIncomingBatter;

        c.awaitingSlot = !d.currentStriker
          ? "striker"
          : !d.currentNonStriker
          ? "non-striker"
          : null;

        // Check whether the next bowler is required
        var needsNextBowler =
          d.matchStatus === "LIVE" &&
          !needsIncomingBatter &&
          d.awaitingNextBowler === true;

        c.awaitingBowler = needsNextBowler;

        // Match remains active while waiting for a player selection
        state.matchState = d;

        state.started = d.matchStatus === "LIVE";

        // Open the required selection popup
        if (needsIncomingBatter) {
          if (!window.__ccIncomingBatterPopupOpen) {
            window.__ccIncomingBatterPopupOpen = true;
            openSquads("cricket");
          }
        } else if (needsNextBowler) {
          if (!state.picker || state.picker.kind !== "bowler") {
            state.picker = bowlerPicker();
          }
        }

        // Refresh the scoreboard
        render();
      },
      {
        scorerSessionToken: scorerToken,
      }
    );

    root = host;
    state = createState();
    injectStyles();

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    tickTimer = setInterval(tick, 1000);
    // render(); // shows the page right away (demo data for a moment)
    loadRealMatch().then(function () {
      render();
    }); // then redraws with the real data
  };

  window.destroyScorekeeper = function () {
    if (window.CricketWS && window.CricketWS.disconnect) {
      window.CricketWS.disconnect();
    }

    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    if (queuedResetTimer) {
      clearTimeout(queuedResetTimer);
      queuedResetTimer = null;
    }

    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);

    if (window.CCSquads) window.CCSquads.close();
    if (root) root.innerHTML = "";
    var extra = document.getElementById("cc-scorekeeper-extra");
    if (extra && extra.parentNode) extra.parentNode.removeChild(extra);

    root = null;
    state = null;
  };
})();
