(function () {
  "use strict";

  var root = document.documentElement.getAttribute("data-root") || "";
  var isEn = (document.documentElement.getAttribute("lang") || "").toLowerCase() === "en";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var burger = document.querySelector(".burger");
  var nav = document.querySelector(".nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var input = document.getElementById("player-search");
  var box = document.getElementById("player-suggest");
  var players = window.PLAYERS || [];
  var active = -1;

  function hideSuggest() {
    if (!box) return;
    box.hidden = true;
    box.innerHTML = "";
    active = -1;
  }

  function renderSuggest(q) {
    if (!box || !input) return;
    var query = q.trim().toLowerCase();
    if (!query) {
      hideSuggest();
      return;
    }
    var hits = [];
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var blob = (p.nick + " " + (p.name || "") + " " + (p.extra || "") + " " + (p.city || "")).toLowerCase();
      if (blob.indexOf(query) !== -1) hits.push(p);
      if (hits.length === 8) break;
    }
    if (!hits.length) {
      box.hidden = false;
      box.innerHTML = '<a href="' + esc(root + "players/") + '">' + (isEn ? "No players found — full list" : "Никого не нашли — весь список") + '</a>';
      active = -1;
      return;
    }
    box.hidden = false;
    box.innerHTML = hits.map(function (p, i) {
      var sub = [p.name, p.city].filter(Boolean).join(" · ");
      return '<a data-i="' + i + '" href="' + esc(root + p.href) + '">' + esc(p.nick) +
        (sub ? "<small>" + esc(sub) + "</small>" : "") + "</a>";
    }).join("");
    active = -1;
  }

  if (input && box) {
    input.addEventListener("input", function () { renderSuggest(input.value); });
    input.addEventListener("keydown", function (ev) {
      var links = box.querySelectorAll("a");
      if (ev.key === "Escape") { hideSuggest(); return; }
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        if (box.hidden) renderSuggest(input.value);
        var list = box.querySelectorAll("a");
        if (!list.length) return;
        ev.preventDefault();
        active += ev.key === "ArrowDown" ? 1 : -1;
        if (active < 0) active = list.length - 1;
        if (active >= list.length) active = 0;
        for (var i = 0; i < list.length; i++) list[i].classList.toggle("active", i === active);
        return;
      }
      if (ev.key === "Enter") {
        var list2 = box.querySelectorAll("a");
        if (!box.hidden && list2.length) {
          ev.preventDefault();
          var pick = list2[active >= 0 ? active : 0];
          window.location.href = pick.getAttribute("href");
        }
      }
    });
    document.addEventListener("click", function (ev) {
      if (!input.contains(ev.target) && !box.contains(ev.target)) hideSuggest();
    });
  }

  function showFacts(preferFresh) {
    var ul = document.getElementById("rot-facts");
    var all = window.FACTS || [];
    if (!ul || all.length < 4) return;
    var pool = all.slice();
    if (preferFresh && ul.dataset.ids) {
      var prev = {};
      ul.dataset.ids.split(",").forEach(function (id) { prev[id] = true; });
      var fresh = pool.filter(function (f) { return !prev[f.id]; });
      if (fresh.length >= 4) pool = fresh;
    }
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var pick = pool.slice(0, 4);
    ul.dataset.ids = pick.map(function (f) { return f.id; }).join(",");
    ul.innerHTML = "";
    pick.forEach(function (f) {
      var li = document.createElement("li");
      var b = document.createElement("b");
      b.textContent = f.n;
      var span = document.createElement("span");
      span.appendChild(document.createTextNode(f.t));
      if (f.d) {
        var small = document.createElement("small");
        small.textContent = f.d;
        span.appendChild(small);
      }
      li.appendChild(b);
      li.appendChild(span);
      ul.appendChild(li);
    });
  }

  var refresh = document.getElementById("facts-refresh");
  if (refresh) {
    showFacts(false);
    refresh.addEventListener("click", function () { showFacts(true); });
  }

  function cellValue(td) {
    if (!td) return "";
    if (td.getAttribute("data-v") != null) return td.getAttribute("data-v");
    return td.textContent.trim();
  }

  function sortTable(table, th) {
    var idx = th.cellIndex;
    var type = th.getAttribute("data-type") || "text";
    var key = String(idx);
    var dir = 1;
    if (table.dataset.sortKey === key) dir = table.dataset.sortDir === "1" ? -1 : 1;
    else dir = type === "num" ? -1 : 1;
    table.dataset.sortKey = key;
    table.dataset.sortDir = String(dir);
    var rows = Array.prototype.slice.call(table.tBodies[0].rows);
    rows.sort(function (a, b) {
      var av = cellValue(a.cells[idx]);
      var bv = cellValue(b.cells[idx]);
      var ae = av === "" || av == null;
      var be = bv === "" || bv == null;
      if (ae && be) return 0;
      if (ae) return 1;
      if (be) return -1;
      if (type === "num") {
        var an = parseFloat(av);
        var bn = parseFloat(bv);
        if (isNaN(an) && isNaN(bn)) return 0;
        if (isNaN(an)) return 1;
        if (isNaN(bn)) return -1;
        return (an - bn) * dir;
      }
      return String(av).localeCompare(String(bv), isEn ? "en" : "ru", { sensitivity: "base" }) * dir;
    });
    var body = table.tBodies[0];
    rows.forEach(function (r) { body.appendChild(r); });
    var ths = table.tHead.rows[0].cells;
    for (var i = 0; i < ths.length; i++) {
      var ind = ths[i].querySelector(".ind");
      if (ind) ind.textContent = ths[i] === th ? (dir < 0 ? "▼" : "▲") : "";
    }
  }

  document.querySelectorAll("table.sortable").forEach(function (table) {
    if (!table.tHead || !table.tBodies.length) return;
    Array.prototype.forEach.call(table.tHead.rows[0].cells, function (th) {
      if (!th.hasAttribute("data-sort")) return;
      if (!th.querySelector(".ind")) {
        var s = document.createElement("span");
        s.className = "ind";
        th.appendChild(s);
      }
      th.addEventListener("click", function () { sortTable(table, th); });
    });
  });

  function markScroll() {
    document.querySelectorAll(".scroll-x").forEach(function (wrap) {
      var wide = wrap.scrollWidth > wrap.clientWidth + 8;
      wrap.classList.toggle("can-scroll", wide);
      if (wide && !wrap.querySelector(".scroll-hint")) {
        var h = document.createElement("div");
        h.className = "scroll-hint";
        h.textContent = isEn ? "scroll sideways" : "листайте вбок";
        wrap.insertBefore(h, wrap.firstChild);
      }
    });
  }
  document.querySelectorAll(".scroll-x").forEach(function (wrap) {
    wrap.addEventListener("scroll", function () { wrap.classList.add("scrolled"); }, { once: true });
  });
  window.addEventListener("load", markScroll);
  window.addEventListener("resize", markScroll);

  document.querySelectorAll(".city-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      var panel = btn.parentElement.querySelector(".city-panel");
      if (panel) panel.hidden = open;
    });
  });

  var dirQ = document.getElementById("dir-q");
  function applyDir() {
    if (!dirQ) return;
    var q = dirQ.value.trim().toLowerCase();
    var shown = 0;
    document.querySelectorAll(".city-block").forEach(function (block) {
      var hits = 0;
      block.querySelectorAll(".pcard").forEach(function (card) {
        var blob = card.getAttribute("data-find") || "";
        var ok = !q || blob.indexOf(q) !== -1;
        card.classList.toggle("is-hide", !ok);
        if (ok) hits++;
      });
      block.classList.toggle("is-hide", hits === 0);
      var btn = block.querySelector(".city-toggle");
      var panel = block.querySelector(".city-panel");
      if (q && hits) {
        if (btn) btn.setAttribute("aria-expanded", "true");
        if (panel) panel.hidden = false;
      } else if (!q) {
        if (btn) btn.setAttribute("aria-expanded", "false");
        if (panel) panel.hidden = true;
      }
      shown += hits;
    });
    var count = document.getElementById("dir-count");
    if (count) count.textContent = isEn ? (q ? ("Showing " + shown + " of 152") : "152 players") : (q ? ("Показано " + shown + " из 152") : "152 участника");
  }
  if (dirQ) dirQ.addEventListener("input", applyDir);

  var form = document.getElementById("feedback-form");
  if (form) {
    var params = new URLSearchParams(window.location.search);
    var topic = document.getElementById("feedback-topic");
    var pageField = document.getElementById("feedback-page");
    var message = document.getElementById("feedback-message");
    var status = document.getElementById("copy-status");
    if (params.get("topic") === "removal" && topic) topic.value = isEn ? "Request removal of photo or data" : "Попросить удалить фото или данные";
    if (pageField) pageField.value = params.get("player") || params.get("page") || "";

    function letterText() {
      return (isEn ? "Topic: " : "Тема: ") + topic.value + (isEn ? "\nPage or player: " : "\nСтраница или участник: ") + pageField.value + "\n\n" + message.value;
    }
    function showCopied(text) {
      if (status) status.textContent = text;
    }
    function copyText(text, done) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { showCopied(done); }).catch(function () { showCopied(isEn ? "Could not copy" : "Не удалось скопировать"); });
      } else {
        showCopied(isEn ? "Could not copy" : "Не удалось скопировать");
      }
    }
    var copyMail = document.getElementById("copy-mail");
    if (copyMail) copyMail.addEventListener("click", function () { copyText("mif.nhl2005@gmail.com", isEn ? "Copied" : "Скопировано"); });
    var copyLetter = document.getElementById("copy-letter");
    if (copyLetter) copyLetter.addEventListener("click", function () { copyText(letterText(), isEn ? "Copied" : "Скопировано"); });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var href = "mailto:mif.nhl2005@gmail.com?subject=" + encodeURIComponent(topic.value) + "&body=" + encodeURIComponent(letterText());
      window.location.href = href;
    });
  }
})();
