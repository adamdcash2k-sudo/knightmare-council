(function () {
  var C = window.COUNCIL;
  document.getElementById("presiding").textContent = C.presiding;
  document.getElementById("goal").textContent = C.goal;
  document.getElementById("filing").textContent =
    "Fri 07:00 Paimon · 07:10 Vassago · 07:20 Dantalion · 07:40 Belial · 08:00 Umbrix · 08:10 Bune · 08:20 Marbas · 08:35 Consolidation CT";

  // Left-to-right as seated in Adam's hero art, with each figure's center
  // measured on the 1952x1088 image so the zones sit on the executives.
  var SEATS = [
    { id: "vassago",   x: 7.2,  w: 12.5 },
    { id: "paimon",    x: 20.5, w: 12.5 },
    { id: "dantalion", x: 33.3, w: 12.5 },
    { id: "umbrix",    x: 50.5, w: 16 },
    { id: "belial",    x: 66.6, w: 12.5 },
    { id: "bune",      x: 79.7, w: 12.5 },
    { id: "marbas",    x: 92.2, w: 12.5 }
  ];
  var byId = {};
  C.members.forEach(function (m) { byId[m.id] = m; });
  var ordered = SEATS.map(function (s) { return byId[s.id]; });

  var scene = document.getElementById("scene");
  var seatsEl = document.getElementById("seats");
  var report = document.getElementById("report");
  var reportBody = document.getElementById("report-body");
  var hint = document.getElementById("hint");
  var backBtn = document.getElementById("back");
  var scrim = document.getElementById("scrim");
  var closeBtn = document.getElementById("report-close");
  var nextBtn = document.getElementById("next");
  var current = null;
  var seatBtns = {}, navBtns = {};

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Live session clock, Central.
  function tick() {
    var now = new Date();
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago", month: "short", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    });
    document.getElementById("clock").textContent = fmt.format(now).toUpperCase() + " CT";
  }
  tick(); setInterval(tick, 1000);

  // Mapped seats over the hero art. Each seat carries a feathered,
  // figure-shaped glow copy of the hero (aligned pixel-for-pixel via
  // --bgw/--bgl) so hovering brightens that one executive — no square.
  SEATS.forEach(function (s, i) {
    var m = byId[s.id];
    var b = document.createElement("button");
    b.type = "button";
    b.className = "seat" + (m.side === "center" ? " center" : "");
    b.style.left = s.x + "%";
    b.style.width = s.w + "%";
    // Glow copy registration: full-scene image scaled to seat width,
    // offset so this figure lands exactly over itself.
    b.style.setProperty("--bgw", (10000 / s.w) + "%");
    b.style.setProperty("--bgl", (-(s.x - s.w / 2) / s.w * 100) + "%");
    b.setAttribute("aria-label", m.name + ", " + m.role + " — open report");
    b.innerHTML =
      '<span class="halo" aria-hidden="true" style="animation-delay:' + (i * 0.7) + 's"></span>' +
      '<span class="glow" aria-hidden="true" style="animation-delay:' + (i * 0.7) + 's">' +
      '<img src="assets/boardroom-hero.webp" alt=""></span>' +
      '<span class="plate"><span class="p-name">' + esc(m.name.toUpperCase()) +
      '</span><span class="p-role">' + esc(m.role) + "</span></span>";
    b.addEventListener("click", function () { openReport(m); });
    seatsEl.appendChild(b);
    seatBtns[m.id] = b;
  });

  // Session seat sigils + bottom seat nav, same left-to-right order.
  var sessionSeats = document.getElementById("session-seats");
  var navSeats = document.getElementById("nav-seats");
  ordered.forEach(function (m) {
    var sb = document.createElement("button");
    sb.type = "button";
    sb.className = m.side === "center" ? "center" : "";
    sb.title = m.name + " — " + m.role;
    sb.setAttribute("aria-label", "Open " + m.name + " report");
    sb.textContent = m.sigil;
    sb.addEventListener("click", function () { openReport(m); });
    sessionSeats.appendChild(sb);

    var nb = document.createElement("button");
    nb.type = "button";
    nb.className = m.side === "center" ? "center" : "";
    nb.setAttribute("aria-label", "Open " + m.name + " report");
    nb.innerHTML = '<span class="n-sigil">' + esc(m.sigil) + '</span><span class="n-name">' +
      esc(m.name.toUpperCase()) + "</span>";
    nb.addEventListener("click", function () { openReport(m); });
    navSeats.appendChild(nb);
    navBtns[m.id] = nb;
  });

  function rulingKey(m) { return "council-ruling-" + m.id; }

  var executedExecs = {};
  fetch("https://api.github.com/repos/adamdcash2k-sudo/knightmare-council/issues?state=closed&per_page=50")
    .then(function(r){return r.json();})
    .then(function(list){
      (list||[]).forEach(function(i){
        var m=/RULING:\s*(\w+)/i.exec(i.title||"");
        if(m) executedExecs[m[1].toLowerCase()] = i.number;
      });
      if(current){ reportBody.innerHTML = renderReport(current); wireRulings(current); }
    }).catch(function(){});


  function renderReport(m) {
    var agents = m.agents.map(function (a) {
      return '<div class="agent"><span class="a-name">' + esc(a.name) + '</span> ' +
        '<span class="a-origin">(' + esc(a.origin) + ')</span>' +
        '<div class="a-role">' + esc(a.role) + "</div>" +
        "<p>" + esc(a.task) + "</p>" +
        '<p class="a-kpi">KPI: ' + esc(a.kpi) + "</p></div>";
    }).join("");
    var plan = m.plan.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("");
    var ruled = null;
    try { ruled = localStorage.getItem(rulingKey(m)); } catch (e) {}
    var btns = ["approve", "edit", "kill"].map(function (v) {
      return '<button type="button" data-ruling="' + v + '"' +
        (ruled === v ? ' class="ruled"' : "") + ">" + v.toUpperCase() + "</button>";
    }).join("");
    return (
      '<div class="r-panes"><div class="r-pane r-left">' +
      '<div class="r-kicker">◆ EXECUTIVE REPORT · SEAT ' + esc(m.seat) + " / VII ◆</div>" +
      '<h3 class="name">' + esc(m.name.toUpperCase()) + "</h3>" +
      '<p class="r-role' + (m.side === "center" ? " solid" : "") + '">' + esc(m.role) + "</p>" +
      '<p class="r-sched">' + esc(m.schedule) + "</p>" +
      '<div class="r-sec"><h4>MANDATE</h4><p>' + esc(m.mandate) + "</p>" +
      "<p><strong>Projects:</strong> " + esc(m.projects) + "</p></div>" +
      '<div class="r-sec"><h4>AGENT TEAM — ' + m.agents.length + "</h4>" + agents + "</div>" +
      '</div><div class="r-pane r-right">' +
      '<div class="r-sec"><h4>LATEST REPORT</h4><p>' + esc(m.headline) + "</p></div>" +
      '<div class="r-sec"><h4>JAN – MAR PLAN</h4><ul>' + plan + "</ul></div>" +
      '<div class="r-sec"><h4>RULING QUEUE</h4><p>' + esc(m.ruling) + "</p>" +
      '<div class="ruling-btns">' + btns + "</div>" +
      (executedExecs[m.id] ? '<p class="ruled-note">✓ Executed — GitHub issue #' + executedExecs[m.id] + ' closed</p>' : (ruled ? '<p class="ruled-note">You ruled: ' + esc(ruled) + " (saved on this device)</p>" : "")) +
      "</div></div></div>"
    );
  }

  function openReport(m) {
    current = m;
    var seat = SEATS.filter(function (s) { return s.id === m.id; })[0];
    // Zoom the table toward the chosen executive.
    scene.style.transformOrigin = seat.x + "% 48%";
    scene.classList.add("zoomed");
    hint.style.opacity = "0";
    Object.keys(seatBtns).forEach(function (id) {
      seatBtns[id].classList.toggle("active", id === m.id);
      navBtns[id].classList.toggle("active", id === m.id);
    });
    reportBody.innerHTML = renderReport(m);
    report.hidden = false;
    scrim.hidden = false;
    document.body.classList.add("report-open");
    report.scrollTop = 0;
    backBtn.hidden = false;
    nextBtn.hidden = false;
    wireRulings(m);
  }
  var rulingModal=document.getElementById("ruling-modal"), rmTitle=document.getElementById("rm-title"),
      rmItem=document.getElementById("rm-item"), rmNote=document.getElementById("rm-note"),
      rmReq=document.getElementById("rm-required"), rmStatus=document.getElementById("rm-status"),
      pendingRuling=null;
  function rulingText(m, verdict, note){
    return "RULING: " + m.name + " — " + verdict.toUpperCase() + "\n" +
      "Executive: " + m.name + " (" + m.role + ")\n" +
      "Item: " + m.ruling + "\n" +
      "Verdict: " + verdict.toUpperCase() + "\n" +
      "Adam note: " + (note || "(none)") + "\n" +
      "Action: Umbrix route to " + m.name + " and their agent team, execute within gates (no sends/spend/publish without Adam approval; After Dark needs Meagan explicit yes), report back in TECH/IT and on this issue, then close.";
  }
  function wireRulings(m) {
    reportBody.querySelectorAll("[data-ruling]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pendingRuling={m:m, verdict:btn.dataset.ruling};
        rmTitle.textContent=btn.dataset.ruling.toUpperCase()+" — "+m.name.toUpperCase();
        rmItem.textContent=m.ruling;
        rmReq.textContent=btn.dataset.ruling==="edit"?"(required for EDIT)":"(optional)";
        rmNote.value=""; rmStatus.textContent="";
        rulingModal.hidden=false; rmNote.focus();
      });
    });
  }
  document.getElementById("rm-cancel").addEventListener("click",function(){rulingModal.hidden=true;pendingRuling=null;});
  document.getElementById("rm-copy").addEventListener("click",function(){
    if(!pendingRuling)return;
    var note=rmNote.value.trim();
    if(pendingRuling.verdict==="edit"&&!note){rmStatus.textContent="EDIT needs a note — tell them what to change.";return;}
    var text=rulingText(pendingRuling.m,pendingRuling.verdict,note);
    function done(){rmStatus.textContent="Copied. Paste it to Umbrix in chat and it actions.";}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done,function(){rmStatus.textContent=text;});}
    else{rmStatus.textContent=text;}
  });
  document.getElementById("rm-submit").addEventListener("click",function(){
    if(!pendingRuling)return;
    var m=pendingRuling.m, verdict=pendingRuling.verdict, note=rmNote.value.trim();
    if(verdict==="edit"&&!note){rmStatus.textContent="EDIT needs a note — tell them what to change.";return;}
    try{localStorage.setItem(rulingKey(m),verdict);}catch(e){}
    var title="RULING: "+m.name+" "+verdict.toUpperCase()+" — "+m.ruling.slice(0,80);
    var body=rulingText(m,verdict,note);
    var url="https://github.com/adamdcash2k-sudo/knightmare-council/issues/new?title="+encodeURIComponent(title)+"&body="+encodeURIComponent(body)+"&labels=ruling";
    window.open(url,"_blank");
    rmStatus.textContent="GitHub opened prefilled — tap Submit new issue there. Umbrix checks rulings daily and actions them.";
    reportBody.innerHTML=renderReport(m); wireRulings(m);
  });

  function backToTable() {
    current = null;
    report.hidden = true;
    scrim.hidden = true;
    document.body.classList.remove("report-open");
    backBtn.hidden = true;
    nextBtn.hidden = true;
    hint.style.opacity = "";
    scene.classList.remove("zoomed");
    Object.keys(seatBtns).forEach(function (id) {
      seatBtns[id].classList.remove("active");
      navBtns[id].classList.remove("active");
    });
  }
  backBtn.addEventListener("click", backToTable);
  closeBtn.addEventListener("click", backToTable);
  scrim.addEventListener("click", backToTable);
  nextBtn.addEventListener("click", function () {
    if (!current) return;
    var i = ordered.indexOf(current);
    openReport(ordered[(i + 1) % ordered.length]);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !report.hidden) backToTable();
  });

  // Deep link: ?seat=belial opens that executive's report.
  var want = new URLSearchParams(location.search).get("seat");
  if (want && byId[want]) openReport(byId[want]);
})();
