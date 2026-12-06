document.addEventListener("DOMContentLoaded", () => {
  let currentSelectedTeamId = null;

  (function injectChampionCallLogo() {
    const navbarLeft = document.querySelector(".navbar-left");
    const toggleBtn = document.querySelector(".toggle-btn");
    const sidebar = document.querySelector(".sidebar");

    if (!navbarLeft || !toggleBtn) return;
    if (navbarLeft.querySelector(".cc-nav-logo")) return;

    const logo = document.createElement("div");
    logo.className = "cc-nav-logo";
    logo.innerHTML = `
      <i class="fa-solid fa-trophy"></i>
      <span class="cc-nav-logo-text">CHAMPION<span class="cc-nav-logo-accent">CALL</span></span>
    `;

    navbarLeft.insertBefore(logo, toggleBtn);

    function syncLogoVisibility() {
      const isCollapsed = sidebar && sidebar.classList.contains("collapsed");
      logo.classList.toggle("cc-nav-logo-hidden", isCollapsed);
    }

    syncLogoVisibility();

    if (sidebar) {
      const observer = new MutationObserver(syncLogoVisibility);
      observer.observe(sidebar, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }
  })();

  // ============================================================
  // CHANGED: the .tab buttons (Overview / Participants / Brackets /
  // Settings) were removed from the HTML. Tab switching is now driven
  // entirely by the sidebar links (.sidebar-link[data-tab]) instead.
  // ============================================================
  const panels = document.querySelectorAll(".tab-panel");
  const sidebarLinks = document.querySelectorAll(".sidebar-link[data-tab]");
  const appBody = document.body;

  function switchTab(tabName) {
    panels.forEach((p) => p.classList.remove("active"));

    const target = document.getElementById("tab-" + tabName);
    if (target) target.classList.add("active");

    sidebarLinks.forEach((l) => l.classList.remove("active"));
    const matchingSidebarLink = document.querySelector(
      `.sidebar-link[data-tab="${tabName}"]`
    );
    if (matchingSidebarLink) matchingSidebarLink.classList.add("active");

    if (tabName === "participants") {
      appBody.classList.add("hide-top-section");
    } else {
      appBody.classList.remove("hide-top-section");
    }

    localStorage.setItem("manageTournamentActiveTab", tabName);
    localStorage.setItem("manageTournamentActiveTabTimestamp", Date.now());
  }

  const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

  const savedTab = localStorage.getItem("manageTournamentActiveTab");
  const savedTimestamp = localStorage.getItem(
    "manageTournamentActiveTabTimestamp"
  );
  // CHANGED: valid tab names now come from the sidebar links (data-tab),
  // since the old .tab button list no longer exists.
  const validTabNames = Array.from(sidebarLinks).map((l) => l.dataset.tab);

  const isRecent =
    savedTimestamp && Date.now() - Number(savedTimestamp) < SESSION_TIMEOUT_MS;

  if (savedTab && validTabNames.includes(savedTab) && isRecent) {
    switchTab(savedTab);
  } else {
    switchTab("overview");
  }

  // CHANGED: sidebar links now call switchTab() directly instead of
  // trying to click a (now nonexistent) .tab button.
  sidebarLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      switchTab(link.dataset.tab);
    });
  });

  const settingsForm = document.getElementById("settings-form");
  if (settingsForm) {
    settingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      alert(
        "Tournament settings saved (wire this up to your backend endpoint)."
      );
    });
  }

  document.querySelectorAll(".btn-mini-delete").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".fixture-card");
      if (card && confirm("Delete this fixture?")) {
        card.remove();
      }
    });
  });

  document.querySelectorAll(".btn-mini-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      alert("Open edit-fixture modal here.");
    });
  });

  const allGenerateBtns = document.querySelectorAll(
    "#generateFixturesBtn, #generate-fixtures-btn"
  );
  allGenerateBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openChoiceModal();
    });
  });

  document.querySelectorAll(".btn-danger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.textContent.trim();
      if (
        confirm(
          `Are you sure you want to: ${action}? This action cannot be undone.`
        )
      ) {
        alert(`${action} confirmed. Wire this to your backend.`);
      }
    });
  });

  const teamDrawerOverlay = document.getElementById("teamDrawerOverlay");
  const teamSlideDrawer = document.getElementById("teamSlideDrawer");
  const drawerCloseBtn = document.getElementById("drawerCloseBtn");
  const drawerTeamName = document.getElementById("drawerTeamName");
  const drawerApproveBtn = document.getElementById("drawerApproveBtn");
  const drawerRejectBtn = document.getElementById("drawerRejectBtn");

  document.body.addEventListener("click", (e) => {
    const teamCell = e.target.closest(".clickable-team");
    if (!teamCell) return;

    const teamName = teamCell.textContent.trim();
    const teamId = teamCell.getAttribute("data-team-id");

    currentSelectedTeamId = teamId;

    if (!teamId || teamId === "null") {
      console.error(
        "Missing 'data-team-id' attribute on the clicked row!",
        teamCell
      );
      alert(
        "Error: Team ID is missing in the HTML! Please check your Thymeleaf template."
      );
      return;
    }

    if (drawerTeamName) drawerTeamName.textContent = teamName;

    if (teamSlideDrawer) teamSlideDrawer.classList.add("active");
    if (teamDrawerOverlay) teamDrawerOverlay.classList.add("active");

    const squadListContainer = document.getElementById("drawerSquadList");
    const teamStatusEl = document.getElementById("drawerTeamStatus");

    if (squadListContainer) {
      squadListContainer.innerHTML =
        '<li class="squad-member-row">Loading roster...</li>';
    }

    fetch(`/api/organizer/tournament/team/${teamId}/players`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch team players");
        }
        return response.json();
      })
      .then((data) => {
        if (teamStatusEl && data.status) {
          let statusClass = "status-pending";
          let statusText = data.status;

          if (data.status === "APPROVED" || data.status === "CONFIRMED") {
            statusClass = "status-approved";
            statusText = "✓ Approved";
          } else if (data.status === "REJECTED") {
            statusClass = "status-rejected";
            statusText = "✕ Rejected";
          } else {
            statusText = "⏱ " + data.status;
          }

          teamStatusEl.innerHTML = `<span class="status-pill ${statusClass}" style="padding: 4px 10px; border-radius: 20px; font-weight: 600; font-size: 12px; display: inline-block; ${
            statusClass === "status-approved"
              ? "background: rgba(46, 204, 113, 0.2); color: #2ecc71;"
              : statusClass === "status-rejected"
              ? "background: rgba(231, 76, 60, 0.2); color: #e74c3c;"
              : "background: rgba(243, 156, 18, 0.2); color: #f39c12;"
          }">${statusText}</span>`;
        }

        if (squadListContainer && data.roster) {
          squadListContainer.innerHTML = "";

          if (data.roster.length === 0) {
            squadListContainer.innerHTML =
              '<li class="squad-member-row">No players added yet.</li>';
            return;
          }

          data.roster.sort((a, b) => {
            const getPriority = (role) => {
              if (role === "CAPTAIN") return 1;
              if (role === "VICE_CAPTAIN") return 2;
              return 3;
            };
            return getPriority(a.roleInTeam) - getPriority(b.roleInTeam);
          });

          data.roster.forEach((player) => {
            const playerName =
              player.playerProfile && player.playerProfile.fullName
                ? player.playerProfile.fullName
                : "Unknown Player";

            const playerId =
              player.playerProfile && player.playerProfile.id
                ? player.playerProfile.id
                : "";

            let roleLabel = "";
            if (player.roleInTeam === "CAPTAIN") roleLabel = " (Captain)";
            else if (player.roleInTeam === "VICE_CAPTAIN")
              roleLabel = " (Vice-Captain)";

            const li = document.createElement("li");
            li.className = "squad-member-row";
            li.innerHTML = `
              <span class="player-name clickable-player" data-player-id="${playerId}" style="cursor: pointer; color: #ff914d; font-weight: 500;">
                ${playerName} <span style="color: #a1a1aa; font-size: 11px;">${roleLabel}</span>
              </span>
              <button
                class="btn-mini btn-view-id"
                data-player="${playerName}"
                data-doc="${
                  player.idProofUrl ||
                  (player.playerProfile
                    ? player.playerProfile.playerIdProof
                    : "") ||
                  ""
                }"
              >
                View ID
              </button>
            `;
            squadListContainer.appendChild(li);
          });
        }
      })
      .catch((error) => {
        console.error("Error loading players data:", error);
        if (squadListContainer) {
          squadListContainer.innerHTML =
            '<li class="squad-member-row" style="color: #ff914d;">Failed to load players.</li>';
        }
      });
  });

  function closeTeamDrawer() {
    if (teamSlideDrawer) teamSlideDrawer.classList.remove("active");
    if (teamDrawerOverlay) teamDrawerOverlay.classList.remove("active");
  }

  if (drawerCloseBtn) drawerCloseBtn.addEventListener("click", closeTeamDrawer);
  if (teamDrawerOverlay)
    teamDrawerOverlay.addEventListener("click", closeTeamDrawer);

  document.body.addEventListener("click", (e) => {
    const playerSpan = e.target.closest(".clickable-player");
    if (!playerSpan) return;

    const playerId = playerSpan.getAttribute("data-player-id");
    if (!playerId) return;

    fetch(`/api/organizer/player/${playerId}/details`)
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch player details");
        return response.json();
      })
      .then((profile) => {
        document.getElementById("modalPlayerAvatar").src =
          profile.profileImage ||
          "https://ui-avatars.com/api/?name=Player&background=151518&color=ff914d";
        document.getElementById("modalPlayerName").innerText =
          profile.fullName || "Unknown Player";
        document.getElementById("modalPlayerUsername").innerText =
          "@" + (profile.username || "player");
        document.getElementById("modalPlayerSport").innerText =
          profile.primarySport || "Not specified";
        document.getElementById("modalPlayerSkill").innerText =
          profile.skillLevel || "Not specified";
        document.getElementById("modalPlayerRole").innerText =
          profile.playerRole || "Not specified";
        document.getElementById("modalPlayerExp").innerText =
          (profile.yearsOfExperience || 0) + " Years";

        document.getElementById("playerProfileModal").style.display = "flex";
      })
      .catch((error) => {
        console.error("Error loading player profile:", error);
      });
  });

  window.closePlayerProfileModal = function () {
    const modal = document.getElementById("playerProfileModal");
    if (modal) modal.style.display = "none";
  };

  if (drawerApproveBtn) {
    drawerApproveBtn.addEventListener("click", () => {
      const teamName = drawerTeamName
        ? drawerTeamName.textContent.trim()
        : "this team";

      Swal.fire({
        title: "Approve Team?",
        text: `Are you sure you want to approve "${teamName}"?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#ff6b00",
        cancelButtonColor: "#333",
        confirmButtonText: "Yes, Approve",
        cancelButtonText: "Cancel",
        background: "#1a1a1a",
        color: "#fff",
      }).then((result) => {
        if (result.isConfirmed) {
          fetch(
            `/api/organizer/tournament/team/${currentSelectedTeamId}/approve`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
            }
          )
            .then((response) => {
              if (!response.ok) throw new Error("Failed to approve team");
              return response.text();
            })
            .then(() => {
              window.location.reload();
            })
            .catch((error) => {
              console.error("Error approving team:", error);
              Swal.fire({
                title: "Error!",
                text: "Failed to approve team. Please try again.",
                icon: "error",
                confirmButtonColor: "#ff6b00",
                background: "#1a1a1a",
                color: "#fff",
              });
            });
        }
      });
    });
  }

  if (drawerRejectBtn) {
    drawerRejectBtn.addEventListener("click", () => {
      const teamName = drawerTeamName
        ? drawerTeamName.textContent.trim()
        : "this team";

      Swal.fire({
        title: "Reject Team?",
        text: `Are you really sure you want to reject "${teamName}"?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#e74c3c",
        cancelButtonColor: "#333",
        confirmButtonText: "Yes, Reject",
        cancelButtonText: "Cancel",
        background: "#1a1a1a",
        color: "#fff",
      }).then((result) => {
        if (result.isConfirmed) {
          fetch(
            `/api/organizer/tournament/team/${currentSelectedTeamId}/reject`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
            }
          )
            .then((response) => {
              if (!response.ok) throw new Error("Failed to reject team");
              return response.text();
            })
            .then(() => {
              window.location.reload();
            })
            .catch((error) => {
              console.error("Error rejecting team:", error);
              Swal.fire({
                title: "Error!",
                text: "Failed to reject team. Please try again.",
                icon: "error",
                confirmButtonColor: "#ff6b00",
                background: "#1a1a1a",
                color: "#fff",
              });
            });
        }
      });
    });
  }

  const docModalOverlay = document.getElementById("docModalOverlay");
  const docModalCloseBtn = document.getElementById("docModalCloseBtn");
  const docModalTitle = document.getElementById("docModalTitle");
  const docPreviewImage = document.getElementById("docPreviewImage");

  document.body.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-view-id");
    if (!btn) return;

    e.stopPropagation();
    const playerName = btn.getAttribute("data-player");
    const docUrl = btn.getAttribute("data-doc");

    if (docModalTitle) docModalTitle.textContent = `${playerName} - ID Proof`;
    if (docPreviewImage) docPreviewImage.src = docUrl;

    if (docModalOverlay) docModalOverlay.classList.add("active");
  });

  document.querySelectorAll(".btn-view-receipt").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const receiptUrl = btn.getAttribute("data-receipt");

      if (docModalTitle)
        docModalTitle.textContent = "Payment Entry Fee Receipt";
      if (docPreviewImage) docPreviewImage.src = receiptUrl;

      if (docModalOverlay) docModalOverlay.classList.add("active");
    });
  });

  function closeDocModal() {
    if (docModalOverlay) docModalOverlay.classList.remove("active");
  }

  if (docModalCloseBtn)
    docModalCloseBtn.addEventListener("click", closeDocModal);
  if (docModalOverlay) {
    docModalOverlay.addEventListener("click", (e) => {
      if (e.target === docModalOverlay) closeDocModal();
    });
  }

  const filterDropdownBtn = document.getElementById("filterDropdownBtn");
  const filterMenu = document.getElementById("filterMenu");

  if (filterDropdownBtn && filterMenu) {
    filterDropdownBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      filterMenu.classList.toggle("active");
    });

    document.addEventListener("click", (e) => {
      if (
        !filterDropdownBtn.contains(e.target) &&
        !filterMenu.contains(e.target)
      ) {
        filterMenu.classList.remove("active");
      }
    });
  }

  const searchInput = document.querySelector('.search-box input[type="text"]');
  const filterOptions = document.querySelectorAll(".filter-option");
  let currentStatusFilter = "ALL";

  function applyTableFilters() {
    const keyword = searchInput ? searchInput.value.toLowerCase().trim() : "";
    const teamRows = document.querySelectorAll(".team-row");
    const noTeamsMessageRow = document.getElementById("noTeamsMessageRow");
    let visibleCount = 0;

    teamRows.forEach((row) => {
      const teamNameEl = row.querySelector(".name-cell");
      const statusPill = row.querySelector(".status-pill");

      if (!teamNameEl) return;

      const teamNameText = teamNameEl.textContent.toLowerCase().trim();
      const statusText = statusPill
        ? statusPill.textContent.toLowerCase().trim()
        : "";

      const matchesSearch = teamNameText.includes(keyword);

      let matchesStatus = false;
      if (currentStatusFilter === "ALL") {
        matchesStatus = true;
      } else if (
        currentStatusFilter === "PENDING" &&
        statusText.includes("pending")
      ) {
        matchesStatus = true;
      } else if (
        currentStatusFilter === "APPROVED" &&
        (statusText.includes("approved") || statusText.includes("confirmed"))
      ) {
        matchesStatus = true;
      } else if (
        currentStatusFilter === "REJECTED" &&
        statusText.includes("rejected")
      ) {
        matchesStatus = true;
      }

      if (matchesSearch && matchesStatus) {
        row.style.display = "";
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    });

    if (noTeamsMessageRow) {
      noTeamsMessageRow.style.display = visibleCount === 0 ? "" : "none";
    }
  }

  if (searchInput) {
    searchInput.addEventListener("input", applyTableFilters);
  }

  filterOptions.forEach((option) => {
    option.addEventListener("click", (e) => {
      e.preventDefault();
      currentStatusFilter = option.getAttribute("data-status").toUpperCase();
      applyTableFilters();
      if (filterMenu) filterMenu.classList.remove("active");
    });
  });

  applyTableFilters();
});

