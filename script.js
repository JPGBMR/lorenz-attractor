(() => {
  const c        = document.getElementById('plot');
  const ctx      = c.getContext('2d');
  const statusEl = document.getElementById('status');
  const legend   = document.getElementById('legend');
  const inputs   = {
    sigma: document.getElementById('sigma'),
    rho:   document.getElementById('rho'),
    beta:  document.getElementById('beta'),
    dt:    document.getElementById('dt'),
  };

  // Three colours for the three trajectory traces
  const COLORS = ['#60a5fa', '#f87171', '#4ade80'];

  // Initial conditions: A is canonical, B/C are offset by 1e-4 in one axis
  // Demonstrates sensitive dependence on initial conditions (butterfly effect)
  const INITS = [
    { x: 0.1,    y: 0,      z: 0 },
    { x: 0.1001, y: 0,      z: 0 },
    { x: 0.1,    y: 0.0001, z: 0 },
  ];

  let multiTrace = false;
  let traces     = [];   // [{ p, trail }]

  // ── RK4 integrator (replaces original Euler for better accuracy) ──────────
  function deriv(pt, s, r, b) {
    return {
      x: s * (pt.y - pt.x),
      y: pt.x * (r - pt.z) - pt.y,
      z: pt.x * pt.y - b * pt.z,
    };
  }

  function stepRK4(pt, s, r, b, dt) {
    const k1 = deriv(pt, s, r, b);
    const k2 = deriv({ x: pt.x + k1.x*dt/2, y: pt.y + k1.y*dt/2, z: pt.z + k1.z*dt/2 }, s, r, b);
    const k3 = deriv({ x: pt.x + k2.x*dt/2, y: pt.y + k2.y*dt/2, z: pt.z + k2.z*dt/2 }, s, r, b);
    const k4 = deriv({ x: pt.x + k3.x*dt,   y: pt.y + k3.y*dt,   z: pt.z + k3.z*dt   }, s, r, b);
    return {
      x: pt.x + (k1.x + 2*k2.x + 2*k3.x + k4.x) * dt / 6,
      y: pt.y + (k1.y + 2*k2.y + 2*k3.y + k4.y) * dt / 6,
      z: pt.z + (k1.z + 2*k2.z + 2*k3.z + k4.z) * dt / 6,
    };
  }

  // ── Reset state ────────────────────────────────────────────────────────────
  function reset() {
    const count = multiTrace ? 3 : 1;
    traces = INITS.slice(0, count).map(init => ({ p: { ...init }, trail: [] }));
    legend.hidden = !multiTrace;
    ctx.fillStyle = '#0d172e';
    ctx.fillRect(0, 0, c.width, c.height);
    statusEl.textContent = multiTrace
      ? 'Multi-trace ON — 3 attractors with Δ=1e-4 offset (butterfly effect)'
      : 'Integrator: RK4';
  }

  // ── Animation loop ─────────────────────────────────────────────────────────
  function frame() {
    const sigma = Number(inputs.sigma.value) || 10;
    const rho   = Number(inputs.rho.value)   || 28;
    const beta  = Number(inputs.beta.value)  || 2.67;
    const dtRaw = Number(inputs.dt.value)    || 0.01;
    const dt    = Math.max(0.001, Math.min(0.03, dtRaw));
    if (dt !== dtRaw) statusEl.textContent = 'dt clamped for stability.';

    // Advance each trace 6 steps per frame
    for (let i = 0; i < 6; i++) {
      traces.forEach(tr => {
        tr.p = stepRK4(tr.p, sigma, rho, beta, dt);
        tr.trail.push({ x: tr.p.x, z: tr.p.z });
        if (tr.trail.length > 4000) tr.trail.shift();
      });
    }

    // Fade previous frame
    ctx.fillStyle = 'rgba(13,23,46,0.08)';
    ctx.fillRect(0, 0, c.width, c.height);

    // Draw each trail
    traces.forEach((tr, idx) => {
      if (tr.trail.length < 2) return;
      ctx.beginPath();
      tr.trail.forEach((t, i) => {
        const px = c.width  / 2 + t.x * 7;
        const py = c.height / 2 + t.z * 5;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      });
      ctx.strokeStyle  = COLORS[idx];
      ctx.lineWidth    = multiTrace ? 0.9 : 1.2;
      ctx.globalAlpha  = multiTrace ? 0.8 : 1;
      ctx.stroke();
      ctx.globalAlpha  = 1;
    });

    requestAnimationFrame(frame);
  }

  // ── Controls ───────────────────────────────────────────────────────────────
  document.getElementById('reset').addEventListener('click', reset);

  document.getElementById('multiTrace').addEventListener('click', function () {
    multiTrace = !multiTrace;
    this.classList.toggle('active', multiTrace);
    reset();
  });

  reset();
  frame();
})();
