/*
 * The landing page's behaviour, the same for every language.
 *
 * Everything here is an enhancement: with this file blocked, every section,
 * every tab's panel and the final state of every figure are on the page. The
 * few words the figures write on their own come from `#home-text`, in the page.
 */
"use strict";
const TEXT = JSON.parse(document.getElementById("home-text").textContent);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// What a tab keeps closed is only closed once this script can open it.
document.querySelectorAll("[data-later]").forEach((e) => {
  e.hidden = true;
  e.removeAttribute("data-later");
});
// Tabs: a click or the arrow keys choose one, and only that one takes Tab.
const tabs = (T, onPick) => {
  const pick = (i, focus) => {
    T.forEach((b, k) => {
      b.setAttribute("aria-selected", k === i);
      b.tabIndex = k === i ? 0 : -1;
      document.getElementById(b.getAttribute("aria-controls")).hidden = k !== i;
    });
    if (focus) T[i].focus();
    if (onPick) onPick(i, document.getElementById(T[i].getAttribute("aria-controls")));
  };
  T.forEach((b, i) => {
    b.addEventListener("click", () => pick(i));
    b.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) {
        e.preventDefault();
        pick((i + d + T.length) % T.length, true);
      }
    });
  });
  return pick;
};
// A ship flies to its place, and the gate answers.
const fly = (sh, p, g, s) => {
  if (calm) {
    sh.style.setProperty("--p", p);
    if (g) g.dataset.s = s;
    return;
  }
  sh.getBoundingClientRect();
  sh.classList.add("go");
  sh.style.setProperty("--p", p);
  clearTimeout(sh._t);
  sh._t = setTimeout(() => sh.classList.remove("go"), 1050);
  if (g) setTimeout(() => (g.dataset.s = s), 620);
};
// What it catches: choosing a case sends its ship again.
tabs([...document.querySelectorAll(".pr__l button")], (i, p) => {
  if (calm) return;
  const sh = p.querySelector(".sh"),
    g = p.querySelector(".gt");
  sh.style.setProperty("--p", -0.16);
  g.dataset.s = "";
  fly(sh, sh.dataset.p, g, sh.dataset.s);
});
// A requirement, start to finish: played once, and it stays on the delivery.
(() => {
  const V = document.querySelector(".flow__v"),
    G = [...V.querySelectorAll(".gt")],
    sh = V.querySelector(".sh"),
    T = [...document.querySelectorAll(".flow__s button")];
  let seen = -1,
    auto;
  const move = (i) => {
    const back = i < seen;
    seen = i;
    sh.classList.toggle("bk", back);
    G.forEach((g, n) => {
      const s = n > i ? "" : n === 2 ? "no" : n === i ? "go" : "ok";
      if (n === i && !back && !calm) {
        g.dataset.s = "";
        setTimeout(() => {
          if (seen === i) g.dataset.s = s;
        }, 560);
      } else g.dataset.s = s;
    });
    fly(sh, 0.1 + i * 0.2);
  };
  const pick = tabs(T, move);
  for (const e of ["pointerdown", "keydown"])
    V.parentNode.addEventListener(e, () => clearInterval(auto));
  if (calm) return pick(4);
  let i = 0;
  pick(0);
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      auto = setInterval(() => {
        pick(++i);
        if (i === 4) clearInterval(auto);
      }, 3200);
    },
    { threshold: 0.4 }
  ).observe(V.parentNode);
})();