function getTournamentId() {
  const inputField = document.getElementById("tournamentId");
  if (inputField && inputField.value) return inputField.value;

  const pathSegments = window.location.pathname.split("/");
  const index = pathSegments.indexOf("tournaments");
  if (index !== -1 && pathSegments[index + 1]) {
    return pathSegments[index + 1];
  }
  console.error("Tournament ID could not be found!");
  return null;
}

function openChoiceModal() {
  Swal.fire({
    title: "Select Fixture Generation Method",
    text: "How would you like to set up the fixtures for this tournament?",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Automatic Generation",
    cancelButtonText: "Manual Creation",
    confirmButtonColor: "#ff6b00",
    cancelButtonColor: "#444",
    background: "#1a1a1a",
    color: "#fff",
    reverseButtons: true,
  }).then((result) => {
    if (result.isConfirmed) {
      confirmAutomaticGeneration();
    } else if (result.dismiss === Swal.DismissReason.cancel) {
      const tournamentId = getTournamentId();
      if (tournamentId) {
        window.location.href = `/tournaments/${tournamentId}/manual-fixtures`;
      }
    }
  });
}

function confirmAutomaticGeneration() {
  Swal.fire({
    title: "⚠️ Confirm Automatic Generation",
    text: "Are you sure you want to generate automatic fixtures? This will securely shuffle the approved teams and build your match schedules.",
    icon: "warning",
    showCloseButton: true,
    showCancelButton: true,
    confirmButtonText: "OK, Generate",
    cancelButtonText: "Cancel",
    confirmButtonColor: "#ff914d", // Updated to match your theme orange
    cancelButtonColor: "#27272a", // Sleek dark neutral border/button color
    background: "#18181c",
    color: "#fff",
  }).then((result) => {
    if (result.isConfirmed) {
      executeAutomaticGeneration();
    }
  });
}

