(function () {
  var C = window.COUNCIL;
  document.getElementById("presiding").textContent = C.presiding;
  document.getElementById("goal").textContent = C.goal;
  document.getElementById("filing").textContent = C.filing;

  // Seat positions across the table: three left, Umbrix center, three right.
  var POS = {
    "left-0": 9, "left-1": 23, "left-2": 37,
    "center-0": 50,
    "right-0": 63, "right-1": 77, "right-2": 91
  };

  var membersEl = document.getElementById("members");
  var scene = document.getElementById("scene");
  var report = document.getElementById("report");
  var reportBody = document.getElementById("report-body");
  var hint = document.getElementById("hint");
  var lastFocus = null;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  C.members.forEach(function (m) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "member " + (m.side === "center" ? "center" : "holo");
    b.style.left = POS[m.side + "-" + m.slot] + "%";
    b.style.setProperty("--hue", m.hue);
    b.setAttribute("aria-label", m.name + ", " + m.role + " — open report");
    b.innerHTML =
      '<span class="plate"><span class="p-name">' + esc(m.name.toUpperCase()) + '</span>' +
      '<span class="p-role">' + esc(m.role) + "</span></span>" +
      '<span class="figure"><span class="shoulders"></span><span class="head"></span>' +
      '<span class="glyph">' + esc(m.sigil) + "</span></span>" +
      '<span class="base"></span>';
    b.addEventListener("click", function () { openReport(m, b); });
    membersEl.appendChild(b);
  });

  function openReport(m, btn) {
    lastFocus = btn;
    // Zoom the scene toward the chosen executive, then reveal the report.
    scene.style.transformOrigin = POS[m.side + "-" + m.slot] + "% 45%";
    scene.classList.add("zoomed");
    hint.style.visibility = "hidden";
    setTimeout(function () {
      reportBody.innerHTML = renderReport(m);
      report.hidden = false;
      document.getElementById("stage").hidden = true;
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.getElementById("back").focus();
    }, 620);
  }

  function renderReport(m) {
    var agents = m.agents.map(function (a) {
      return '<div class="agent"><span class="a-name">' + esc(a.name) + '</span> ' +
        '<span class="a-origin">(' + esc(a.origin) + ')</span>' +
        '<div class="a-role">' + esc(a.role) + "</div>" +
        "<p>" + esc(a.task) + "</p>" +
        '<p class="a-kpi">KPI: ' + esc(a.kpi) + "</p></div>";
    }).join("");
    var plan = m.plan.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("");
    return (
      '<div class="r-head"><div class="r-seat">SEAT ' + esc(m.seat) + " / VII</div>" +
      "<h2>" + esc(m.name.toUpperCase()) + "</h2>" +
      '<div class="r-role' + (m.side === "center" ? " solid" : "") + '">' + esc(m.role) + "</div></div>" +
      '<div class="r-card"><h3>MANDATE</h3><p>' + esc(m.mandate) + "</p>" +
      "<p><strong>Projects:</strong> " + esc(m.projects) + "</p>" +
      "<p><strong>Schedule:</strong> " + esc(m.schedule) + "</p></div>" +
      '<div class="r-card"><h3>LATEST REPORT</h3><p>' + esc(m.headline) + "</p></div>" +
      '<div class="r-card"><h3>TEAM — ' + m.agents.length + " AGENTS</h3>" + agents + "</div>" +
      '<div class="r-card"><h3>3-MONTH PLAN</h3><ul>' + plan + "</ul></div>" +
      '<div class="r-card"><h3>RULING QUEUE</h3><p>' + esc(m.ruling) + "</p></div>"
    );
  }

  document.getElementById("back").addEventListener("click", function () {
    report.hidden = true;
    var stage = document.getElementById("stage");
    stage.hidden = false;
    hint.style.visibility = "";
    requestAnimationFrame(function () {
      scene.classList.remove("zoomed");
      if (lastFocus) lastFocus.focus();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !report.hidden) {
      document.getElementById("back").click();
    }
  });
})();
