/* Nidaly · web pública. Sin dependencias ni cookies. */
(function () {
  "use strict";
  var N = window.NIDALY || { t: {}, lang: "es" };
  var T = N.t;
  var lang = N.lang;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") e.className = attrs[k]; else e.setAttribute(k, attrs[k]);
    });
    if (text != null) e.textContent = text;
    return e;
  }
  function fmt(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ""; });
  }
  function date(iso) {
    try { return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso)); }
    catch (e) { return iso.slice(0, 10); }
  }
  function pick(tr) {
    // Textos por idioma: el de la página, si no español, si no el primero que haya.
    if (!tr) return {};
    return tr[lang] || tr.es || tr[Object.keys(tr)[0]] || {};
  }
  function params() { return new URLSearchParams(location.search); }

  // ---------- Cabecera ----------
  var page = document.body.getAttribute("data-page");
  $all("[data-nav]").forEach(function (a) {
    if (a.getAttribute("data-nav") === page && page !== "index") a.setAttribute("aria-current", "page");
  });
  var menu = $(".menu-btn"), nav = $(".nav");
  if (menu && nav) menu.addEventListener("click", function () {
    var open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  });
  // Con la sesión de la app abierta (misma web, misma memoria del
  // navegador), la web se sigue viendo igual y «Entrar» pasa a «Mi espacio».
  // Solo se mira si hay sesión; no se lee ni se envía nada de ella.
  function hasSession() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!/^sb-[a-z0-9]+-auth-token$/.test(k)) continue;
        var v = JSON.parse(localStorage.getItem(k) || "null");
        if (v && v.refresh_token) return true;
      }
    } catch (e) {}
    return false;
  }
  if (hasSession()) {
    $all("[data-session-label]").forEach(function (a) {
      a.textContent = a.getAttribute("data-session-label");
    });
  }
  $all(".langs a[hreflang]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { localStorage.setItem("nidaly-lang", a.getAttribute("hreflang")); } catch (e) {}
    });
  });
  document.addEventListener("click", function (e) {
    var d = $(".langs[open]");
    if (d && !d.contains(e.target)) d.removeAttribute("open");
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var d = $(".langs[open]");
    if (d) { d.removeAttribute("open"); $("summary", d).focus(); }
  });

  // ---------- Portada: las cuatro habitaciones ----------
  var tabs = $all("[role=tab][data-room]");
  // La foto de cada habitación se baja al ir a ella, no al abrir la web.
  function loadPhoto(room) {
    var pic = $(".bg-" + room), img = pic && $("img", pic);
    if (!img || !img.hasAttribute("data-src")) return Promise.resolve();
    $all("[data-srcset]", pic).forEach(function (s) {
      s.srcset = s.getAttribute("data-srcset"); s.removeAttribute("data-srcset");
    });
    img.src = img.getAttribute("data-src");
    img.removeAttribute("data-src");
    return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
  }
  var room = "";
  function enter(name) {
    room = name;
    tabs.forEach(function (b) {
      var on = b.getAttribute("data-room") === name;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $all(".room").forEach(function (r) { r.classList.toggle("on", r.getAttribute("data-room") === name); });
    loadPhoto(name).then(function () {
      if (room !== name) return;
      $all(".bg").forEach(function (p) { p.classList.toggle("on", p.classList.contains("bg-" + name)); });
    });
  }
  tabs.forEach(function (b, i) {
    var name = b.getAttribute("data-room");
    b.addEventListener("pointerenter", function () { loadPhoto(name); });
    b.addEventListener("click", function () { enter(name); });
    b.addEventListener("keydown", function (e) {
      var step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      var next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      enter(next.getAttribute("data-room"));
    });
  });
  // La lista de la compra, la tarjeta de repaso y el temporizador de muestra.
  var buy = $all("#buy input"), left = $("#buy-left");
  buy.forEach(function (c) {
    c.addEventListener("change", function () {
      var n = buy.filter(function (x) { return !x.checked; }).length;
      left.textContent = n ? fmt(left.getAttribute("data-left"), { n: n }) : left.getAttribute("data-done");
    });
  });
  var flash = $("#flash");
  if (flash) flash.addEventListener("click", function () {
    var seen = flash.getAttribute("data-seen") !== "1";
    flash.setAttribute("data-seen", seen ? "1" : "0");
    flash.textContent = flash.getAttribute(seen ? "data-a" : "data-q");
  });
  var timer = $("#timer");
  if (timer) {
    var ring = timer.parentNode, clock = $(".ring-big", ring), arc = $(".arc", ring);
    var total = 25 * 60, secs = total, ticking = 0;
    var round = parseFloat(arc.getAttribute("stroke-dasharray"));
    timer.addEventListener("click", function () {
      if (ticking) { clearInterval(ticking); ticking = 0; }
      else ticking = setInterval(function () {
        secs = secs > 0 ? secs - 1 : total;
        clock.textContent = String(Math.floor(secs / 60)).padStart(2, "0") + ":" + String(secs % 60).padStart(2, "0");
        arc.setAttribute("stroke-dashoffset", round * (1 - secs / total));
      }, 1000);
      timer.classList.toggle("going", !!ticking);
      timer.setAttribute("aria-label", timer.getAttribute(ticking ? "data-pause" : "data-resume"));
    });
  }

  // ---------- Servidor ----------
  function rest(path) {
    if (!N.url) return Promise.reject(new Error("no-config"));
    return fetch(N.url + "/rest/v1/" + path, { headers: { apikey: N.key, Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); });
  }
  function fn(name, body) {
    if (!N.url) return Promise.reject(new Error("no-config"));
    return fetch(N.url + "/functions/v1/" + name, {
      method: "POST",
      headers: { apikey: N.key, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || "http " + r.status); e.code = j.error; throw e; }
        return j;
      });
    });
  }
  function state(box, text) { box.innerHTML = ""; box.appendChild(el("p", { class: "state" }, text)); }

  // ---------- Noticias ----------
  var newsBox = $(".news-list");
  var slug = params().get("n");
  if (newsBox) {
    var limit = parseInt(newsBox.getAttribute("data-news-limit"), 10) || 10;
    state(newsBox, T.news_loading);
    rest("news?select=slug,published_at,translations&status=eq.published&order=published_at.desc&limit=" + limit)
      .then(function (rows) {
        if (slug && page === "news") return showArticle(rows, slug);
        newsBox.innerHTML = "";
        if (!rows.length) return state(newsBox, T.news_empty);
        rows.forEach(function (r) {
          var tr = pick(r.translations);
          var a = el("a", { class: "news-item", href: "news.html?n=" + encodeURIComponent(r.slug) });
          a.appendChild(el("time", { datetime: r.published_at }, date(r.published_at)));
          a.appendChild(el("h3", null, tr.title || r.slug));
          if (tr.summary) a.appendChild(el("p", null, tr.summary));
          newsBox.appendChild(a);
        });
      })
      .catch(function () { state(newsBox, T.news_error); });
  }
  function showArticle(rows, s) {
    var r = rows.filter(function (x) { return x.slug === s; })[0];
    var art = $("#article");
    newsBox.hidden = true;
    art.hidden = false;
    art.innerHTML = "";
    art.appendChild(el("a", { class: "back", href: "news.html" }, T.news_back));
    if (!r) { art.appendChild(el("p", { class: "state" }, T.news_empty)); return; }
    var tr = pick(r.translations);
    art.appendChild(el("time", { datetime: r.published_at }, date(r.published_at)));
    art.appendChild(el("h2", null, tr.title || r.slug));
    document.title = (tr.title || r.slug) + " · Nidaly";
    var body = el("div", { class: "body" });
    String(tr.body || tr.summary || "").split(/\n\s*\n/).forEach(function (p) {
      if (p.trim()) body.appendChild(el("p", null, p.trim()));
    });
    art.appendChild(body);
  }

  // ---------- Descargas ----------
  var PF = ["web", "android", "ios", "windows", "macos"];
  function myPlatform() {
    var ua = navigator.userAgent || "";
    if (/android/i.test(ua)) return "android";
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    if (/Windows/.test(ua)) return "windows";
    if (/Macintosh|Mac OS X/.test(ua)) return "macos";
    return "web";
  }
  function fillPlatform(li, list) {
    // list: versiones de esa plataforma, la más nueva primero.
    var pf = li.getAttribute("data-pf");
    var live = list.filter(function (r) { return r.status === "available"; });
    var cur = live[0];
    $all(".pf-state, .btn, details, .pf-ver", li).forEach(function (n) { n.remove(); });
    if (!cur) {
      li.classList.remove("ready");
      if (pf === "web") li.classList.add("ready");
      li.appendChild(el("p", { class: "pf-state" }, pf === "web" ? T.dl_ready : T.dl_soon));
      if (pf === "web") addWeb(li);
      return;
    }
    li.classList.add("ready");
    var notes = pick(cur.notes);
    li.appendChild(el("p", { class: "pf-state" }, fmt(T.dl_version, { v: cur.version })));
    li.appendChild(el("p", { class: "pf-ver note" }, fmt(T.dl_date, { d: date(cur.released_at) })));
    if (notes.text) {
      var d = el("details");
      d.appendChild(el("summary", null, T.dl_notes));
      d.appendChild(el("p", { class: "notes" }, notes.text));
      li.appendChild(d);
    }
    var old = live.slice(1);
    if (old.length) {
      var h = el("details");
      h.appendChild(el("summary", null, T.dl_history));
      var ul = el("ul", { class: "history" });
      old.forEach(function (r) {
        var item = el("li");
        var label = fmt(T.dl_version, { v: r.version }) + " · " + date(r.released_at);
        if (r.url && pf !== "ios" && pf !== "web") {
          item.appendChild(el("a", { href: r.url, rel: "noopener" }, label));
        } else item.textContent = label;
        ul.appendChild(item);
      });
      h.appendChild(ul);
      li.appendChild(h);
    }
    if (pf === "web") addWeb(li);
    else if (cur.url) li.appendChild(el("a", { class: "btn btn-small", href: cur.url, rel: "noopener" },
      pf === "ios" ? T.dl_store_ios : T.dl_get));
  }
  function addWeb(li) { li.appendChild(el("a", { class: "btn btn-small", href: "../app/" }, T.dl_open_web)); }
  function showYours() {
    var mine = myPlatform();
    var src = $('.platform[data-pf="' + mine + '"]');
    var box = $("#dl-yours");
    if (!src || !box) return;
    var card = $(".dl-yours-card", box);
    card.innerHTML = "";
    card.appendChild(el("p", null, fmt(T.dl_yours_is, { pf: T["pf_" + mine] })));
    card.appendChild(src.cloneNode(true));
    box.hidden = false;
  }
  if (page === "download") {
    showYours();
    rest("app_releases?select=platform,version,released_at,status,url,notes&status=neq.draft&order=released_at.desc")
      .then(function (rows) {
        PF.forEach(function (pf) {
          var li = $('#platforms .platform[data-pf="' + pf + '"]');
          if (li) fillPlatform(li, rows.filter(function (r) { return r.platform === pf; }));
        });
        showYours();
      })
      .catch(function () { /* Se queda lo que trae la página: web lista y el resto «Próximamente». */ });
  }

  // ---------- Contacto ----------
  var form = $("#contact-form");
  var started = Date.now();
  var token = params().get("t");
  function setErr(id, msg) {
    var p = $("#e-" + id), input = $("#f-" + id);
    if (p) p.textContent = msg || "";
    if (input) { if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
      if (msg && p) input.setAttribute("aria-errormessage", "e-" + id); }
  }
  if (form && !token) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.name.value.trim(), email = form.email.value.trim(), msg = form.message.value.trim();
      var bad = null;
      setErr("name", name ? "" : T.ct_err_name); if (!name) bad = bad || "name";
      var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
      setErr("email", okMail ? "" : T.ct_err_email); if (!okMail) bad = bad || "email";
      setErr("message", msg.length >= 10 ? "" : T.ct_err_short); if (msg.length < 10) bad = bad || "message";
      setErr("consent", form.consent.checked ? "" : T.ct_err_consent); if (!form.consent.checked) bad = bad || "consent";
      $("#e-form").textContent = "";
      if (bad) { $("#e-form").textContent = T.ct_err_fields; $("#f-" + bad).focus(); return; }
      var btn = $("#f-send");
      btn.disabled = true; btn.textContent = T.ct_sending;
      fn("contact", {
        action: "create", name: name, email: email, topic: form.topic.value, message: msg,
        lang: lang, website: form.website.value, elapsed_ms: Date.now() - started, source: "web"
      }).then(function (res) {
        form.hidden = true;
        var box = $("#sent");
        box.innerHTML = "";
        box.appendChild(el("h2", null, T.ct_ok_title));
        box.appendChild(el("p", null, fmt(T.ct_ok_body, { n: res.number, email: email })));
        if (res.token) box.appendChild(el("a", { class: "btn btn-ghost btn-small", href: "contact.html?t=" + encodeURIComponent(res.token) }, T.ct_ok_follow));
        box.hidden = false;
        box.focus();
      }).catch(function (err) {
        $("#e-form").textContent = err.code === "rate_limited" ? T.ct_err_rate
          : err.code === "invalid_email" ? T.ct_err_email : T.ct_err_network;
      }).then(function () { btn.disabled = false; btn.textContent = T.ct_send; });
    });
  }

  // ---------- Seguir una petición (enlace del correo) ----------
  if (form && token) {
    form.hidden = true;
    var tk = $("#ticket");
    tk.hidden = false;
    state(tk, T.tk_loading);
    var load = function () {
      return fn("contact", { action: "view", token: token }).then(renderTicket)
        .catch(function () { state(tk, T.tk_not_found); });
    };
    load();
  }
  function renderTicket(res) {
    var tk = $("#ticket");
    tk.innerHTML = "";
    var head = el("div");
    head.appendChild(el("h2", null, fmt(T.tk_title, { n: res.number })));
    head.appendChild(el("span", { class: "status" }, T["tk_status_" + res.status] || res.status));
    tk.appendChild(head);
    (res.messages || []).forEach(function (m) {
      var box = el("div", { class: "msg" + (m.from_team ? " team" : "") });
      var h = el("header");
      h.appendChild(el("strong", null, m.from_team ? T.tk_team : T.tk_you));
      h.appendChild(el("time", { datetime: m.created_at }, date(m.created_at)));
      box.appendChild(h);
      box.appendChild(el("p", null, m.body));
      tk.appendChild(box);
    });
    if (res.status === "closed") { tk.appendChild(el("p", { class: "note" }, T.tk_closed_note)); return; }
    var f = el("form", { class: "form", novalidate: "" });
    var field = el("div", { class: "field" });
    var ta = el("textarea", { id: "f-reply", rows: "5", maxlength: "4000", "aria-label": T.tk_reply_send });
    field.appendChild(ta);
    var err = el("p", { class: "err", role: "alert" });
    field.appendChild(err);
    f.appendChild(field);
    var b = el("button", { class: "btn", type: "submit" }, T.tk_reply_send);
    f.appendChild(b);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = ta.value.trim();
      if (text.length < 2) { err.textContent = T.ct_err_short; ta.focus(); return; }
      b.disabled = true;
      fn("contact", { action: "user_reply", token: params().get("t"), message: text, lang: lang })
        .then(function () { return fn("contact", { action: "view", token: params().get("t") }); })
        .then(function (r) { renderTicket(r); var s = el("p", { class: "note", role: "status" }, T.tk_sent); $("#ticket").appendChild(s); })
        .catch(function (x) { err.textContent = x.code === "rate_limited" ? T.ct_err_rate : T.ct_err_network; b.disabled = false; });
    });
    tk.appendChild(f);
  }
})();