async function executeAutomaticGeneration() {
  const tournamentId = getTournamentId();
  if (!tournamentId) {
    Swal.fire({
      title: "Error",
      text: "Tournament ID is missing.",
      icon: "error",
      confirmButtonColor: "#ff6b00",
      background: "#1a1a1a",
      color: "#fff",
    });
    return;
  }

  const loadingOverlay = document.getElementById("loadingOverlay");
  if (loadingOverlay) loadingOverlay.style.display = "flex";

  try {
    const response = await fetch(
      `/api/organizer/tournament/${tournamentId}/generate-fixtures`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }
    );

    if (loadingOverlay) loadingOverlay.style.display = "none";

    if (!response.ok) {
      const errorMsg = await response.text();
      throw new Error(errorMsg || "Failed to generate fixtures.");
    }

    Swal.fire({
      title: "🎉 Success!",
      text: "Fixtures generated successfully!",
      icon: "success",
      confirmButtonColor: "#2ecc71",
      background: "#1a1a1a",
      color: "#fff",
      confirmButtonText: "OK",
    }).then(() => {
      window.location.reload();
    });
  } catch (error) {
    if (loadingOverlay) loadingOverlay.style.display = "none";
    Swal.fire({
      title: "Error!",
      text: error.message,
      icon: "error",
      confirmButtonColor: "#ff6b00",
      background: "#1a1a1a",
      color: "#fff",
    });
  }
}