// The station: a hexagon with three gates on its dock. WebGL2, no library.
(() => {
  const c = document.getElementById("c"),
    still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    gl = c.getContext("webgl2", {
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) {
    c.hidden = true;
    return;
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
    len = (a) => Math.hypot(a[0], a[1], a[2]),
    norm = (a) => mul(a, 1 / (len(a) || 1)),
    lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x)),
    mean = (ps) => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);
  let seed = 77;
  const R = (a = 1, b) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const r = seed / 4294967296;
      return b === undefined ? r * a : a + r * (b - a);
    },
    pick = (a) => a[Math.floor(R(a.length))];
  // Materials: 0 hull, 1 hull with windows, 2 lit wall, 3 lamp, 4-6 the light of each gate, 7 engine, 8 glass, 9 machinery, 10 warning stripes, 11 paint, 12-16 lettering, 17 hangar floor, 18 warm light.
  const STR = 16;
  let buf = [];
  const vert = (p, n, t, u, m, q, w, h) =>
    buf.push(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1], m, q[0], q[1], w, h, t[0], t[1], t[2]);
  const QU = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  function poly(ps, m, from) {
    let n = norm(cross(sub(ps[1], ps[0]), sub(ps[ps.length - 1], ps[0])));
    if (from && dot(n, sub(mean(ps), from)) < 0) n = mul(n, -1);
    const t = norm(sub(ps[1], ps[0])),
      b = cross(n, t),
      k = ps.length === 4,
      w = k ? (len(sub(ps[1], ps[0])) + len(sub(ps[2], ps[3]))) / 2 : 99,
      h = k ? (len(sub(ps[3], ps[0])) + len(sub(ps[2], ps[1]))) / 2 : 99;
    for (let i = 1; i < ps.length - 1; i++)
      for (const j of [0, i, i + 1]) {
        const p = ps[j];
        vert(p, n, t, [dot(p, t), dot(p, b)], m, k ? QU[j] : [0.5, 0.5], w, h);
      }
  }
  function solid(a, b, m, mt = m) {
    const mid = mean([...a, ...b]);
    poly(a, mt, mid);
    poly(b, mt, mid);
    a.forEach((p, i) => {
      const j = (i + 1) % a.length;
      poly([p, a[j], b[j], b[i]], m, mid);
    });
  }
  const box = (o, x, y, z, m = 0, mt = m) => {
    const f = (s) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, k]) => add(add(add(o, mul(x, i)), mul(z, k)), mul(y, s)));
    solid(f(-1), f(1), m, mt);
  };
  // Surfaces of revolution with smooth normals: tubes, domes, dishes and nozzles.
  function lathe(o, ax, prof, seg, m) {
    ax = norm(ax);
    const x = norm(Math.abs(ax[1]) > 0.9 ? cross(ax, [1, 0, 0]) : cross(ax, [0, 1, 0])),
      y = cross(ax, x),
      at = (i, k) => {
        const a = (k / seg) * Math.PI * 2,
          d = add(mul(x, Math.cos(a)), mul(y, Math.sin(a)));
        return [add(add(o, mul(d, prof[i][0])), mul(ax, prof[i][1])), d];
      };
    for (let i = 0; i < prof.length - 1; i++) {
      const dr = prof[i + 1][0] - prof[i][0],
        dz = prof[i + 1][1] - prof[i][1],
        l = Math.hypot(dr, dz) || 1,
        mm = prof[i][2] ?? m;
      for (let k = 0; k < seg; k++) {
        const A = at(i, k),
          B = at(i, k + 1),
          C = at(i + 1, k + 1),
          E = at(i + 1, k),
          N = (d) => add(mul(d, dz / l), mul(ax, -dr / l)),
          r = Math.max(prof[i][0], prof[i + 1][0]),
          per = r * 6.28;
        for (const [P, ku, v] of [
          [A, k, 0],
          [B, k + 1, 0],
          [C, k + 1, l],
          [A, k, 0],
          [C, k + 1, l],
          [E, k, l],
        ])
          vert(P[0], N(P[1]), ax, [(ku / seg) * per, v + prof[i][1]], mm, [0.5, 0.5], 99, 99);
      }
    }
  }
  const tube = (a, b, r, m = 0, seg = 8) => {
    const d = sub(b, a),
      l = len(d);
    lathe(
      a,
      d,
      [
        [0, 0],
        [r, 0],
        [r, l],
        [0, l],
      ],
      seg,
      m
    );
  };
  const dome = (o, ax, r, m = 0, seg = 18) =>
    lathe(
      o,
      ax,
      [
        [r * 1.16, 0],
        [r * 1.16, r * 0.16],
        [r, r * 0.16],
        [r * 0.95, r * 0.44],
        [r * 0.8, r * 0.7],
        [r * 0.55, r * 0.92],
        [r * 0.25, r * 1.04],
        [0, r * 1.07],
      ],
      seg,
      m
    );
  function dish(o, up, dir, r) {
    tube(o, add(o, mul(up, r * 0.8)), r * 0.07, 9);
    const h = add(o, mul(up, r * 0.8));
    dir = norm(dir);
    const P = [
      [0.05, 0],
      [0.5, 0.05],
      [0.8, 0.16],
      [1, 0.3],
    ].map(([a, b]) => [a * r, b * r]);
    lathe(h, dir, P, 20, 0);
    lathe(add(h, mul(dir, 0.012)), dir, [...P].reverse(), 20, 0);
    tube(h, add(h, mul(dir, r * 0.62)), r * 0.03, 9);
    box(add(h, mul(dir, r * 0.64)), [r * 0.07, 0, 0], [0, r * 0.07, 0], [0, 0, r * 0.07], 9);
  }
  function quadDecal(o, x, y, m) {
    const n = norm(cross(x, y)),
      e = mul(n, 0.007);
    poly(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => add(add(add(o, e), mul(x, a)), mul(y, b))),
      m
    );
  }
  // The dock's axes: out of the station towards the viewer, to the left.
  const D = norm([-0.8, 0, 0.6]),
    UP = [0, 1, 0],
    SIDE = norm(cross(UP, D)),
    PH = Math.atan2(D[2], D[0]),
    X = (s, y, z) => add(add(mul(SIDE, s), mul(UP, y)), mul(D, z));
  const hex = (r, y) =>
    [...Array(6)].map((_, k) => {
      const a = PH + Math.PI / 6 + (k * Math.PI) / 3;
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    });
  const tier = (y0, r0, y1, r1, m, mt) => solid(hex(r0, y0), hex(r1, y1), m, mt);
  // A sloped face of the hull: point, normal and tangents.
  function side(y0, r0, y1, r1, k) {
    const A = hex(r0, y0),
      B = hex(r1, y1),
      j = (k + 1) % 6;
    let n = norm(cross(sub(A[j], A[k]), sub(B[k], A[k])));
    if (dot(n, A[k]) < 0) n = mul(n, -1);
    const s = norm(sub(A[j], A[k]));
    return { q: (u, v) => lerp(lerp(A[k], A[j], u), lerp(B[k], B[j], u), v), n, s, z: cross(n, s) };
  }
  const thick = (e, n, t, m = 0) =>
    solid(
      e,
      e.map((p) => add(p, mul(n, t))),
      m
    );
  function plates(y0, r0, y1, r1, nu, nv, skip, fine = 1) {
    for (let k = 0; k < 6; k++) {
      const { q, n, s, z } = side(y0, r0, y1, r1, k);
      for (let v = 0; v < nv; v++) {
        let u = 0;
        while (u < nu) {
          const w = Math.min(nu - u, 1 + Math.floor(R(3))),
            g = 0.006,
            h = 0.03;
          if (R() > skip) {
            const t = R(0.03, 0.15),
              u0 = u / nu + g / 2,
              u1 = (u + w) / nu - g / 2,
              v0 = v / nv + h / 2,
              v1 = (v + 1) / nv - h / 2,
              e = [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)],
              kind = R();
            thick(e, n, t, kind < 0.05 ? 11 : 0);
            const top = (a, b) => add(q(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b), mul(n, t));
            if (fine && kind > 0.55) {
              const a0 = R(0.08, 0.3),
                a1 = R(0.55, 0.92),
                b0 = R(0.12, 0.3),
                b1 = R(0.6, 0.88);
              thick([top(a0, b0), top(a1, b0), top(a1, b1), top(a0, b1)], n, R(0.015, 0.05));
            }
            if (fine && kind > 0.25 && kind < 0.5)
              for (let i = 0, c0 = 2 + Math.floor(R(5)); i < c0; i++)
                box(
                  top(R(0.1, 0.9), R(0.15, 0.85)),
                  mul(s, R(0.03, 0.16)),
                  mul(n, R(0.03, 0.1)),
                  mul(z, R(0.03, 0.12)),
                  R() < 0.3 ? 9 : 0
                );
            if (fine && kind > 0.9) {
              const b = R(0.3, 0.7);
              tube(add(top(0.08, b), mul(n, 0.03)), add(top(0.92, b), mul(n, 0.03)), 0.022, 9, 6);
            }
            if (kind > 0.5 && kind < 0.53)
              box(top(0.5, 0.5), mul(s, 0.03), mul(n, 0.02), mul(z, 0.03), 18);
          } else if (fine)
            for (let i = 0; i < w * 4; i++) {
              const p = q((u + R(0.1, 0.9) * w) / nu, (v + R(0.15, 0.85)) / nv);
              box(
                add(p, mul(n, 0.02)),
                mul(s, R(0.03, 0.13)),
                mul(n, R(0.02, 0.06)),
                mul(z, R(0.02, 0.09)),
                9
              );
            }
          u += w;
        }
      }
    }
  }
  const inHex = (x, z, r) => {
    for (let k = 0; k < 6; k++) {
      const a = PH + (k * Math.PI) / 3;
      if (x * Math.cos(a) + z * Math.sin(a) > r * 0.866) return false;
    }
    return true;
  };
  function city(y, r0, r1, n, hmin, hmax) {
    let i = 0;
    while (i < n) {
      const x = R(-r1, r1),
        z = R(-r1, r1);
      if (!inHex(x, z, r1) || inHex(x, z, r0)) continue;
      i++;
      const h = R(hmin, hmax) * (R() < 0.12 ? 2 : 1),
        a = PH + (Math.floor(R(3)) * Math.PI) / 3,
        s = [Math.cos(a), 0, Math.sin(a)],
        t = cross(s, UP),
        w = R(0.08, 0.36),
        d = R(0.08, 0.3);
      box([x, y + h / 2, z], mul(s, w), [0, h / 2, 0], mul(t, d), 1, 0);
      if (R() < 0.5) box([x, y + h + 0.03, z], mul(s, w * 0.6), [0, 0.03, 0], mul(t, d * 0.6), 9);
      if (R() < 0.12) tube([x, y + h, z], [x, y + h + R(0.15, 0.5), z], 0.012, 9, 5);
    }
  }
  // Hull
  tier(-3.1, 5.6, -0.62, 10, 0);
  plates(-3.1, 5.6, -0.62, 10, 18, 6, 0.1);
  tier(0.62, 10, 2.5, 7.1, 0);
  plates(0.62, 10, 2.5, 7.1, 18, 5, 0.1);
  tier(-0.66, 10.12, -0.42, 10.12, 0);
  tier(0.42, 10.12, 0.66, 10.12, 0);
  tier(2.5, 6.5, 3.1, 6.4, 1, 0);
  tier(3.05, 6.62, 3.13, 6.62, 0);
  tier(3.1, 6.6, 4.2, 4.3, 0);
  plates(3.1, 6.6, 4.2, 4.3, 12, 3, 0.12);
  tier(4.2, 3.3, 4.9, 3.2, 1, 0);
  tier(4.86, 3.36, 4.94, 3.36, 0);
  tier(4.9, 2.5, 5.7, 2.3, 1, 0);
  tier(5.66, 2.42, 5.74, 2.42, 0);
  tier(5.7, 1.15, 8.3, 0.85, 1, 0);
  for (const y of [6.3, 6.95, 7.6])
    tier(y, 1.2 - (y - 5.7) * 0.11, y + 0.09, 1.2 - (y - 5.7) * 0.11, 0);
  for (let k = 0; k < 6; k++) {
    const a = hex(1.02, 0)[k];
    tube([a[0] * 1.12, 5.7, a[2] * 1.12], [a[0] * 0.9, 8.3, a[2] * 0.9], 0.06, 9);
  }
  tier(8.2, 1.2, 8.42, 2.0, 0);
  tier(8.42, 2.0, 8.72, 2.12, 1, 0);
  tier(8.72, 2.2, 8.8, 2.2, 0);
  tier(8.8, 2.1, 9.06, 1.45, 0);
  plates(8.8, 2.1, 9.06, 1.45, 4, 1, 0.2, 0);
  dome([0, 9.06, 0], UP, 0.55);
  tier(-4.3, 3.3, -3.1, 4.6, 1, 0);
  tier(-3.2, 4.75, -3.08, 5.3, 0);
  tier(-5.6, 1.5, -4.3, 2.7, 0);
  plates(-5.6, 1.5, -4.3, 2.7, 6, 3, 0.15);
  lathe(
    [0, -5.55, 0],
    [0, -1, 0],
    [
      [1.45, 0],
      [1.3, 0.25],
      [0.9, 0.32, 18],
      [0.9, 0.42],
      [0.7, 0.7],
      [0.35, 0.9],
      [0.28, 2.2],
      [0.05, 3.2],
      [0, 3.3],
    ],
    24,
    0
  );
  for (let k = 0; k < 6; k++) {
    for (const [y0, r0, y1, r1] of [
      [0.62, 10.02, 2.5, 7.12],
      [-0.62, 10.02, -3.1, 5.62],
      [3.1, 6.62, 4.2, 4.32],
    ]) {
      const a = hex(r0, y0)[k],
        b = hex(r1, y1)[k],
        o = norm([a[0], 0, a[2]]);
      const t = cross(o, UP),
        f = (p) => [
          add(p, mul(t, -0.11)),
          add(p, mul(t, 0.11)),
          add(add(p, mul(t, 0.08)), mul(o, 0.12)),
          add(add(p, mul(t, -0.08)), mul(o, 0.12)),
        ];
      solid(f(a), f(b), 0);
      for (let i = 1; i < 6; i++)
        box(
          add(lerp(a, b, i / 6), mul(o, 0.1)),
          mul(t, 0.14),
          mul(norm(sub(b, a)), 0.05),
          mul(o, 0.05),
          9
        );
    }
    const U = side(0.62, 10, 2.5, 7.1, k);
    for (const [u, v] of [
      [0.2, 0.55],
      [0.8, 0.55],
    ])
      dome(add(U.q(u, v), mul(U.n, 0.1)), U.n, 0.3);
    dish(add(U.q(0.5, 0.8), mul(U.n, 0.1)), UP, add(U.n, [0.2, 0.5, 0.3]), 0.42);
    const L = side(-0.62, 10, -3.1, 5.6, k);
    for (const u of [0.25, 0.5, 0.75]) {
      const p = L.q(u, 0.5);
      lathe(
        p,
        L.n,
        [
          [0.34, 0],
          [0.34, 0.2],
          [0.26, 0.26],
          [0.22, 0.26],
          [0.2, 0.12, 18],
          [0, 0.12],
        ],
        20,
        0
      );
    }
    const Q = side(3.1, 6.6, 4.2, 4.3, k);
    dome(add(Q.q(0.5, 0.5), mul(Q.n, 0.08)), Q.n, 0.26);
  }
  city(2.5, 6.7, 7, 110, 0.08, 0.3);
  city(4.2, 3.45, 4.25, 120, 0.1, 0.5);
  city(4.9, 2.55, 3.1, 80, 0.1, 0.5);
  city(5.7, 1.25, 2.25, 60, 0.1, 0.6);
  for (const [x, z, h] of [
    [0.75, 0.5, 3.1],
    [-0.8, 0.5, 2.1],
    [0.6, -0.8, 2.6],
    [-0.7, -0.6, 1.4],
  ]) {
    tube([x, 8.9, z], [x, 9 + h * 0.6, z], 0.045, 0);
    tube([x, 9 + h * 0.6, z], [x, 9 + h, z], 0.018, 0, 6);
    for (let i = 1; i < 4; i++)
      box([x, 9 + h * 0.18 * i, z], [0.12, 0, 0], [0, 0.012, 0], [0, 0, 0.012], 9);
  }
  dish([-1.2, 9, 0.1], UP, [-0.4, 0.5, 0.8], 0.42);
  // The equator's trench, open on the hangar's face
  for (let k = 0; k < 6; k++) {
    const A = hex(9.25, 0),
      a = A[k],
      b = A[(k + 1) % 6],
      s = norm(sub(b, a)),
      n = norm(add(a, b)),
      front = dot(n, D) > 0.9;
    const wall = (u0, u1) =>
      poly(
        [lerp(a, b, u0), lerp(a, b, u1)].flatMap((p, i) =>
          i
            ? [add(p, [0, -0.7, 0]), add(p, [0, 0.7, 0])]
            : [add(p, [0, 0.7, 0]), add(p, [0, -0.7, 0])]
        ),
        1,
        [0, 0, 0]
      );
    if (front) {
      wall(0, 0.25);
      wall(0.75, 1);
    } else wall(0, 1);
    const skip = (u) => front && Math.abs(u - 0.5) < 0.34;
    for (let i = 0; i < 150; i++) {
      const u = R(0.02, 0.98);
      if (skip(u)) continue;
      const t = R(0.06, 0.4),
        o = lerp(a, b, u);
      box(
        add(add(o, [0, R(-0.34, 0.34), 0]), mul(n, t / 2)),
        mul(s, R(0.04, 0.36)),
        [0, R(0.03, 0.13), 0],
        mul(n, t / 2),
        pick([0, 0, 1, 9])
      );
    }
    for (let u = 0.03; u < 1; u += 0.047)
      if (!skip(u))
        box(add(lerp(a, b, u), mul(n, 0.32)), mul(s, 0.035), [0, 0.46, 0], mul(n, 0.05), 0);
    for (const y of [-0.3, 0.02, 0.31])
      for (const [u0, u1] of front
        ? [
            [0.01, 0.15],
            [0.85, 0.99],
          ]
        : [[0.01, 0.99]])
        tube(
          add(add(lerp(a, b, u0), mul(n, 0.42)), [0, y, 0]),
          add(add(lerp(a, b, u1), mul(n, 0.42)), [0, y, 0]),
          0.035,
          9,
          7
        );
    for (let u = 0.06; u < 1; u += 0.11)
      if (!skip(u))
        box(
          add(add(lerp(a, b, u), mul(n, 0.62)), [0, 0.46, 0]),
          mul(s, 0.05),
          [0, 0.02, 0],
          mul(n, 0.03),
          18
        );
  }
  // Rings along the dock
  function ring(out, inn, z0, z1, m, mi) {
    const a = (z) => out.map((p) => X(p[0], p[1], z)),
      b = (z) => inn.map((p) => X(p[0], p[1], z)),
      O0 = a(z0),
      O1 = a(z1),
      I0 = b(z0),
      I1 = b(z1);
    out.forEach((_, i) => {
      const j = (i + 1) % out.length,
        mid = mean([O0[i], O0[j], I1[i], I1[j]]);
      poly([O0[i], O0[j], O1[j], O1[i]], m, mid);
      poly([I0[i], I0[j], I1[j], I1[i]], mi, mid);
      poly([O1[i], O1[j], I1[j], I1[i]], m, mid);
      poly([O0[i], O0[j], I0[j], I0[i]], m, mid);
    });
  }
  const port = (w, h, k) => [
    [-w, -h + k],
    [-w + k, -h],
    [w - k, -h],
    [w, -h + k],
    [w, h - k],
    [w - k, h],
    [-w + k, h],
    [-w, h - k],
  ];
  // Hangar: mouth, deep room, lights and parked ships
  ring(port(3.1, 1.75, 0.7), port(2.35, 1.12, 0.45), 8, 10.7, 0, 2);
  ring(port(3.3, 1.95, 0.8), port(3, 1.65, 0.7), 9.7, 10.05, 0, 0);
  ring(port(3.3, 1.95, 0.8), port(3, 1.65, 0.7), 8.9, 9.25, 0, 0);
  ring(port(2.5, 1.24, 0.5), port(2.34, 1.11, 0.45), 10.68, 10.8, 10, 10);
  {
    const W = 2.3,
      H = 0.6,
      Z = 3.2,
      q = (a, m) =>
        poly(
          a.map((p) => X(...p)),
          m,
          X(0, 0, 6)
        );
    const flip = (a, m) => {
      const i = buf.length;
      poly(
        a.map((p) => X(...p)),
        m,
        X(0, 0, 6)
      );
      for (let j = i; j < buf.length; j += STR) for (const o of [3, 4, 5]) buf[j + o] *= -1;
    };
    flip(
      [
        [-W, -H, Z],
        [W, -H, Z],
        [W, -H, 8.1],
        [-W, -H, 8.1],
      ],
      17
    );
    flip(
      [
        [-W, H, Z],
        [W, H, Z],
        [W, H, 8.1],
        [-W, H, 8.1],
      ],
      0
    );
    flip(
      [
        [-W, -H, Z],
        [-W, -H, 8.1],
        [-W, H, 8.1],
        [-W, H, Z],
      ],
      2
    );
    flip(
      [
        [W, -H, Z],
        [W, -H, 8.1],
        [W, H, 8.1],
        [W, H, Z],
      ],
      2
    );
    flip(
      [
        [-W, -H, Z],
        [W, -H, Z],
        [W, H, Z],
        [-W, H, Z],
      ],
      0
    );
    const ps = (a) =>
      poly(
        a.map((p) => X(...p)),
        1
      );
    for (const s of [-1, 1]) {
      const a = [
        [-2.4, s * 0.6, 8.1],
        [2.4, s * 0.6, 8.1],
        [2.4, s * 1.2, 8.1],
        [-2.4, s * 1.2, 8.1],
      ];
      poly(
        (s > 0 ? a : a.reverse()).map((p) => X(...p)),
        1
      );
    }
    for (let z = 3.7; z < 8; z += 0.62) {
      for (const s of [-1, 1]) {
        box(X(s * 2.26, 0, z), mul(SIDE, 0.05), [0, 0.6, 0], mul(D, 0.05), 0);
        box(X(s * 1.1, 0.585, z), mul(SIDE, 0.5), [0, 0.012, 0], mul(D, 0.05), 3);
      }
      box(X(0, 0.57, z + 0.3), mul(SIDE, 2.3), [0, 0.03, 0], mul(D, 0.04), 9);
    }
    box(X(0, -0.05, 3.25), mul(SIDE, 1), [0, 0.4, 0], mul(D, 0.04), 10);
    box(X(0, -0.05, 3.29), mul(SIDE, 0.92), [0, 0.34, 0], mul(D, 0.03), 9);
    for (let i = 0; i < 22; i++)
      box(
        X(pick([-1, 1]) * R(1.2, 2.15), -0.6 + 0.1, R(3.4, 7.6)),
        mul(SIDE, R(0.05, 0.13)),
        [0, R(0.05, 0.13), 0],
        mul(D, R(0.05, 0.14)),
        pick([0, 9, 11])
      );
  }
  for (let i = 0; i < 11; i++) {
    const s = -1.75 + i * 0.35;
    box(X(s, 1.1, 10.4), mul(SIDE, 0.06), [0, 0.015, 0], mul(D, 0.12), 3);
    box(X(s, -1.1, 10.4), mul(SIDE, 0.06), [0, 0.015, 0], mul(D, 0.12), 18);
  }
  for (let i = 0; i < 120; i++) {
    const t = R() < 0.7,
      s = pick([-1, 1]);
    t
      ? box(
          X(R(-2.3, 2.3), s * 1.77, R(8.5, 10.5)),
          mul(SIDE, R(0.04, 0.24)),
          [0, R(0.03, 0.12), 0],
          mul(D, R(0.04, 0.24)),
          pick([0, 0, 9])
        )
      : box(
          X(s * 3.12, R(-0.95, 0.95), R(8.5, 10.5)),
          mul(SIDE, R(0.03, 0.1)),
          [0, R(0.04, 0.2), 0],
          mul(D, R(0.04, 0.24)),
          pick([0, 0, 9])
        );
  }
  quadDecal(X(0, 1.5, 10.7), mul(SIDE, 1.25), [0, 0.155, 0], 16);
  for (const s of [-1, 1]) {
    const p = [
      [s * 2.62, -0.95],
      [s * 2.98, -0.95],
      [s * 2.98, 0.95],
      [s * 2.62, 0.95],
    ];
    thick(
      p.map(([a, b]) => X(a, b, 10.7)),
      D,
      0.05
    );
    for (let i = 0; i < 5; i++)
      box(
        X(s * 2.8, -0.7 + i * 0.35, 10.77),
        mul(SIDE, 0.1),
        [0, 0.07, 0],
        mul(D, 0.02),
        i % 2 ? 9 : 3
      );
  }
  for (let i = 0; i < 6; i++) {
    const a = -2.1 + i * 0.84;
    thick(
      [
        [a + 0.03, -1.68],
        [a + 0.79, -1.68],
        [a + 0.79, -1.33],
        [a + 0.03, -1.33],
      ].map(([x, y]) => X(x, y, 10.7)),
      D,
      0.045,
      i % 2 ? 0 : 11
    );
  }
  // Three gates
  const GATE = [23.4, 18.6, 13.8],
    h2 = (r) =>
      [...Array(6)].map((_, k) => [
        Math.sin((k * Math.PI) / 3) * r,
        Math.cos((k * Math.PI) / 3) * r,
      ]);
  GATE.forEach((z, i) => {
    ring(h2(2.48), h2(2.08), z - 0.4, z + 0.4, 0, 0);
    ring(h2(2.7), h2(2.44), z + 0.27, z + 0.42, 0, 0);
    ring(h2(2.7), h2(2.44), z - 0.42, z - 0.27, 0, 0);
    ring(h2(2.1), h2(2.05), z - 0.045, z + 0.045, 4 + i, 4 + i);
    ring(h2(2.1), h2(2.0), z + 0.2, z + 0.3, 0, 0);
    ring(h2(2.1), h2(2.0), z - 0.3, z - 0.2, 0, 0);
    const P = h2(1);
    for (let e = 0; e < 6; e++) {
      const a = P[e],
        b = P[(e + 1) % 6],
        at = (u, r, d) => X((a[0] + (b[0] - a[0]) * u) * r, (a[1] + (b[1] - a[1]) * u) * r, z + d),
        r = norm(add(mul(SIDE, a[0] + b[0]), mul(UP, a[1] + b[1]))),
        t = cross(r, D);
      for (const s of [-1, 1]) {
        const cut = [0.15, 0.3, 0.5, 0.7, 0.85];
        for (let j = 0; j < 4; j++) {
          const u0 = cut[j] + 0.008,
            u1 = cut[j + 1] - 0.008,
            q = [
              at(u0, 2.13, s * 0.4),
              at(u1, 2.13, s * 0.4),
              at(u1, 2.41, s * 0.4),
              at(u0, 2.41, s * 0.4),
            ],
            m = (e === 2 || e === 3) && (j === 1 || j === 2) ? 10 : R() < 0.12 ? 11 : 0;
          thick(q, mul(D, s), R(0.03, 0.07), m);
          if (m === 0)
            for (let g = 0; g < 3; g++)
              box(
                add(at(R(u0 + 0.03, u1 - 0.03), R(2.18, 2.36), s * 0.45), mul(D, s * 0.02)),
                mul(t, R(0.03, 0.12)),
                mul(r, R(0.02, 0.05)),
                mul(D, 0.03),
                pick([0, 9])
              );
        }
        for (let j = 0; j < 3; j++)
          box(at(0.25 + j * 0.25, 2.57, s * 0.43), mul(t, 0.03), mul(r, 0.03), mul(D, 0.012), 18);
      }
      for (let n = 0; n < 16; n++)
        box(
          at(R(0.14, 0.86), 2.48 + R(0.02, 0.07), R(-0.2, 0.2)),
          mul(t, R(0.03, 0.17)),
          mul(r, R(0.03, 0.1)),
          mul(D, R(0.03, 0.11)),
          pick([9, 9, 0])
        );
      for (const o of [-0.12, 0.02, 0.14]) tube(at(0.12, 2.6, o), at(0.88, 2.6, o), 0.022, 9, 6);
      for (let j = 0; j < 7; j++) {
        const u = 0.17 + j * 0.11;
        box(at(u, 2.03, 0), mul(t, 0.055), mul(r, 0.05), mul(D, 0.13), 9);
        box(at(u, 1.965, 0), mul(t, 0.028), mul(r, 0.018), mul(D, 0.05), 4 + i);
      }
    }
    h2(1).forEach((p, k) => {
      const r = norm(add(mul(SIDE, p[0]), mul(UP, p[1]))),
        t = cross(r, D),
        at = (q, d) => add(X(p[0] * q, p[1] * q, z + d), [0, 0, 0]),
        oct = (w, d) =>
          [
            [-w, -d + 0.12],
            [-w + 0.12, -d],
            [w - 0.12, -d],
            [w, -d + 0.12],
            [w, d - 0.12],
            [w - 0.12, d],
            [-w + 0.12, d],
            [-w, d - 0.12],
          ].map(([a, b]) => add(mul(t, a), mul(D, b)));
      const lv = (q, w, d) => oct(w, d).map((v) => add(v, at(q, 0)));
      solid(lv(2.12, 0.36, 0.5), lv(2.3, 0.44, 0.6), 0);
      solid(lv(2.3, 0.44, 0.6), lv(2.62, 0.44, 0.6), 0);
      solid(lv(2.62, 0.44, 0.6), lv(2.8, 0.26, 0.42), 0);
      solid(lv(2.8, 0.17, 0.26), lv(2.94, 0.14, 0.2), 9);
      for (const s of [-1, 1]) {
        tube(add(at(2.3, s * 0.52), mul(t, 0.36)), add(at(2.2, s * 0.36), mul(t, 1.0)), 0.05, 0);
        tube(add(at(2.3, s * 0.52), mul(t, -0.36)), add(at(2.2, s * 0.36), mul(t, -1.0)), 0.05, 0);
        const f = at(2.46, s * 0.6);
        box(f, mul(t, 0.3), mul(r, 0.1), mul(D, 0.03), 0);
        box(add(f, mul(D, s * 0.03)), mul(t, 0.22), mul(r, 0.022), mul(D, 0.012), 4 + i);
        box(add(at(2.62, s * 0.55), [0, 0, 0]), mul(t, 0.2), mul(r, 0.03), mul(D, 0.06), 9);
      }
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++)
          box(
            add(at(2.36 + j * 0.07, 0), mul(t, s * 0.45)),
            mul(t, 0.02),
            mul(r, 0.02),
            mul(D, 0.4),
            9
          );
    });
    box(X(0, 3.12, z + 0.02), mul(SIDE, 0.3), [0, 0.22, 0], mul(D, 0.16), 0);
    quadDecal(X(0, 3.12, z + 0.18), mul(SIDE, 0.26), [0, 0.19, 0], 13 + i);
    tube(X(0.2, 3.3, z), X(0.2, 4.1, z), 0.022, 0, 6);
    tube(X(-0.18, 3.3, z), X(-0.18, 3.75, z), 0.015, 0, 6);
    dish(X(-0.02, 3.32, z - 0.05), UP, add(D, [0, 0.5, 0]), 0.2);
  });
  // Spine: beams, lattice, pipes and cargo
  for (const s of [-1, 1])
    for (const y of [-2.92, -3.4])
      box(X(s * 0.42, y, 16.6), mul(SIDE, 0.055), [0, 0.055, 0], mul(D, 8.3), 0);
  for (let z = 8.6, i = 0; z < 24.6; z += 0.7, i++) {
    for (const s of [-1, 1]) {
      tube(
        X(s * 0.42, i % 2 ? -2.92 : -3.4, z),
        X(s * 0.42, i % 2 ? -3.4 : -2.92, z + 0.7),
        0.03,
        0,
        6
      );
      box(X(s * 0.42, -3.16, z), mul(SIDE, 0.04), [0, 0.24, 0], mul(D, 0.04), 0);
    }
    box(X(0, -2.92, z), mul(SIDE, 0.42), [0, 0.03, 0], mul(D, 0.04), 0);
    box(X(0, -3.4, z), mul(SIDE, 0.42), [0, 0.03, 0], mul(D, 0.04), 0);
    if (i % 2) box(X(0.48, -2.9, z + 0.3), mul(SIDE, 0.014), [0, 0.025, 0], mul(D, 0.05), 18);
    if (R() < 0.62 && GATE.every((g) => Math.abs(z + 0.35 - g) > 0.8)) {
      const m = pick([0, 11, 9, 1]);
      box(
        X(R(-0.14, 0.14), -2.72, z + 0.35),
        mul(SIDE, R(0.14, 0.24)),
        [0, R(0.1, 0.17), 0],
        mul(D, R(0.2, 0.3)),
        m,
        0
      );
    }
  }
  for (const [s, y, r] of [
    [-0.16, -3.2, 0.07],
    [0.02, -3.22, 0.05],
    [0.16, -3.18, 0.08],
  ])
    tube(X(s, y, 8.3), X(s, y, 24.8), r, 9, 8);
  box(X(0, -2.75, 9), mul(SIDE, 0.65), [0, 0.7, 0], mul(D, 0.9), 1, 0);
  solid(
    [
      [-0.55, -3.5],
      [0.55, -3.5],
      [0.55, -2.8],
      [-0.55, -2.8],
    ].map((p) => X(p[0], p[1], 24.6)),
    [
      [-0.4, -3.35],
      [0.4, -3.35],
      [0.4, -2.95],
      [-0.4, -2.95],
    ].map((p) => X(p[0], p[1], 25.2)),
    0
  );
  for (const s of [-1, 1])
    box(X(s * 0.22, -3.15, 25.21), mul(SIDE, 0.07), [0, 0.04, 0], mul(D, 0.02), 3);
  // Ships: mail, cargo and scout
  const SX = [1, 0, 0],
    SY = [0, 1, 0],
    SZ_ = [0, 0, 1],
    sec = (w, h, z, y = 0, k = 0.35) =>
      port(w, h, Math.min(w, h) * k * 2).map((p) => [p[0], p[1] + y, z]);
  function loft(S, m, cap = m) {
    for (let i = 0; i < S.length - 1; i++) {
      const mid = mean([...S[i], ...S[i + 1]]);
      S[i].forEach((p, k) => {
        const j = (k + 1) % 8;
        poly([p, S[i][j], S[i + 1][j], S[i + 1][k]], m, mid);
      });
    }
    const M = mean(S.flat());
    poly(S[0], cap, M);
    poly(S[S.length - 1], cap, M);
  }
  const engine = (x, y, z, r, l) => {
    lathe(
      [x, y, z],
      [0, 0, 1],
      [
        [0, 0.05, 7],
        [r * 0.7, 0.05, 9],
        [r * 0.78, -0.02, 9],
        [r * 0.94, -0.03],
        [r, 0.06],
        [r, l * 0.35, 9],
        [r * 0.92, l * 0.36, 9],
        [r * 0.92, l * 0.44],
        [r, l * 0.45],
        [r * 0.96, l * 0.85],
        [r * 0.8, l, 9],
        [r * 0.62, l, 9],
        [r * 0.5, l * 0.88, 9],
        [0, l * 0.86],
      ],
      16,
      0
    );
  };
  const wing = (s, a, m = 0) => {
    const [r0, r1, t0, t1, x0, x1, y0, y1, h] = a,
      f = (d, g) => [
        [s * x0, y0 + d * h, r0],
        [s * x0, y0 + d * h, r1],
        [s * x1, y1 + d * h * g, t1],
        [s * x1, y1 + d * h * g, t0],
      ];
    solid(f(-1, 0.4), f(1, 0.4), m);
  };
  const SHIPS = [
    () => {
      loft(
        [
          sec(0.17, 0.11, -1.02),
          sec(0.25, 0.16, -0.85),
          sec(0.28, 0.18, -0.2),
          sec(0.22, 0.14, 0.45, -0.01),
          sec(0.12, 0.075, 1.1, -0.03),
          sec(0.045, 0.03, 1.5, -0.045),
        ],
        0
      );
      tube([0, -0.045, 1.45], [0, -0.045, 1.8], 0.012, 9, 6);
      loft(
        [
          sec(0.1, 0.05, -0.18, 0.17),
          sec(0.13, 0.085, 0.12, 0.155),
          sec(0.1, 0.06, 0.5, 0.115),
          sec(0.05, 0.025, 0.78, 0.07),
        ],
        8
      );
      box([0, 0.2, -0.45], [0.11, 0, 0], [0, 0.045, 0], [0, 0, 0.24]);
      box([0, 0.255, -0.52], [0.05, 0, 0], [0, 0.02, 0], [0, 0, 0.12], 9);
      for (const s of [-1, 1]) {
        wing(s, [-0.75, 0.35, -0.85, -0.35, 0.22, 1.12, -0.03, -0.16, 0.035]);
        wing(s, [0.22, 0.36, -0.42, -0.33, 0.24, 1.12, -0.027, -0.158, 0.04], 11);
        engine(s * 0.36, 0.03, -1.12, 0.14, 1.05);
        box([s * 0.27, 0.03, -0.5], [0.1, 0, 0], [0, 0.05, 0], [0, 0, 0.3]);
        tube([s * 1.14, -0.16, -1.0], [s * 1.14, -0.16, -0.1], 0.04, 0);
        tube([s * 1.14, -0.16, -0.1], [s * 1.14, -0.16, 0.22], 0.012, 9, 6);
        box([s * 1.14, -0.16, -1.02], [0.018, 0, 0], [0, 0.018, 0], [0, 0, 0.02], s > 0 ? 3 : 18);
        solid(
          [
            [s * 0.34, 0.13, -1],
            [s * 0.38, 0.13, -1],
            [s * 0.38, 0.13, -0.5],
            [s * 0.34, 0.13, -0.5],
          ],
          [
            [s * 0.5, 0.46, -1.12],
            [s * 0.52, 0.46, -1.12],
            [s * 0.52, 0.46, -0.86],
            [s * 0.5, 0.46, -0.86],
          ],
          0
        );
        quadDecal([s * 0.68, -0.036, -0.42], [0, 0, -0.13], [0.13, -0.02, 0], 12);
        for (let i = 0; i < 9; i++)
          box(
            [s * R(0.06, 0.2), R(0.13, 0.17), R(-0.85, -0.2)],
            [R(0.01, 0.04), 0, 0],
            [0, R(0.01, 0.03), 0],
            [0, 0, R(0.02, 0.07)],
            9
          );
      }
      return [
        [0.36, 0.03, -1.16],
        [-0.36, 0.03, -1.16],
      ];
    },
    () => {
      loft(
        [
          sec(0.2, 0.17, 0.7, 0.04),
          sec(0.3, 0.24, 0.8, 0.04),
          sec(0.3, 0.24, 1.15, 0.04),
          sec(0.2, 0.14, 1.45, -0.02),
        ],
        0
      );
      loft([sec(0.2, 0.05, 0.98, 0.27), sec(0.22, 0.07, 1.1, 0.2), sec(0.17, 0.05, 1.36, 0.1)], 8);
      box([0, -0.02, -0.2], [0.07, 0, 0], [0, 0.07, 0], [0, 0, 0.95], 9);
      for (let z = -0.86; z < 0.6; z += 0.48)
        for (const s of [-1, 1]) {
          const m = pick([0, 11, 0, 9]);
          box([s * 0.24, 0, z], [0.16, 0, 0], [0, 0.19, 0], [0, 0, 0.21], m);
          for (const y of [-0.12, 0, 0.12])
            box([s * 0.405, y, z], [0.006, 0, 0], [0, 0.02, 0], [0, 0, 0.18], 9);
        }
      for (let z = -1.1; z < 0.75; z += 0.48)
        box([0, 0, z], [0.44, 0, 0], [0, 0.22, 0], [0, 0, 0.022]);
      loft([sec(0.34, 0.26, -1.45), sec(0.42, 0.3, -1.3), sec(0.42, 0.3, -1.12)], 0);
      for (const s of [-1, 1])
        for (const y of [-0.13, 0.13]) engine(s * 0.2, y, -1.62, 0.115, 0.34);
      for (const s of [-1, 1]) {
        tube([s * 0.44, 0.2, -1.1], [s * 0.44, 0.2, 0.7], 0.02, 9, 6);
        wing(s, [-1.4, -1.0, -1.45, -1.2, 0.4, 0.72, 0, 0.1, 0.03]);
        box([s * 0.73, 0.1, -1.32], [0.015, 0, 0], [0, 0.015, 0], [0, 0, 0.03], s > 0 ? 3 : 18);
      }
      dish([0, 0.24, -1.2], SY, [0, 0.6, 0.8], 0.14);
      return [
        [0.2, 0.13, -1.66],
        [-0.2, 0.13, -1.66],
        [0.2, -0.13, -1.66],
        [-0.2, -0.13, -1.66],
      ];
    },
    () => {
      loft(
        [
          sec(0.13, 0.13, -0.9),
          sec(0.18, 0.18, -0.6),
          sec(0.19, 0.17, 0.2),
          sec(0.13, 0.11, 0.85),
          sec(0.04, 0.03, 1.35),
        ],
        0
      );
      loft(
        [sec(0.07, 0.04, 0.02, 0.16), sec(0.1, 0.07, 0.3, 0.14), sec(0.06, 0.035, 0.8, 0.09)],
        8
      );
      const H = (r, z) => h2(r).map((p) => [p[0], p[1], z]);
      for (let k = 0; k < 6; k++) {
        const j = (k + 1) % 6,
          f = (z, r0, r1) => [H(r0, z)[k], H(r0, z)[j], H(r1, z)[j], H(r1, z)[k]];
        solid(f(-0.75, 0.8, 0.7), f(-0.2, 0.78, 0.72), 0);
        solid(f(-0.52, 0.83, 0.8), f(-0.42, 0.83, 0.8), k % 2 ? 11 : 9);
        const a = H(0.16, -0.45)[k],
          b = H(0.74, -0.45)[k];
        tube(a, b, 0.03, 0, 6);
        const e = H(0.77, -0.77)[k];
        box(e, [0.02, 0, 0], [0, 0.02, 0], [0, 0, 0.02], k % 2 ? 18 : 3);
      }
      engine(0, 0, -1.15, 0.17, 0.6);
      for (let i = 0; i < 14; i++) {
        const a = R(6.28);
        box(
          [Math.cos(a) * 0.18, Math.sin(a) * 0.17, R(-0.55, 0.1)],
          [R(0.01, 0.035), 0, 0],
          [0, R(0.01, 0.035), 0],
          [0, 0, R(0.03, 0.09)],
          9
        );
      }
      return [[0, 0, -1.2]];
    },
  ];
  const loaded = SHIPS.map((f) => {
    const keep = buf;
    buf = [];
    const e = f(),
      b = buf;
    buf = keep;
    return { e, b };
  });
  // Two ships parked inside the hangar
  for (const [k, s, z, a] of [
    [0, -1.35, 6.3, 0.5],
    [2, 1.45, 5.6, -0.4],
    [1, -1.3, 4.5, 2.6],
  ]) {
    const f = norm(add(mul(D, Math.cos(a)), mul(SIDE, Math.sin(a)))),
      x = cross(UP, f),
      w = 0.4,
      b = loaded[k].b,
      tr = (i, o, p) => {
        const v = add(add(mul(x, b[i] * w), mul(UP, b[i + 1] * w)), mul(f, b[i + 2] * w));
        return o ? add(v, o) : mul(v, 1 / w);
      },
      o = X(s, -0.45, z);
    for (let i = 0; i < b.length; i += STR) {
      const p = tr(i, o),
        n = tr(i + 3),
        t = tr(i + 13);
      buf.push(
        ...p,
        ...n,
        b[i + 6],
        b[i + 7],
        b[i + 8] === 7 ? 9 : b[i + 8],
        b[i + 9],
        b[i + 10],
        b[i + 11] * w,
        b[i + 12] * w,
        ...t
      );
    }
  }
  const mesh = new Float32Array(buf),
    NB = mesh.length / STR;
  buf = [];
  GATE.forEach((z, i) =>
    poly(
      h2(2).map((p) => X(p[0], p[1], z)),
      4 + i
    )
  );
  const fld = new Float32Array(buf),
    NF = fld.length / STR;

  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, "#version 300 es\nprecision highp float;\n" + s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
    return o;
  };
  const ATT = ["p", "n", "u", "m", "q", "t"];
  const prog = (v, f) => {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, v));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
    ATT.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const U = {},
      k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < k; i++) {
      const n = gl.getActiveUniform(p, i).name;
      U[n.replace("[0]", "")] = gl.getUniformLocation(p, n);
    }
    return { p, U };
  };
  const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
  const VTX = "invariant gl_Position;uniform mat4 V,M;in vec3 p;";
  const main = prog(
    VTX +
      "in vec3 n,t;in vec2 u;in float m;in vec4 q;uniform mat4 L;uniform sampler2D A;uniform int ba;out vec3 P,N,Tg;out vec2 T;out vec4 S,Q;out vec2 O;flat out int K;void main(){vec4 w=M*vec4(p,1.);P=w.xyz;N=mat3(M)*n;Tg=mat3(M)*t;T=u;Q=q;K=int(m+.5);O=vec2(.9,.7);if(ba>0){vec4 a=texelFetch(A,ivec2(gl_VertexID%1024,gl_VertexID/1024),0);O=vec2(a.r/max(a.a,.01),a.g/max(a.b,.01));}S=L*vec4(P+normalize(N)*.05,1.);gl_Position=V*w;}",
    NOISE +
      `in vec3 P,N,Tg;in vec2 T;in vec4 S,Q;in vec2 O;flat in int K;uniform vec3 E,Ld,G[3],C;uniform highp sampler2DShadow Z;uniform sampler2D Tx;out vec4 o;
vec2 pan(vec2 u,float s){float r=floor(u.y/s);vec2 q=vec2(u.x/(s*2.2)+h1(vec2(r,s))*7.,u.y/s),c=floor(q),f=fract(q),w=fwidth(q)*1.1;vec2 e=min(f,1.-f)/max(w,vec2(.010,.022));float d=mix(1.,smoothstep(0.,1.,min(e.x,e.y)),clamp(.5-max(w.x,w.y),0.,.5)*2.);return vec2(h1(c+s),d);}
vec3 env(vec3 r){float d=smoothstep(.12,-.45,r.y);return mix(vec3(.012,.016,.026),vec3(.10,.20,.42),d)+vec3(1.,.93,.84)*pow(max(dot(r,Ld),0.),24.)*1.2+vec3(.05,.07,.11)*smoothstep(-.1,.9,dot(r,Ld));}
void main(){vec3 n=normalize(N),v=normalize(E-P),tg=normalize(Tg),bt=cross(n,tg);float px=length(fwidth(P))*.7;
if(K==3||K==18||(K>=4&&K<=7)){vec3 l=K==3?vec3(.62,.82,1.)*3.2:K==18?vec3(1.,.66,.34)*2.6:K==7?C*7.:G[K-4];o=vec4(l,1.);return;}
float edge=0.;if(px<.05){float b=max(.016,px*1.2);vec2 a=Q.xy*Q.zw,c=(1.-Q.xy)*Q.zw,k0=smoothstep(b,0.,a),k1=smoothstep(b,0.,c);vec2 bd=(k1-k0)*clamp(1.6-px*40.,0.,1.);n=normalize(n+tg*bd.x*.75+bt*bd.y*.75);edge=max(max(k0.x,k0.y),max(k1.x,k1.y))*clamp(1.6-px*40.,0.,1.);}
float k=max(dot(n,Ld),0.),s=0.;vec3 q=S.xyz*.5+.5;for(int i=0;i<4;i++)s+=texture(Z,vec3(q.xy+(vec2(i&1,i>>1)-.5)*.0006,q.z-.0009));s*=.25;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)s=1.;s*=step(0.,dot(normalize(N),Ld)+.02);
vec2 a=pan(T,.62),b=pan(T+3.7,.21),d=pan(T*1.03+1.9,.075);float g1=nz(T*1.7),g2=nz(T*vec2(11.,1.2)),g3=nz(T*26.),gr=g1*.55+g2*.45;
float alb=.215+.14*(a.x-.5)+.10*(b.x-.5)+.06*(d.x-.5),rg=.42+.22*(b.x-.5)+.25*(g1-.5),mt=.45;alb*=mix(.35,1.,a.y)*mix(.62,1.,b.y)*mix(.84,1.,d.y);alb*=.60+.62*gr;if(a.x>.87)alb*=.6;
vec3 base=alb*vec3(.95,.98,1.04);
if(b.x>.94&&a.x<.3)base=mix(base,vec3(.42,.17,.06),.7);
if(K==9){base=vec3(.055,.06,.07)*(.6+.8*b.x)*(.7+.5*g3);rg=.38;mt=.8;}
if(K==11)base=mix(vec3(.50,.17,.045),base,smoothstep(.58,.80,nz(T*7.)*.6+g3*.4))*(.7+.4*gr);
if(K==10){float z=step(.5,fract((T.x+T.y)*3.6));base=mix(vec3(.05),vec3(.62,.36,.05),z);base=mix(base,vec3(.2),smoothstep(.62,.8,nz(T*9.)*.6+g3*.4))*(.65+.5*gr);mt=.1;}
if(K>=12&&K<=16){vec2 t=vec2((float(K-12)+(K==16?Q.x*3.:Q.x))/8.,1.-Q.y);float al=texture(Tx,t).r*(K==12?1.:.55+.45*step(.3,g3*.5+nz(T*13.)*.7));if(K==12){if(al<.4)discard;base=vec3(.70,.24,.07);}else base=mix(vec3(.028,.032,.04)*(.7+.6*g3),vec3(.50,.54,.60),smoothstep(.35,.55,al));mt=0.;rg=.6;}
if(K==8){base=vec3(.012,.018,.028);rg=.06;mt=0.;}
if(K==17){float l=smoothstep(.03,.015,abs(abs(dot(P,vec3(.6,0,.8)))-.55));base=mix(vec3(.10,.11,.13)*(.7+.5*b.x)*b.y,vec3(.8,.42,.08),l);rg=.25;mt=.2;}
float wr=edge*smoothstep(.35,.7,g3*.5+g1*.6);if(K!=8&&K<12)base=mix(base,vec3(.62,.64,.68),wr*.75),rg=mix(rg,.25,wr);
float ao=O.x*O.x*.55+O.x*.45;rg=clamp(rg,.06,.9);vec3 F0=mix(vec3(.04),base,mt),df=base*(1.-mt*.8),hv=normalize(v+Ld);float nv=max(dot(n,v),.02),nh=max(dot(n,hv),0.),a2=rg*rg*rg*rg,dn=nh*nh*(a2-1.)+1.;float ggx=min(a2/(3.14*dn*dn),30.);vec3 F=F0+(1.-F0)*pow(1.-max(dot(hv,v),0.),5.);
vec3 c=(df+F*ggx*.35)*vec3(1.,.94,.86)*k*s*3.5;c+=df*ao*(vec3(.055,.075,.115)*(.6+.4*n.y)+vec3(.05,.07,.10)*max(dot(n,normalize(vec3(.5,.2,.8))),0.));c+=df*vec3(.16,.32,.66)*max(.12-n.y,0.)*O.y*.75;
vec3 Fv=F0+(max(vec3(1.-rg),F0)-F0)*pow(1.-nv,5.);c+=env(reflect(-v,n))*Fv*ao*(1.6-rg);
// The hangar's mouth and each gate light what is near them.
vec3 hl=vec3(${X(0, 0, 9.6).map((v) => v.toFixed(3))})-P;float hd=dot(hl,hl);c+=df*vec3(.5,.72,1.)*max(dot(n,hl)/sqrt(hd),0.)*(1.8/(1.+hd*.8))*ao;
for(int i=0;i<3;i++){vec3 w=vec3(-.8,0,.6)*(23.4-float(i)*4.8)-P;float r=dot(w,w);c+=df*G[i]*(max(dot(n,w)/sqrt(r),0.)*.8+.2)*(.55/(1.+r*.22))*ao;}
if(K==1&&abs(n.y)<.5){vec2 w=T/vec2(.105,.16),i=floor(w),f=fract(w),fw=fwidth(w);float row=h1(vec2(i.y,3.)),on=step(.66,h1(i+9.))*step(.3,h1(floor(w/vec2(7.,1.))+2.))*step(.3,row),sp=smoothstep(.2,.26,f.x)*smoothstep(.8,.74,f.x)*smoothstep(.36,.42,f.y)*smoothstep(.72,.66,f.y);float far=clamp(1.5-max(fw.x,fw.y)*1.3,0.,1.);sp=mix(.16,sp,far);c=mix(c,c*.25,sp*.8);c+=mix(vec3(1.,.70,.40),vec3(.66,.84,1.),step(.78,h1(i+3.)))*on*sp*(1.2+1.6*h1(i+5.));}
if(K==2){float l=smoothstep(.80,.84,fract(T.x*1.15))*smoothstep(1.,.96,fract(T.x*1.15));c=base*vec3(.6,.8,1.)*.55+vec3(.5,.76,1.)*l*2.6;}
if(K==17)c+=base*vec3(.6,.8,1.)*.9;if(dot(P,vec3(-.8,0,.6))<8.05&&abs(P.y)<.66&&dot(P,vec3(-.8,0,.6))>3.&&abs(dot(P,vec3(.6,0,.8)))<2.34&&K!=2)c+=base*vec3(.62,.8,1.)*(.5+.5*max(n.y,0.));
o=vec4(c,1.);}`
  );
  const deep = prog(
    "in vec3 p;uniform mat4 L;void main(){gl_Position=L*vec4(p,1.);}",
    "void main(){}"
  );
  const pre = prog(
    VTX + "void main(){vec4 w=M*vec4(p,1.);gl_Position=V*w;}",
    "out vec4 o;void main(){o=vec4(0.);}"
  );
  const bake = prog(
    "in vec3 p,n;uniform mat4 L;uniform vec3 d;uniform float H;out vec4 S;out float w;void main(){S=L*vec4(p,1.);w=max(dot(n,d),0.);gl_Position=vec4((float(gl_VertexID%1024)+.5)/512.-1.,(float(gl_VertexID/1024)+.5)/H*2.-1.,0.,1.);gl_PointSize=1.;}",
    "in vec4 S;in float w;uniform vec3 d;uniform highp sampler2DShadow Z;out vec4 o;void main(){vec3 q=S.xyz*.5+.5;float s=texture(Z,vec3(q.xy,q.z-.0015)),l=step(d.y,-.15);o=vec4(w*s,w*s*l,w*l,w);}"
  );
  const quad = "in vec3 p;out vec2 x;void main(){x=p.xy*.5+.5;gl_Position=vec4(p.xy,.99999,1.);}";
  const sky = prog(
    quad,
    NOISE +
      `uniform vec2 Q;uniform vec4 B;uniform float t;out vec4 o;
void main(){vec2 x=vec2(gl_FragCoord.x,Q.y-gl_FragCoord.y);vec3 c=vec3(0.);for(int i=0;i<3;i++){float s=i==0?31.:i==1?57.:97.;vec2 g=x/s,k=floor(g);float r=h1(k+float(i)*17.);vec2 e=vec2(h1(k+1.3),h1(k+7.7))*.8+.1;float l=length((fract(g)-e)*s),b=h1(k+4.);vec3 tn=mix(vec3(.7,.82,1.),vec3(1.,.86,.7),h1(k+11.));c+=tn*step(.62,r)*smoothstep(1.4,.1,l)*(.08+b*b*b*(i==2?2.4:.7));}
float fade=smoothstep(.26,.70,x.x/Q.x*B.w+(1.-B.w));c*=.35+.65*fade;float nb=nz(x/Q.y*2.3+3.)*nz(x/Q.y*5.1);c+=vec3(.007,.011,.022)*nb*nb*1.6*fade;
vec2 d=(x-B.xy)/B.z;float r=length(d);vec3 L=normalize(vec3(-.66,.70,.10));
if(r<1.){float z=sqrt(1.-r*r);vec3 n=vec3(d.x,-d.y,z);float l=dot(n,L),day=smoothstep(-.06,.32,l);float a=t*.0035;vec3 m=vec3(n.x*cos(a)+n.z*sin(a),n.y,n.z*cos(a)-n.x*sin(a))*3.1+vec3(4.,1.,2.);
float ld=fbm(m*1.6),wp=fbm(m*2.2+5.),cl=smoothstep(.50,.78,fbm(m*vec3(2.6,4.6,2.6)+wp*1.9)),sea=smoothstep(.49,.53,ld);
vec3 g=mix(vec3(.010,.032,.085),mix(vec3(.075,.085,.075),vec3(.16,.13,.095),smoothstep(.55,.72,ld)),sea);float dt=fbm(m*9.);g*=.7+.6*dt;float cd=.75+.5*(fbm(m*14.)-.5);g=mix(g,vec3(.62,.68,.76)*cd,cl*.88);
vec3 h=normalize(L+vec3(0,0,1));g+=vec3(1.,.9,.75)*pow(max(dot(n,h),0.),60.)*.25*(1.-sea)*(1.-cl);
vec3 e=g*day*max(l,.0)*.85;float ct=pow(n3(m*46.),5.)*smoothstep(.5,.56,ld)*smoothstep(.58,.7,n3(m*7.));e+=vec3(1.,.62,.28)*ct*5.*(1.-day)*(1.-cl);
float rim=pow(1.-z,2.6);e=mix(e,vec3(.16,.36,.80)*max(l+.12,0.)*.62,clamp(rim*.95,0.,1.));e+=vec3(.22,.48,1.)*pow(1.-z,7.)*max(l+.15,0.)*.75;c=mix(c,e,fade);}
else c+=vec3(.16,.38,.95)*(exp(-(r-1.)*80.)*.55+exp(-(r-1.)*18.)*.05)*max(dot(normalize(vec2(d.x,-d.y)),normalize(L.xy)),0.)*fade;
o=vec4(c,1.);}`
  );
  const field = prog(
    "in vec3 p;in float m;uniform mat4 V;out vec3 P;flat out int K;void main(){P=p;K=int(m+.5)-4;gl_Position=V*vec4(p,1.);}",
    NOISE +
      `in vec3 P;flat in int K;uniform vec4 G[3];uniform vec2 I[3];uniform float t;out vec4 o;
float hx(vec2 p){p=abs(p);return max(dot(p,vec2(.866,.5)),p.y);}
void main(){vec4 g=G[K];vec2 x=vec2(dot(P,vec3(.6,0,.8)),P.y);vec2 r=vec2(1.732,1.),h=r*.5,s=x*5.2,a=mod(s,r)-h,b=mod(s-h,r)-h,c=dot(a,a)<dot(b,b)?a:b;float e=smoothstep(.40,.49,hx(c)),id=h1(floor((s-c)*2.3+.5)*.37+3.),R=length(x),w=sin(R*7.-t*9.)*.5+.5,rm=smoothstep(1.3,1.95,hx(x.yx));float f=.05+e*(.30+.35*w)+step(.82,id)*(.10+.12*sin(t*5.+id*40.))+rm*.28;o=vec4(g.rgb*g.a*f*1.7,0.);}`
  );
  const spr = prog(
    "in vec3 p;uniform mat4 V;uniform float s,x;void main(){gl_Position=V*vec4(p,1.);gl_PointSize=clamp(s/gl_Position.w,1.5,x);}",
    "uniform vec4 C;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.,a=max(1.-r,0.);o=vec4(C.rgb*a*a*a*C.a,0.);}"
  );
  const flame = prog(
    VTX +
      "in vec3 n;out vec3 N,P;out float z;void main(){vec4 w=M*vec4(p,1.);P=w.xyz;N=mat3(M)*n;z=p.z;gl_Position=V*w;}",
    "in vec3 N,P;in float z;uniform vec3 C,E;uniform float t;out vec4 o;void main(){float f=abs(dot(normalize(N),normalize(E-P)));float a=pow(1.+z,2.)*(.75+.25*sin(z*40.+t*38.));o=vec4((C*f*2.6+vec3(.9)*pow(f,5.)*step(-.35,z)*2.)*a*f,0.);}"
  );
  const down = prog(
    quad,
    "in vec2 x;uniform sampler2D a;uniform vec2 e;uniform float f;out vec4 o;void main(){vec3 c=(texture(a,x+e*vec2(-1,-1)).rgb+texture(a,x+e*vec2(1,-1)).rgb+texture(a,x+e*vec2(-1,1)).rgb+texture(a,x+e).rgb)*.25;if(f>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.8,l);c=min(c,vec3(8.));}o=vec4(c,1.);}"
  );
  const upp = prog(
    quad,
    "in vec2 x;uniform sampler2D a;uniform vec2 e;out vec4 o;void main(){vec3 c=texture(a,x).rgb*4.;for(int i=0;i<4;i++){vec2 d=i<2?vec2(i*2-1,0):vec2(0,i*2-5);c+=texture(a,x+d*e*1.4).rgb*2.;c+=texture(a,x+vec2((i&1)*2-1,(i>>1)*2-1)*e*1.4).rgb;}o=vec4(c/16.,1.);}"
  );
  const comp = prog(
    quad,
    NOISE +
      "in vec2 x;uniform sampler2D a,b;uniform float Dm;uniform vec4 Sh;out vec4 o;void main(){vec3 c=texture(a,x).rgb+texture(b,x).rgb*.13;c*=1.02;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));float h=Sh.w>.5?1.-smoothstep(.42,.72,x.y):smoothstep(.30,.58,x.x);c*=Dm*mix(1.,.05+.95*h,Sh.z);vec3 k=vec3(.0431,.0549,.0784);o=vec4(k+c*(1.-k)+(h1(gl_FragCoord.xy)-.5)/255.,1.);}"
  );
  const vao = (d) => {
    const v = gl.createVertexArray(),
      b = gl.createBuffer();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    [
      [3, 0],
      [3, 3],
      [2, 6],
      [1, 8],
      [4, 9],
      [3, 13],
    ].forEach(([n, o], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, STR * 4, o * 4);
    });
    return v;
  };
  const VB = vao(mesh),
    VF = vao(fld),
    VS = loaded.map((s) => ({ v: vao(new Float32Array(s.b)), n: s.b.length / STR, e: s.e })),
    VQ = vao(
      new Float32Array(
        [
          [-1, -1],
          [3, -1],
          [-1, 3],
        ].flatMap((p) => [...p, ...Array(14).fill(0)])
      )
    ),
    VP = gl.createVertexArray();
  buf = [];
  lathe(
    [0, 0, 0],
    [0, 0, -1],
    [...Array(13)].map((_, i) => {
      const x = i / 12;
      return [(0.78 + 0.5 * x) * Math.pow(1 - x, 0.85), x];
    }),
    18,
    0
  );
  const VL = vao(new Float32Array(buf)),
    NL = buf.length / STR;
  const mm = (a, b) => {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        o[j * 4 + i] =
          a[i] * b[j * 4] +
          a[4 + i] * b[j * 4 + 1] +
          a[8 + i] * b[j * 4 + 2] +
          a[12 + i] * b[j * 4 + 3];
    return o;
  };
  const look = (e, t, up = UP) => {
    const z = norm(sub(e, t)),
      x = norm(cross(up, z)),
      y = cross(z, x);
    return [
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dot(x, e),
      -dot(y, e),
      -dot(z, e),
      1,
    ];
  };
  const LD = norm([-0.78, 0.52, 0.16]),
    LC = mul(D, 8),
    light = (d, S = 21) =>
      mm(
        [1 / S, 0, 0, 0, 0, 1 / S, 0, 0, 0, 0, -1 / 60, 0, 0, 0, -1, 1],
        look(add(LC, mul(d, 60)), LC, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : UP)
      ),
    LM = light(LD),
    I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const depthMap = (n) => {
    const x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, x, 0);
    return { x, f, n };
  };
  const shade = (D0, L) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, D0.f);
    gl.viewport(0, 0, D0.n, D0.n);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(deep.p);
    gl.uniformMatrix4fv(deep.U.L, false, L);
    gl.bindVertexArray(VB);
    gl.drawArrays(gl.TRIANGLES, 0, NB);
  };
  // The station's shadows do not change: the sun's and the contact ones are computed once.
  const SUN = depthMap(3072);
  shade(SUN, LM);
  const AH = Math.ceil(NB / 1024),
    aoT = gl.createTexture(),
    aoF = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, aoT);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 1024, AH);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, aoF);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, aoT, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const pts = new Float32Array(NB * 6);
  for (let i = 0; i < NB; i += 3) {
    const o = i * STR,
      m = [0, 1, 2].map((a) => (mesh[o + a] + mesh[o + STR + a] + mesh[o + 2 * STR + a]) / 3);
    for (let j = 0; j < 3; j++)
      for (let a = 0; a < 3; a++) {
        const v = mesh[o + j * STR + a],
          n = mesh[o + j * STR + 3 + a];
        pts[(i + j) * 6 + a] = v + (m[a] - v) * 0.22 + n * 0.035;
        pts[(i + j) * 6 + 3 + a] = n;
      }
  }
  const VA = gl.createVertexArray(),
    AB = gl.createBuffer();
  gl.bindVertexArray(VA);
  gl.bindBuffer(gl.ARRAY_BUFFER, AB);
  gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
  }
  const AOM = depthMap(1024),
    RAYS = 96;
  let ray = 0;
  function bakeSome(n) {
    while (n-- && ray < RAYS) {
      const y = 1 - ((ray + 0.5) / RAYS) * 2,
        r = Math.sqrt(1 - y * y),
        a = ray * 2.399963,
        d = [Math.cos(a) * r, y, Math.sin(a) * r],
        L = light(d);
      ray++;
      shade(AOM, L);
      gl.bindFramebuffer(gl.FRAMEBUFFER, aoF);
      gl.viewport(0, 0, 1024, AH);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(bake.p);
      gl.uniformMatrix4fv(bake.U.L, false, L);
      gl.uniform3fv(bake.U.d, d);
      gl.uniform1f(bake.U.H, AH);
      gl.uniform1i(bake.U.Z, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, AOM.x);
      gl.bindVertexArray(VA);
      gl.drawArrays(gl.POINTS, 0, NB);
    }
  }
  // Lettering painted on the hull
  const atlas = document.createElement("canvas");
  atlas.width = 2048;
  atlas.height = 256;
  const ax = atlas.getContext("2d");
  const paint = () => {
    ax.fillStyle = "#000";
    ax.fillRect(0, 0, 2048, 256);
    ax.fillStyle = ax.strokeStyle = "#fff";
    ax.lineWidth = 26;
    ax.beginPath();
    for (let k = 0; k < 6; k++)
      ax.lineTo(128 + Math.sin((k * Math.PI) / 3) * 92, 128 + Math.cos((k * Math.PI) / 3) * 92);
    ax.closePath();
    ax.stroke();
    ax.beginPath();
    ax.arc(128, 128, 24, 0, 7);
    ax.fill();
    ax.textAlign = "center";
    ax.textBaseline = "middle";
    ax.font = '600 210px "Funnel Display",sans-serif';
    ["01", "02", "03"].forEach((t, i) => ax.fillText(t, 384 + i * 256, 140));
    ax.save();
    ax.translate(1408, 140);
    ax.scale(0.72, 1.0);
    ax.font = '600 150px "Funnel Display",sans-serif';
    ax.letterSpacing = "22px";
    ax.fillText("SPECGATE", 0, 0);
    ax.restore();
    gl.bindTexture(gl.TEXTURE_2D, atT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const atT = gl.createTexture();
  paint();
  document.fonts.load('600 40px "Funnel Display"').then(paint);

  const OK = [0.1, 0.74, 0.4],
    BAD = [1, 0.22, 0.04],
    IDLE = [0.36, 0.54, 0.82],
    SET = [
      ["Claude Code", -1],
      ["Codex", 0],
      ["Cursor", -1],
      ["Copilot", 1],
      ["Gemini CLI", -1],
      ["Claude Code", 2],
    ].map(([who, stop], i) => [who, TEXT.jobs[i], stop]),
    SPEED = 3.3,
    GAP = 4.6,
    START = 31,
    LIFE = 11;
  const lay = document.getElementById("lb"),
    NAMES = TEXT.gates.map((t) => {
      const e = document.createElement("span");
      e.className = "lb";
      e.textContent = t;
      lay.append(e);
      return e;
    });
  const TAGS = [0, 1, 2].map(() => {
    const e = document.createElement("div");
    e.className = "tg";
    e.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M9 4h6M9 13v1.5M15 13v1.5"/></svg><b></b><span></span>';
    lay.append(e);
    return e;
  });
  let fine = 1,
    last = 0,
    slow = 0,
    cnt = 0,
    KEYS = [],
    cur = null,
    W,
    HH,
    q,
    mob,
    mx = 0,
    my = 0,
    ex = 0,
    ey = 0,
    vis = true,
    T0 = null;
  // High dynamic range, antialiased, with bloom.
  function target(w, h) {
    const x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
    return { x, f, w, h };
  }
  let RT = null;
  function targets() {
    const w = c.width,
      h = c.height;
    if (RT && RT.w === w && RT.h === h) return;
    if (RT) {
      gl.deleteFramebuffer(RT.f);
      RT.rb.forEach((r) => gl.deleteRenderbuffer(r));
      [RT.s, ...RT.b].forEach((t) => {
        gl.deleteTexture(t.x);
        gl.deleteFramebuffer(t.f);
      });
    }
    const f = gl.createFramebuffer(),
      sm = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)),
      rb = [gl.RGBA16F, gl.DEPTH_COMPONENT24].map((k) => {
        const r = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, r);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, k, w, h);
        return r;
      });
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb[0]);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[1]);
    const b = [];
    for (let i = 1; i < 7; i++) b.push(target(Math.max(2, w >> i), Math.max(2, h >> i)));
    RT = { w, h, f, rb, s: target(w, h), b };
  }
  const size = () => {
    W = c.clientWidth;
    HH = c.clientHeight;
    q = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3.4e6 / (W * HH))) * fine;
    mob = W < 900;
    KEYS = [...document.querySelectorAll("[data-cam]")].map((e) => {
      const b = e.getBoundingClientRect();
      return {
        y: Math.max(0, b.top + scrollY + b.height / 2 - HH / 2),
        h: b.height,
        i: +e.dataset.cam,
      };
    });
    KEYS[0].y = 0;
    const w = Math.round(W * q),
      h = Math.round(HH * q);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    targets();
  };
  addEventListener("pointermove", (e) => {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  });
  // The camera travels along the dock: each stop of the page is a gate of the station.
  const CAMS = () => {
    const g = mob ? 0.8 : 1,
      k = mob ? { sx: 0.06, sy: -0.44 } : { sx: 0.42, sy: 0 };
    return [
      mob
        ? { e: [-9, 10, 44], t: [-9, 1, 0], f: 2.05, sx: 0, sy: -0.5 }
        : { e: [-9, 8.4, 42], t: [-9, 0.6, 0], f: 2.42, sx: 0.5, sy: 0.05 },
      { e: X(6.4, 2, 32.6), t: X(0, 0.3, 20.4), f: 1.7 * g, ...k },
      { e: X(4.3, 1.5, 22.3), t: X(-0.2, 0.2, 17.2), f: 1.3 * g, ...k },
      { e: X(4.1, -1, 17.6), t: X(-0.3, 0.3, 12), f: 1.3 * g, ...k },
      { e: X(0.7, 0.5, 17.9), t: X(0, 0.1, 8), f: 1.3 * g, sx: mob ? 0 : 0.48, sy: k.sy },
    ];
  };
  const VIEW = () => {
    const C = CAMS(),
      y = scrollY;
    let i = 0;
    while (i < KEYS.length - 2 && y > KEYS[i + 1].y) i++;
    const a = KEYS[i],
      b = KEYS[i + 1],
      u = b ? ease((y - a.y) / (b.y - a.y || 1)) : 0,
      A = C[a.i],
      B = C[(b || a).i],
      m = (p, q) => p + (q - p) * u;
    let near = 0;
    for (const k of KEYS)
      near = Math.max(near, 1 - ease((Math.abs(y - k.y) - HH * 0.16) / (HH * 0.5)));
    const n = {
      e: lerp(A.e, B.e, u),
      t: lerp(A.t, B.t, u),
      f: m(A.f, B.f),
      sx: m(A.sx, B.sx),
      sy: m(A.sy, B.sy),
      dm: 0.17 + 0.83 * near,
      home: 1 - ease(y / (HH * 0.55)),
    };
    if (!cur || still) return (cur = n);
    const w = 0.12;
    cur = {
      e: lerp(cur.e, n.e, w),
      t: lerp(cur.t, n.t, w),
      f: cur.f + (n.f - cur.f) * w,
      sx: cur.sx + (n.sx - cur.sx) * w,
      sy: cur.sy + (n.sy - cur.sy) * w,
      dm: cur.dm + (n.dm - cur.dm) * 0.2,
      home: n.home,
    };
    return cur;
  };
  function draw(ms) {
    // On a slow machine, the resolution drops before the frame rate.
    if (!still) {
      const d = ms - last;
      last = ms;
      if (ray >= RAYS && d > 0 && d < 200) {
        slow += d;
        if (++cnt === 50) {
          if (slow / 50 > 30 && fine > 0.75) {
            fine *= 0.85;
            size();
          }
          slow = cnt = 0;
        }
      }
    }
    if (ray < RAYS) {
      bakeSome(still ? RAYS : 12);
      if (ray >= RAYS) c.style.opacity = 1;
      else {
        requestAnimationFrame(draw);
        return;
      }
    }
    if (T0 === null) T0 = ms;
    const t = window.__t || (still ? 5.6 : (ms - T0) / 1000 + 3);
    ex += (mx - ex) * 0.04;
    ey += (my - ey) * 0.04;
    const v = window.__cam || VIEW(),
      sw = 0.12 + 0.88 * v.home,
      e = add(v.e, [
        (ex * 7 + Math.sin(t * 0.13) * 1.3) * sw,
        (-ey * 4 + Math.sin(t * 0.17) * 0.5) * sw,
        0,
      ]),
      as = W / HH,
      f = v.f * (mob ? as * 1.05 : 1),
      V = mm(
        [f / as, 0, 0, 0, 0, f, 0, 0, -v.sx, -v.sy, -1.0061, -1, 0, 0, -0.6018, 0],
        look(e, v.t)
      );
    const at = (p) => {
      const w = V[3] * p[0] + V[7] * p[1] + V[11] * p[2] + V[15];
      return [
        ((V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12]) / w) * 0.5 * W + 0.5 * W,
        0.5 * HH - ((V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13]) / w) * 0.5 * HH,
      ];
    };
    const glow = [0, 0, 0],
      tone = [OK, OK, OK],
      ships = [];
    TAGS.forEach((x) => (x.style.opacity = 0));
    for (let n = Math.max(0, Math.floor((t - LIFE) / GAP)); n * GAP <= t; n++) {
      const u = t - n * GAP;
      if (u > LIFE) continue;
      const job = SET[n % SET.length],
        stop = job[2];
      let z = START - u * SPEED,
        col = [0.45, 0.7, 1],
        yaw = 0,
        o = [0, 0, 0],
        k = ease(u * 2),
        al = ease(u * 1.6),
        st = "",
        pw = 1;
      if (stop >= 0) {
        const end = GATE[stop] + 2.3,
          arr = (START - end) / SPEED;
        if (u > arr - 0.6) {
          z = Math.max(
            z,
            end + 0.6 * SPEED * Math.pow(Math.max(0, 1 - (u - arr + 0.6) / 1.2), 2) * 0.5
          );
          pw = 0.45;
        }
        if (u > arr) {
          const h = u - arr;
          col = BAD;
          st = "no";
          glow[stop] = Math.max(glow[stop], ease(h * 5) * ease((2.3 - h) * 2));
          tone[stop] = BAD;
          const w = ease((h - 1) / 0.9);
          yaw = w * 2.5;
          const g = Math.max(0, h - 1.3);
          pw = 0.45 + ease(g * 1.5) * 0.9;
          o = mul([-0.75, 0.42, -1], g * g * 3.2);
          k *= ease((3.6 - h) * 1.2);
          al *= ease((2.5 - h) * 2);
        }
      }
      GATE.forEach((G, i) => {
        if ((stop < 0 || i < stop) && z < G + 0.4) {
          col = OK;
          st = "ok";
          const h = (G - z) / SPEED,
            w = ease((h + 0.15) * 5) * ease((1.1 - h) * 1.5);
          if (w > glow[i]) {
            glow[i] = w;
            tone[i] = OK;
          }
        }
      });
      if (z < 11.4) al *= ease((z - 9.8) * 0.8);
      if (z < 6.2) continue;
      if (z < 9) k *= ease((z - 6.2) / 1.6);
      const p = add(X(0, Math.sin(t * 1.3 + n) * 0.06 * Math.min(1, Math.max(0, z - 9)), z), o);
      k *= ease((len(sub(p, e)) - 4.5) / 3.5);
      if (k < 0.01) continue;
      ships.push({ p, yaw, col, k, pw, s: VS[n % 3], roll: Math.sin(t * 0.9 + n * 2) * 0.05 });
      const E = TAGS[n % 3];
      if (al > 0.02) {
        E.style.opacity = al;
        E.className = "tg " + st;
        E.children[1].textContent = job[0];
        E.children[2].textContent = job[1];
        const a = at(add(p, [0, mob ? 3.1 : 3.9, 0])),
          w = E.offsetWidth / 2 + 12;
        E.style.transform = `translate(${Math.max(mob ? w : Math.min(W * 0.5, W / 2 + 20) + w, Math.min(W - w, a[0])).toFixed(1)}px,${a[1].toFixed(1)}px) translate(-50%,-100%)`;
      }
    }
    NAMES.forEach((el, i) => {
      const a = at(X(0, -3.95, GATE[i]));
      el.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px) translate(-50%,0)`;
      el.dataset.s = glow[i] > 0.3 ? (tone[i] === BAD ? "no" : "ok") : "";
    });
    lay.style.opacity = v.home;
    for (const s of ships) {
      const a = s.yaw,
        z = norm(add(mul(D, -Math.cos(a)), mul(SIDE, Math.sin(a)))),
        r = Math.sin(Math.min(a, Math.PI)) * 0.7 + s.roll,
        x0 = cross(UP, z),
        x = add(mul(x0, Math.cos(r)), mul(UP, Math.sin(r))),
        y = cross(z, x),
        k = s.k * 1.2;
      Object.assign(s, { x, y, z, k });
      s.M = [...mul(x, k), 0, ...mul(y, k), 0, ...mul(z, k), 0, ...s.p, 1];
      s.w = (l) => add(s.p, add(add(mul(x, l[0] * k), mul(y, l[1] * k)), mul(z, l[2] * k)));
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.f);
    gl.viewport(0, 0, c.width, c.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.colorMask(false, false, false, false);
    gl.useProgram(pre.p);
    gl.uniformMatrix4fv(pre.U.V, false, V);
    gl.uniformMatrix4fv(pre.U.M, false, I);
    gl.bindVertexArray(VB);
    gl.drawArrays(gl.TRIANGLES, 0, NB);
    gl.colorMask(true, true, true, true);
    gl.useProgram(main.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, SUN.x);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, aoT);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, atT);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(main.U.Z, 0);
    gl.uniform1i(main.U.A, 1);
    gl.uniform1i(main.U.Tx, 2);
    gl.uniformMatrix4fv(main.U.V, false, V);
    gl.uniformMatrix4fv(main.U.L, false, LM);
    gl.uniform3fv(main.U.E, e);
    gl.uniform3fv(main.U.Ld, LD);
    gl.uniform3fv(
      main.U.G,
      GATE.flatMap((_, i) => mul(lerp(IDLE, tone[i], glow[i]), 1.3 + glow[i] * 3.6))
    );
    gl.uniformMatrix4fv(main.U.M, false, I);
    gl.uniform1i(main.U.ba, 1);
    gl.bindVertexArray(VB);
    gl.drawArrays(gl.TRIANGLES, 0, NB);
    gl.uniform1i(main.U.ba, 0);
    for (const s of ships) {
      gl.uniform3fv(main.U.C, mul(s.col, s.pw));
      gl.uniformMatrix4fv(main.U.M, false, s.M);
      gl.bindVertexArray(s.s.v);
      gl.drawArrays(gl.TRIANGLES, 0, s.s.n);
    }
    gl.depthMask(false);
    gl.useProgram(sky.p);
    gl.uniform1f(sky.U.t, t);
    gl.uniform2f(sky.U.Q, c.width, c.height);
    const pr = (mob ? 1.5 : 0.98) * c.width;
    gl.uniform4f(
      sky.U.B,
      c.width * (mob ? 0.75 : 0.93),
      c.height * ((mob ? 0.86 : 0.7) + (1 - v.home) * 0.22 + Math.min((scrollY / HH) * 0.02, 0.3)) +
        pr,
      pr,
      mob ? 0 : 1
    );
    gl.bindVertexArray(VQ);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(field.p);
    gl.uniformMatrix4fv(field.U.V, false, V);
    gl.uniform1f(field.U.t, t);
    gl.uniform4fv(
      field.U.G,
      GATE.flatMap((_, i) => [...tone[i], glow[i] * (tone[i] === BAD ? 1.5 : 0.6)])
    );
    gl.bindVertexArray(VF);
    gl.drawArrays(gl.TRIANGLES, 0, NF);
    gl.useProgram(flame.p);
    gl.uniformMatrix4fv(flame.U.V, false, V);
    gl.uniform3fv(flame.U.E, e);
    gl.uniform1f(flame.U.t, t);
    gl.bindVertexArray(VL);
    for (const s of ships) {
      gl.uniform3fv(flame.U.C, s.col);
      for (const l of s.s.e) {
        const r = (s.s.e.length > 2 ? 0.1 : s.s.e.length > 1 ? 0.12 : 0.15) * s.k,
          h = (0.5 + 0.75 * s.pw) * s.k * (1 + 0.05 * Math.sin(t * 31));
        gl.uniformMatrix4fv(flame.U.M, false, [
          ...mul(s.x, r),
          0,
          ...mul(s.y, r),
          0,
          ...mul(s.z, h),
          0,
          ...s.w(l),
          1,
        ]);
        gl.drawArrays(gl.TRIANGLES, 0, NL);
      }
    }
    gl.useProgram(spr.p);
    gl.uniformMatrix4fv(spr.U.V, false, V);
    gl.bindVertexArray(VP);
    const dotAt = (p, s, C, a, m = 0.4) => {
        gl.uniform1f(spr.U.x, m * c.height);
        gl.vertexAttrib3f(0, p[0], p[1], p[2]);
        gl.uniform1f(spr.U.s, s * c.height);
        gl.uniform4f(spr.U.C, C[0], C[1], C[2], a);
        gl.drawArrays(gl.POINTS, 0, 1);
      },
      RED = [1, 0.1, 0.04],
      blink = (a) => Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + a), 8);
    for (const s of ships) for (const l of s.s.e) dotAt(s.w(l), 1.1 * s.k, s.col, 1.4 * s.pw);
    dotAt(X(0, 0, 10.9), 9, [0.3, 0.55, 1], 0.1);
    GATE.forEach((G, i) => {
      dotAt(X(0, 0, G), 12, tone[i], glow[i] * 0.12);
      dotAt(X(0.2, 4.12, G), 0.7, RED, blink(i) * 5, 0.02);
    });
    for (const [p, a] of [
      [[0.75, 12.1, 0.5], 0],
      [[-0.8, 11.1, 0.5], 2],
      [[0.6, 11.6, -0.8], 4],
    ])
      dotAt(p, 0.8, RED, blink(a) * 5, 0.02);
    hex(10.2, 0).forEach((p, i) =>
      dotAt(p, 0.6, i % 2 ? RED : [0.7, 0.85, 1], blink(i * 1.1) * 4, 0.016)
    );
    // Distant traffic, for scale
    for (let i = 0; i < 16; i++) {
      const r = 11.5 + ((i * 7) % 9) * 0.9,
        w = (i % 2 ? 1 : -1) * (0.05 + 0.012 * (i % 5)),
        a = t * w + i * 1.37,
        y = -2.5 + ((i * 5) % 11) * 0.75;
      dotAt(
        [Math.cos(a) * r, y + Math.sin(t * 0.2 + i) * 0.4, Math.sin(a) * r],
        0.34,
        i % 3 ? [0.65, 0.82, 1] : [1, 0.7, 0.4],
        3,
        0.008
      );
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.f);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.s.f);
    gl.blitFramebuffer(0, 0, RT.w, RT.h, 0, 0, RT.w, RT.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(VQ);
    const pass = (P, src, dst, u) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, src.x);
      gl.uniform1i(P.U.a, 0);
      gl.uniform2f(P.U.e, u / src.w, u / src.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.useProgram(down.p);
    RT.b.forEach((b, i) => {
      gl.uniform1f(down.U.f, i ? 0 : 1);
      pass(down, i ? RT.b[i - 1] : RT.s, b, 1);
    });
    gl.useProgram(upp.p);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = RT.b.length - 1; i > 0; i--) pass(upp, RT.b[i], RT.b[i - 1], 1);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, c.width, c.height);
    gl.useProgram(comp.p);
    gl.uniform1i(comp.U.a, 0);
    gl.uniform1i(comp.U.b, 1);
    gl.uniform1f(comp.U.Dm, v.dm);
    gl.uniform4f(comp.U.Sh, 0, 0, 1 - v.home, mob ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, RT.b[0].x);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, RT.s.x);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still && vis) requestAnimationFrame(draw);
  }
  c.style.opacity = 0;
  c.style.transition = "opacity 1.2s";
  size();
  addEventListener("resize", () => {
    size();
    if (still) draw(0);
  });
  requestAnimationFrame(draw);
  window.__cam = null;
  window.__q = () => fine + " " + NB + " " + gl.getError();
  if (still) addEventListener("scroll", () => requestAnimationFrame(draw), { passive: true });
  new ResizeObserver(size).observe(document.querySelector("main"));
  // FinCore's requirements light up on arrival.
  if (!still)
    for (const hx of document.querySelectorAll(".big__a svg,.cells")) {
      hx.classList.add("off");
      new IntersectionObserver(
        ([e], o) => {
          if (e.isIntersecting) {
            o.disconnect();
            hx.classList.remove("off");
          }
        },
        { threshold: 0.5 }
      ).observe(hx);
      [...hx.children].forEach((p, i) => (p.style.transitionDelay = i * 22 + "ms"));
    }
})();
// The harness: each ship goes through its gates once, and the result stays.
(() => {
  const box = document.querySelector(".dock");
  if (!box) return;
  const btn = box.querySelector("button");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    btn.hidden = true;
    return;
  }
  const G = [0.2, 0.45, 0.7],
    ez = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
  // Legs: [second, position]. State: [second, text, colour].
  const [d0, d1, d2] = TEXT.dock;
  const L = [
    {
      k: [
        [0, -0.14],
        [6.4, 0.93],
      ],
      s: [
        [0, d0[0], ""],
        [5.7, d0[1], "ok"],
      ],
    },
    {
      k: [
        [0.9, -0.14],
        [5, 0.585],
        [6.4, 0.585],
        [8.2, 0.325],
        [8.7, 0.325],
        [12.4, 0.93],
      ],
      s: [
        [0, d1[0], ""],
        [1.2, d1[1], ""],
        [5, d1[2], "no"],
        [6.6, d1[3], ""],
        [11.6, d1[4], "ok"],
      ],
      bad: [5, 6.6],
    },
    {
      k: [
        [1.8, -0.14],
        [3.8, 0.055],
      ],
      s: [
        [0, d2[0], ""],
        [2.2, d2[1], ""],
        [3.8, d2[2], "no"],
      ],
    },
  ];
  const E = [...box.querySelectorAll(".ln")].map((e) => ({
      sh: e.querySelector(".sh"),
      g: [...e.querySelectorAll(".gt")],
      e: e.querySelector(".ln__e"),
    })),
    END = 12.6;
  let t0 = null,
    id = 0;
  const at = (k, t) => {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++)
      if (t < k[i][0]) {
        const a = k[i - 1],
          b = k[i];
        return a[1] + (b[1] - a[1]) * ez((t - a[0]) / (b[0] - a[0]));
      }
    return k[k.length - 1][1];
  };
  const put = (t) =>
    L.forEach((l, i) => {
      const p = at(l.k, t),
        v = (at(l.k, t + 0.05) - at(l.k, t - 0.05)) / 0.1,
        x = E[i];
      x.sh.style.setProperty("--p", p.toFixed(4));
      x.sh.style.opacity = ez((p + 0.12) / 0.11).toFixed(3);
      x.sh.style.setProperty(
        "--f",
        (0.35 + Math.min(1, Math.abs(v) * 4) * 0.75 + Math.sin(t * 38) * 0.04).toFixed(3)
      );
      x.sh.classList.toggle("bk", v < -0.01);
      x.g.forEach((g, n) => {
        const d = p - G[n];
        g.dataset.s =
          l.bad && n === 2 && t >= l.bad[0] && t < l.bad[1]
            ? "no"
            : Math.abs(d) < 0.085 && v >= 0
              ? "go"
              : d > 0
                ? "ok"
                : "";
      });
      let c = l.s[0];
      for (const s of l.s) if (t >= s[0]) c = s;
      if (x.e.textContent !== c[1]) {
        x.e.textContent = c[1];
        x.e.dataset.s = c[2];
      }
    });
  const tick = (n) => {
    if (t0 === null) t0 = n;
    const t = Math.min((n - t0) / 1000, END);
    put(t);
    id = t < END ? requestAnimationFrame(tick) : 0;
  };
  const play = () => {
    cancelAnimationFrame(id);
    t0 = null;
    id = requestAnimationFrame(tick);
  };
  btn.onclick = play;
  window.__dock = (t) => {
    cancelAnimationFrame(id);
    put(t);
  };
  put(0);
  new IntersectionObserver(
    ([e], o) => {
      if (e.isIntersecting) {
        o.disconnect();
        play();
      }
    },
    { threshold: 0.35 }
  ).observe(box);
})();

// Header: a background once scrolled, the current section, progress, and the menu on a phone.
(() => {
  const n = document.querySelector(".nav");
  if (!n) return;
  const p = n.querySelector(".nav__p"),
    b = n.querySelector(".nav__b"),
    L = [...n.querySelectorAll(".nav__m a[href^='#']")],
    S = [...document.querySelectorAll("main section[id]")],
    G = { storming: "method", "before-after": "method" };
  let w = 0;
  const up = () => {
    w = 0;
    const y = scrollY,
      m = document.documentElement.scrollHeight - innerHeight;
    n.classList.toggle("on", y > 24);
    p.style.setProperty("--r", m > 0 ? Math.min(1, y / m).toFixed(4) : 0);
    let c = "";
    for (const s of S) if (s.getBoundingClientRect().top < innerHeight * 0.45) c = s.id;
    c = G[c] || c;
    for (const a of L)
      a.hash === "#" + c
        ? a.setAttribute("aria-current", "true")
        : a.removeAttribute("aria-current");
  };
  const set = (o) => {
    n.classList.toggle("open", o);
    b.setAttribute("aria-expanded", o);
  };
  b.onclick = () => set(!n.classList.contains("open"));
  n.addEventListener("click", (e) => {
    if (e.target.closest("a")) set(false);
  });
  document.addEventListener("click", (e) => {
    if (!n.contains(e.target)) set(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && n.classList.contains("open")) {
      set(false);
      b.focus();
    }
  });
  addEventListener(
    "scroll",
    () => {
      if (!w) w = requestAnimationFrame(up);
    },
    { passive: true }
  );
  addEventListener("resize", up);
  up();
})();

// The diagram draws itself once, call by call, on arrival.
(() => {
  const q = document.querySelector(".sq");
  if (!q || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  q.classList.add("wait");
  new IntersectionObserver(
    ([e], o) => {
      if (e.isIntersecting) {
        o.disconnect();
        q.classList.add("play");
      }
    },
    { threshold: 0.4 }
  ).observe(q);
})();

// Before and after: tabs, and the ships fly on arrival.
(() => {
  tabs([...document.querySelectorAll(".ct button")]);
  if (calm) return;
  const S = [...document.querySelectorAll(".tk .sh")];
  S.forEach((s) => {
    s.style.setProperty("--p", -0.18);
    s.previousElementSibling.dataset.s = "";
  });
  new IntersectionObserver(
    (es, o) => {
      if (!es.some((e) => e.isIntersecting)) return;
      o.disconnect();
      S.forEach((s, i) =>
        setTimeout(() => fly(s, s.dataset.p, s.previousElementSibling, s.dataset.s), 200 + i * 650)
      );
    },
    { threshold: 0.35 }
  ).observe(document.querySelector(".tk .ba"));
})();

// Two signatures: each step changes both screenshots.
(() => {
  const f = document.querySelector(".fi");
  if (!f) return;
  const B = [...f.querySelectorAll(".fi__n button")],
    P = [...f.querySelectorAll(".ba")];
  B.forEach(
    (b, i) =>
      (b.onclick = () => {
        B.forEach((x, k) => x.setAttribute("aria-pressed", k === i));
        P.forEach((x, k) => (x.hidden = k !== i));
      })
  );
})();
