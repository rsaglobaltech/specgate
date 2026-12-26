/*
 * Progressive enhancement for the documentation shell.
 *
 * Everything here is optional: the pages are rendered HTML and read fine with
 * this file blocked. What it adds is search, copy buttons, a theme toggle, the
 * mobile sidebar, and highlighting the heading you are currently reading.
 */
(function () {
  "use strict";

  var $ = function (sel, root) {
    return (root || document).querySelector(sel);
  };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  // ── Language ─────────────────────────────────────────────────────────────
  // The page's own `lang` picks the words below. Choosing a language in the
  // header is remembered, so the landing opens in it next time.
  var ES = document.documentElement.getAttribute("lang") === "es";
  var say_ = function (en, es) {
    return ES ? es : en;
  };
  $$(".top__lang a[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      try {
        localStorage.setItem("specgate-lang", a.getAttribute("data-lang"));
      } catch (e) {
        /* private browsing: the link still works */
      }
    });
  });

  // ── Theme ────────────────────────────────────────────────────────────────
  var themeBtn = $(".top__theme");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var current =
        document.documentElement.getAttribute("data-theme") ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      var next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("specgate-theme", next);
      } catch (e) {
        /* private browsing: the toggle still works for this page */
      }
    });
  }

  // ── Mobile navigation ────────────────────────────────────────────────────
  var menuBtn = $(".top__menu");
  var side = $("#side");
  if (menuBtn && side) {
    var menu = function (open) {
      side.classList.toggle("is-open", open);
      document.documentElement.classList.toggle("nav-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute(
        "aria-label",
        open
          ? say_("Close navigation", "Cerrar la navegación")
          : say_("Open navigation", "Abrir la navegación")
      );
    };
    menuBtn.addEventListener("click", function () {
      menu(!side.classList.contains("is-open"));
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && side.classList.contains("is-open")) {
        menu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (!side.classList.contains("is-open")) return;
      if (!side.contains(event.target) && !menuBtn.contains(event.target)) menu(false);
    });
  }
  // The page you are on, in sight inside a long menu.
  var here = side && $(".is-active", side);
  if (here && here.offsetTop > side.clientHeight - 80) {
    side.scrollTop = here.offsetTop - side.clientHeight / 2;
  }

  // ── Copy buttons ─────────────────────────────────────────────────────────
  //
  // The button sits in the block's header (`figcaption`) and the code in the
  // `pre` beside it: look in the whole block. It used to look inside the
  // header, found nothing, and did nothing.
  //
  // A terminal block holds a command and what it printed; what a reader wants
  // to paste is the command, so only its `$ ` lines are copied.
  var textToCopy = function (box) {
    var code = $("pre code", box) || $("code", box);
    if (!code) return null;
    var text = code.textContent;
    if (box.classList.contains("code--term")) {
      var cmds = text
        .split("\n")
        .filter(function (l) {
          return /^\$ /.test(l);
        })
        .map(function (l) {
          return l.slice(2);
        });
      if (cmds.length) text = cmds.join("\n");
    }
    return text.replace(/\n+$/, "");
  };
  // Where the Clipboard API is missing or refused (a page not served over
  // HTTPS, an embedded frame), the old way still works from a click.
  var copyFallback = function (text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };
  $$(".code__copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var box = btn.closest(".code") || btn.parentNode.parentNode;
      var text = box && textToCopy(box);
      if (text === null || text === undefined) return;
      var say = function (label, done) {
        btn.textContent = label;
        btn.classList.toggle("is-done", !!done);
        setTimeout(function () {
          btn.textContent = say_("Copy", "Copiar");
          btn.classList.remove("is-done");
        }, 1600);
      };
      var fallback = function () {
        say(copyFallback(text) ? say_("Copied", "Copiado") : say_("Press ⌘C", "Pulsa ⌘C"), true);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          say(say_("Copied", "Copiado"), true);
        }, fallback);
      } else {
        fallback();
      }
    });
  });

  // ── Collapsible sidebar groups ───────────────────────────────────────────
  //
  // `<details>` already opens and closes without help. What this adds is
  // memory: a reader who folds away four sections should not find them open
  // again on the next page. The group holding the current page is forced open
  // by the generator, so the remembered state never hides where you are.
  $$(".side__group").forEach(function (group) {
    var key = "specgate-nav:" + (group.getAttribute("data-group") || "");
    if (!group.hasAttribute("open")) {
      try {
        if (localStorage.getItem(key) === "open") group.open = true;
      } catch (e) {
        /* private browsing: groups just start as the generator left them */
      }
    }
    // The click, not `toggle`: that one also fires for the group the page opens
    // by itself, and every section ever visited would stay unfolded.
    $("summary", group).addEventListener("click", function () {
      try {
        localStorage.setItem(key, group.open ? "shut" : "open");
      } catch (e) {
        /* nothing to remember, nothing to do */
      }
    });
  });

  // ── Tabs ─────────────────────────────────────────────────────────────────
  //
  // Follows the ARIA tabs pattern: arrows move between tabs, Home and End jump
  // to the ends, and only the selected tab is in the tab order — so Tab leaves
  // the strip and enters the panel rather than walking every tab first.
  $$(".tabs").forEach(function (group) {
    var tabs = $$(".tabs__tab", group);
    var panels = $$(".tabs__panel", group);
    if (tabs.length === 0) return;

    var select = function (index, focus) {
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        if (panels[i]) panels[i].hidden = !on;
      });
      if (focus && tabs[index]) tabs[index].focus();
    };

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        select(i, false);
      });
      tab.addEventListener("keydown", function (event) {
        var next =
          event.key === "ArrowRight"
            ? (i + 1) % tabs.length
            : event.key === "ArrowLeft"
              ? (i - 1 + tabs.length) % tabs.length
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? tabs.length - 1
                  : -1;
        if (next === -1) return;
        event.preventDefault();
        select(next, true);
      });
    });
  });

  // ── Search palette ───────────────────────────────────────────────────────
  //
  // The index is fetched on first open, not on load: most readers never search,
  // and a documentation page should not spend their bandwidth on the chance
  // that they will.
  //
  // Records are one per heading as well as one per page, so a hit can land on
  // the section that answers the question rather than the top of a 1000-line
  // tutorial.
  var palette = $("#palette");
  var trigger = $("#search");
  var input = $("#palette-input");
  var results = $("#results");

  if (palette && trigger && input && results) {
    var records = null;
    var loading = false;
    var active = -1;
    var hits = [];
    var lastFocus = null;
    var base = location.pathname.replace(/[^/]*$/, "");
    var depth = (document.documentElement.getAttribute("data-slug") || "").split("/").length - 1;
    var up = new Array(depth + 1).join("../");

    var escapeHtml = function (value) {
      return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    };

    // Without accents and case: «adopcion» finds «adopción». One letter in, one
    // letter out, so a position in the plain text is the same in the original.
    var plain = function (value) {
      return Array.prototype.map
        .call(String(value || ""), function (ch) {
          return ch.normalize("NFD").charAt(0).toLowerCase() || ch;
        })
        .join("");
    };

    var mark = function (text, needle) {
      var at = plain(text).indexOf(needle);
      if (at === -1) return escapeHtml(text.slice(0, 110));
      // A window around the match, so the match is visible rather than
      // truncated away in a long paragraph.
      var from = Math.max(0, at - 30);
      var slice = text.slice(from, from + 120);
      var rel = at - from;
      return (
        (from > 0 ? "…" : "") +
        escapeHtml(slice.slice(0, rel)) +
        "<mark>" +
        escapeHtml(slice.slice(rel, rel + needle.length)) +
        "</mark>" +
        escapeHtml(slice.slice(rel + needle.length))
      );
    };

    var render = function (query) {
      var needle = plain(query.trim());
      var words = needle.split(/\s+/);
      results.innerHTML = "";
      hits = [];
      active = -1;

      if (!records) {
        results.innerHTML =
          '<p class="palette__empty">' + say_("Loading the index…", "Cargando el índice…") + "</p>";
        return;
      }
      if (needle.length < 2) {
        results.innerHTML =
          '<p class="palette__empty">' +
          say_("Type to search the documentation.", "Escribe para buscar en la documentación.") +
          "</p>";
        return;
      }

      // Every record is ranked before any is dropped: the best match may be the last one.
      var found = [];
      records.forEach(function (r) {
        var p = r.p || (r.p = { t: plain(r.title), s: plain(r.section), x: plain(r.text) });
        var all = p.t + " " + p.s + " " + p.x;
        var every = words.every(function (w) {
          return all.indexOf(w) !== -1;
        });
        if (!every) return;
        var has = function (where) {
          return where.indexOf(needle) !== -1;
        };
        var name = r.section ? p.s : p.t;
        var rank = name === needle ? 0 : has(name) ? 1 : has(p.t) ? 2 : has(p.x) ? 3 : 4;
        if (r.slug.indexOf("specs/") === 0) rank += 5;
        found.push({ r: r, rank: rank });
      });
      found.sort(function (a, b) {
        return a.rank - b.rank;
      });
      found = found.slice(0, 30);
      // One heading per page, in the order of its best match.
      var order = [];
      found.forEach(function (e) {
        if (order.indexOf(e.r.slug) === -1) order.push(e.r.slug);
      });
      found.sort(function (a, b) {
        return order.indexOf(a.r.slug) - order.indexOf(b.r.slug);
      });

      if (found.length === 0) {
        results.innerHTML =
          '<p class="palette__empty">' +
          say_("Nothing matches “", "Nada coincide con “") +
          escapeHtml(query.trim()) +
          "”.</p>";
        return;
      }

      var currentPage = null;
      var first = words[0];
      found.forEach(function (entry) {
        var r = entry.r;
        if (r.slug !== currentPage) {
          currentPage = r.slug;
          var head = document.createElement("div");
          head.className = "palette__group";
          head.textContent = r.title;
          results.appendChild(head);
        }
        var a = document.createElement("a");
        a.className = "palette__hit";
        a.setAttribute("role", "option");
        a.href = up + r.slug + ".html" + (r.hash ? "#" + r.hash : "");
        a.innerHTML =
          "<strong>" +
          escapeHtml(r.section || r.title) +
          "</strong><span>" +
          mark(r.text || "", r.p.x.indexOf(needle) !== -1 ? needle : first) +
          "</span>";
        results.appendChild(a);
        hits.push(a);
      });
      move(0);
    };

    var move = function (index) {
      if (hits.length === 0) return;
      active = (index + hits.length) % hits.length;
      hits.forEach(function (a, i) {
        a.classList.toggle("is-active", i === active);
        a.setAttribute("aria-selected", i === active);
      });
      hits[active].scrollIntoView({ block: "nearest" });
    };

    var load = function () {
      if (records || loading) return;
      loading = true;
      fetch(up + "assets/search-index.json")
        .then(function (res) {
          return res.json();
        })
        .then(function (data) {
          records = data;
          render(input.value);
        })
        .catch(function () {
          results.innerHTML =
            '<p class="palette__empty">' +
            say_(
              "The search index could not be loaded.",
              "No se pudo cargar el índice de búsqueda."
            ) +
            "</p>";
        });
    };

    var open = function () {
      lastFocus = document.activeElement;
      palette.hidden = false;
      document.body.style.overflow = "hidden";
      input.value = "";
      render("");
      load();
      input.focus();
    };

    var close = function () {
      palette.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    trigger.addEventListener("click", open);
    $$("[data-close]", palette).forEach(function (el) {
      el.addEventListener("click", close);
    });
    input.addEventListener("input", function () {
      render(input.value);
    });

    document.addEventListener("keydown", function (event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (palette.hidden) open();
        else close();
        return;
      }
      if (palette.hidden) return;

      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        move(active + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        move(active - 1);
      } else if (event.key === "Enter" && hits[active]) {
        event.preventDefault();
        hits[active].click();
      } else if (event.key === "Tab") {
        // The dialog is modal: focus stays in it until it closes.
        event.preventDefault();
        input.focus();
      }
    });

    void base;
  }

  // ── Highlight the section being read ─────────────────────────────────────
  // The last heading above the reader's eye line: there is always one marked.
  var tocLinks = $$(".toc a");
  if (tocLinks.length > 0) {
    var heads = tocLinks.map(function (a) {
      return document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
    });
    var waiting = false;
    var markSection = function () {
      waiting = false;
      var at = 0;
      heads.forEach(function (h, i) {
        if (h && h.getBoundingClientRect().top < 140) at = i;
      });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) at = heads.length - 1;
      tocLinks.forEach(function (a, i) {
        a.classList.toggle("is-active", i === at);
      });
    };
    window.addEventListener(
      "scroll",
      function () {
        if (!waiting) {
          waiting = true;
          requestAnimationFrame(markSection);
        }
      },
      { passive: true }
    );
    markSection();
  }

  // ── The recorded terminal ────────────────────────────────────────────────
  //
  // The markup already contains the whole transcript in a `<pre>`. This turns
  // it into a replay; if anything at all goes wrong, the `<pre>` is what the
  // reader keeps, so it is hidden only once the recording has parsed.
  //
  // Every node is built with createElement + textContent. The transcript is
  // real CLI output and contains `<`, `&` and box-drawing characters, so
  // innerHTML is not an option here.

  $$(".term[data-term-src]").forEach(function (fig) {
    var src = fig.getAttribute("data-term-src");
    if (!src || !window.fetch) return;
    fetch(src)
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      })
      .then(function (rec) {
        if (!rec || rec.schemaVersion !== 1 || !rec.steps || !rec.steps.length) {
          throw new Error("not a recording this player knows");
        }
        startTerm(fig, rec);
      })
      .catch(function () {
        // A blocked fetch, a file:// origin, a schema from the future.
        fig.classList.add("term--static");
      });
  });

  // ── Recording tabs ────────────────────────────────────────────────────────
  //
  // A hidden panel never intersects, so its recording does not start until the
  // reader opens it: the player waits for that on its own.
  document.querySelectorAll("[data-demo]").forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    function select(i, focus) {
      tabs.forEach(function (tab, n) {
        var on = n === i;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(tab.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
        if (on && focus) tab.focus();
      });
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        select(i);
      });
      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          select((i + 1) % tabs.length, true);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          select((i - 1 + tabs.length) % tabs.length, true);
        }
      });
    });
    select(0);
  });

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function startTerm(fig, rec) {
    var screen = $(".term__screen", fig);
    var caption = $(".term__caption", fig);
    var toggle = $(".term__btn--toggle", fig);
    var skip = $(".term__btn--skip", fig);
    var replay = $(".term__btn--replay", fig);
    var speedBtn = $(".term__btn--speed", fig);
    var progress = $(".term__progress", fig);
    if (!screen) return;
    // Playback speed changes the pacing the recording carries, never the
    // recording: 2× halves both numbers, and nothing is skipped.
    var speed = 1;

    function setProgress(done) {
      if (progress) progress.style.setProperty("--p", (done / rec.steps.length) * 100 + "%");
    }

    var timers = [];
    var frame = null;
    var index = 0;
    var userPaused = false;
    var hoverPaused = false;
    var resume = null;

    function clearPending() {
      timers.forEach(clearTimeout);
      timers = [];
      if (frame) cancelAnimationFrame(frame);
      frame = null;
    }

    function later(fn, ms) {
      timers.push(setTimeout(fn, ms));
    }

    function paused() {
      return userPaused || hoverPaused || document.visibilityState === "hidden";
    }

    function lineNode(line) {
      var el = document.createElement("div");
      el.className = "term__line term__line--" + (line.c || "out");
      el.textContent = line.t;
      return el;
    }

    function stepNode(step) {
      var root = document.createElement("div");
      root.className = "term__step";

      var head = document.createElement("div");
      var prompt = document.createElement("span");
      prompt.className = "term__prompt";
      prompt.textContent = step.cwd + " $ ";
      var cmd = document.createElement("span");
      cmd.className = "term__cmd";
      head.appendChild(prompt);
      head.appendChild(cmd);
      root.appendChild(head);

      var out = document.createElement("div");
      out.className = "term__out";
      root.appendChild(out);

      return { root: root, cmd: cmd, out: out, head: head };
    }

    function emitOutput(step, nodes) {
      step.lines.forEach(function (line) {
        nodes.out.appendChild(lineNode(line));
      });
      if (step.truncated) {
        var more = document.createElement("div");
        more.className = "term__line term__more";
        more.textContent = "… " + step.omitted + " more lines";
        nodes.out.appendChild(more);
      }
      if (step.exit !== 0) {
        var exit = document.createElement("div");
        exit.className = "term__exit term__exit--fail";
        exit.textContent = "exit " + step.exit;
        nodes.out.appendChild(exit);
      }
      screen.scrollTop = screen.scrollHeight;
    }

    // Characters are computed from elapsed time rather than one per frame, so a
    // backgrounded tab catches up on return instead of queueing thousands of
    // timers.
    function typeCommand(nodes, text, msPerChar, whenDone) {
      var caret = document.createElement("span");
      caret.className = "term__caret";
      nodes.head.appendChild(caret);
      var started = null;

      function tick(now) {
        if (paused()) {
          resume = function () {
            started = null;
            frame = requestAnimationFrame(tick);
          };
          frame = null;
          return;
        }
        if (started === null) started = now - nodes.cmd.textContent.length * msPerChar;
        var shown = Math.min(text.length, Math.floor((now - started) / msPerChar));
        nodes.cmd.textContent = text.slice(0, shown);
        screen.scrollTop = screen.scrollHeight;
        if (shown >= text.length) {
          if (caret.parentNode) caret.parentNode.removeChild(caret);
          whenDone();
          return;
        }
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    function setCaption(step) {
      if (caption) caption.textContent = step.caption || "";
    }

    function finish() {
      setProgress(rec.steps.length);
      if (speedBtn) speedBtn.hidden = true;
      fig.classList.remove("term--playing");
      fig.classList.add("term--done");
      if (toggle) toggle.hidden = true;
      if (skip) skip.hidden = true;
      if (replay) replay.hidden = false;
    }

    function play() {
      if (index >= rec.steps.length) {
        finish();
        return;
      }
      var step = rec.steps[index];
      index += 1;
      setProgress(index - 1);
      setCaption(step);
      var nodes = stepNode(step);
      screen.appendChild(nodes.root);
      screen.scrollTop = screen.scrollHeight;

      typeCommand(nodes, step.command, (step.typeMs || 26) / speed, function () {
        emitOutput(step, nodes);
        setProgress(index);
        later(
          function () {
            if (paused()) {
              resume = play;
              return;
            }
            play();
          },
          (step.holdMs || 1200) / speed
        );
      });
    }

    function renderAll() {
      clearPending();
      screen.textContent = "";
      rec.steps.forEach(function (step) {
        var nodes = stepNode(step);
        nodes.cmd.textContent = step.command;
        screen.appendChild(nodes.root);
        emitOutput(step, nodes);
      });
      setCaption(rec.steps[rec.steps.length - 1]);
      screen.scrollTop = 0;
      finish();
    }

    // The transcript stays in the accessibility tree; it stops taking space.
    fig.classList.add("term--playing");

    if (reducedMotion()) {
      // No controls offered: a reader who asked for less motion is not looking
      // for a button that starts some.
      renderAll();
      if (replay) replay.hidden = true;
      return;
    }

    if (speedBtn) {
      speedBtn.hidden = false;
      speedBtn.addEventListener("click", function () {
        speed = speed === 1 ? 2 : 1;
        speedBtn.textContent = speed + "×";
      });
    }
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener("click", function () {
        userPaused = !userPaused;
        toggle.textContent = userPaused ? "Resume" : "Pause";
        if (!paused() && resume) {
          var next = resume;
          resume = null;
          next();
        }
      });
    }
    if (skip) {
      skip.hidden = false;
      skip.addEventListener("click", renderAll);
    }
    if (replay) {
      replay.addEventListener("click", function () {
        clearPending();
        screen.textContent = "";
        index = 0;
        userPaused = false;
        resume = null;
        fig.classList.remove("term--done");
        fig.classList.add("term--playing");
        if (toggle) {
          toggle.hidden = false;
          toggle.textContent = "Pause";
        }
        if (skip) skip.hidden = false;
        if (speedBtn) speedBtn.hidden = false;
        replay.hidden = true;
        play();
      });
    }

    fig.addEventListener("mouseenter", function () {
      hoverPaused = true;
    });
    fig.addEventListener("mouseleave", function () {
      hoverPaused = false;
      if (!paused() && resume) {
        var next = resume;
        resume = null;
        next();
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (!paused() && resume) {
        var next = resume;
        resume = null;
        next();
      }
    });

    // Nothing moves until the section is on screen, and it never loops.
    if (!window.IntersectionObserver) {
      play();
      return;
    }
    var started = false;
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!started && entry.isIntersecting) {
            started = true;
            io.disconnect();
            play();
          }
        });
      },
      { threshold: 0.4 }
    );
    io.observe(fig);
  }
})();

// The version picker is a <details>, so it opens without this; a click outside
// it or Escape closes it (REQ-400).
(function () {
  var picker = document.querySelector("details.top__version");
  if (!picker) return;
  document.addEventListener("click", function (e) {
    if (picker.open && !picker.contains(e.target)) picker.open = false;
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && picker.open) {
      picker.open = false;
      picker.querySelector("summary").focus();
    }
  });
})();
