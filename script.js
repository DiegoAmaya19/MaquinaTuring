// Alfabeto invertido: Z=1 ... A=26
const ALPHA = 'ZYXWVUTSRQPONMLKJIHGFEDCBA';

// Convierte un valor numérico en su letra correspondiente según el alfabeto invertido.
function decode(n) {
  return ALPHA[n - 1];
}

// ─── Estado de la máquina ───────────────────────────────────
// tape: array de celdas de la cinta
// head: posición actual del cabezal
// state: estado actual (q0, q1, q2, q3, qf)
// decoded: letras ya descifradas
// stepN: número de pasos ejecutados
// logs: historial de transiciones para la interfaz
// running: control de ejecución automática
let tape = [], head = 0, state = 'q0', decoded = [], stepN = 0, logs = [], running = false;

// ─── Manejo de entrada ──────────────────────────────────────
// Carga un ejemplo predefinido en el input y ejecuta la lectura de la cinta.
function setExample(val) {
  document.getElementById('tape-input').value = val;
  loadTape();
}

// Valida la cinta de entrada, inicializa el estado de la simulación y muestra la tarjeta.
function loadTape() {
  const raw = document.getElementById('tape-input').value.trim();
  const err = document.getElementById('error-msg');

  if (!raw) {
    err.textContent = '⚠ Ingresa al menos un número.';
    return;
  }

  const parts = raw.split(/[,;\s]+/).filter(Boolean);
  const nums = parts.map(p => parseInt(p, 10));

  if (nums.some(isNaN)) {
    err.textContent = '⚠ Solo se permiten números enteros separados por espacios o comas.';
    return;
  }

  if (nums.some(n => n < 1 || n > 26)) {
    err.textContent = '⚠ Los números deben estar entre 1 y 26 (Z=1 … A=26).';
    return;
  }

  err.textContent = '';

  tape = nums.map(n => ({ num: n, letter: null, done: false }));
  head = 0;
  state = 'q0';
  decoded = [];
  stepN = 0;
  logs = [];
  running = false;

  document.getElementById('sim-card').style.display = 'block';
  document.getElementById('btn-step').disabled = false;
  document.getElementById('btn-run').disabled = false;
  renderAll();
  document.getElementById('sim-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Reinicia la simulación manteniendo la cinta actual.
function resetSim() {
  tape.forEach(c => {
    c.done = false;
    c.letter = null;
  });
  head = 0;
  state = 'q0';
  decoded = [];
  stepN = 0;
  logs = [];
  running = false;
  document.getElementById('btn-step').disabled = false;
  document.getElementById('btn-run').disabled = false;
  renderAll();
}

// Oculta la simulación para permitir ingresar una nueva cinta.
function newTape() {
  document.getElementById('sim-card').style.display = 'none';
  document.getElementById('tape-input').focus();
}

// ─── Función de transición ───────────────────────────────────
// Ejecuta un paso de la máquina de Turing según el estado actual.
function step() {

  if (state === 'qf') return; // Ya terminó la simulación.

  stepN++;
  const sym = head < tape.length ? tape[head].num : '□';
  let logType = 'log-init';
  let logMsg = '';

  if (state === 'q0') {
    // Estado inicial: si la cinta está vacía, termina; si no, avanza a q1.
    if (sym === '□') {
      state = 'qf';
      logMsg = `${stepN}. q0, □ → cinta vacía → qf`;
      logType = 'log-end';
      setDesc('Cinta vacía. Fin.');
    } else {
      state = 'q1';
      logMsg = `${stepN}. q0 → q1  (inicio, pos. 0)`;
      logType = 'log-init';
      setDesc(`q0 → q1 · comenzar lectura`);
    }

  } else if (state === 'q1') {
    // Estado de lectura: si hay símbolo, pasa a q2; si encuentra blanco, termina.
    if (sym === '□') {
      state = 'qf';
      logMsg = `${stepN}. q1, □ → fin de cinta → qf  ✓  "${decoded.join('')}"`;
      logType = 'log-end';
      setDesc(`Fin. Resultado: "${decoded.join('')}"`);
    } else {
      state = 'q2';
      logMsg = `${stepN}. q1, lee ${sym} → q2  (calcula chr(27−${sym}) = ${decode(sym)})`;
      logType = 'log-read';
      setDesc(`q1 → q2 · lee ${sym}, calcula chr(27−${sym}) = ${decode(sym)}`);
    }

  } else if (state === 'q2') {
    // Estado de escritura: convierte el número en letra y marca la celda como procesada.
    const letter = decode(sym);
    tape[head].done = true;
    tape[head].letter = letter;
    decoded.push(letter);
    state = 'q3';
    logMsg = `${stepN}. q2, escribe "${letter}"  (27−${sym} = ${27 - sym}) → q3`;
    logType = 'log-write';
    setDesc(`q2 → q3 · escribe "${letter}" en posición ${head}`);

  } else if (state === 'q3') {
    // Estado de avance: mueve el cabezal a la derecha y vuelve a q1.
    head++;
    state = 'q1';
    if (head < tape.length) {
      logMsg = `${stepN}. q3 → q1  (avanza a pos. ${head}, siguiente: ${tape[head].num})`;
      setDesc(`q3 → q1 · cabezal en posición ${head}, símbolo: ${tape[head].num}`);
    } else {
      logMsg = `${stepN}. q3 → q1  (avanza a pos. ${head}, encuentra □)`;
      setDesc(`q3 → q1 · cabezal encuentra □`);
    }
    logType = 'log-advance';
  }

  logs.push({ msg: logMsg, type: logType });
  renderAll();
}

// Ejecuta todos los pasos automáticamente con un pequeño retardo.
function runAll() {
  if (running) return;
  running = true;
  document.getElementById('btn-step').disabled = true;
  document.getElementById('btn-run').disabled = true;

  function tick() {
    if (state === 'qf') {
      running = false;
      return;
    }
    step();
    if (state !== 'qf') setTimeout(tick, 300);
    else running = false;
  }

  tick();
}

// ─── Funciones auxiliares de renderizado ──────────────────────
function setDesc(txt) {
  document.getElementById('state-desc').textContent = txt;
}

function setBadge(s) {
  const el = document.getElementById('state-badge');
  el.className = 'state-badge badge-' + s;
  el.textContent = s;
}

// Actualiza la interfaz completa: cinta, cabezal, salida y registro.
function renderAll() {
  setBadge(state);
  document.getElementById('step-counter').textContent = `paso ${stepN}`;

  const track = document.getElementById('tape-track');
  const headRow = document.getElementById('head-row');
  track.innerHTML = '';
  headRow.innerHTML = '';

  tape.forEach((c, i) => {
    // Indicador de la posición del cabezal.
    const hs = document.createElement('div');
    hs.className = 'head-slot';
    const tri = document.createElement('div');
    tri.className = 'head-tri' + (i === head && state !== 'qf' ? ' on' : '');
    hs.appendChild(tri);
    headRow.appendChild(hs);

    // Celda de cinta.
    const cell = document.createElement('div');
    const isActive = i === head && (state === 'q1' || state === 'q0');
    const isWriting = i === head && state === 'q2';
    cell.className = 'tape-cell' +
      (c.done ? ' tc-done' : '') +
      (isActive && !c.done ? ' tc-active' : '') +
      (isWriting ? ' tc-writing' : '');

    const num = document.createElement('div');
    num.className = 'c-num';
    num.textContent = c.done ? c.letter : c.num;

    const sub = document.createElement('div');
    sub.className = 'c-sub';
    sub.textContent = c.done ? `era ${c.num}` : `→ ${decode(c.num)}`;

    cell.appendChild(num);
    cell.appendChild(sub);
    track.appendChild(cell);
  });

  // Celda en blanco al final de la cinta.
  const bhs = document.createElement('div');
  bhs.className = 'head-slot';
  const btri = document.createElement('div');
  btri.className = 'head-tri' + (head >= tape.length && state !== 'qf' ? ' on' : '');
  bhs.appendChild(btri);
  headRow.appendChild(bhs);

  const blank = document.createElement('div');
  blank.className = 'tape-cell tc-blank';
  blank.innerHTML = '<div class="c-num">□</div>';
  track.appendChild(blank);

  // Actualiza la salida decodificada.
  const outEl = document.getElementById('out-chars');
  outEl.innerHTML = '';
  decoded.forEach(l => {
    const s = document.createElement('span');
    s.className = 'out-char';
    s.textContent = l;
    outEl.appendChild(s);
  });

  const pending = tape.length - decoded.length;
  const pendEl = document.getElementById('out-pending');
  if (state === 'qf') {
    pendEl.textContent = decoded.length > 0 ? '' : '(vacío)';
  } else {
    pendEl.textContent = pending > 0 ? `+ ${pending} pendiente${pending > 1 ? 's' : ''}` : '';
  }

  if (state === 'qf') {
    document.getElementById('btn-step').disabled = true;
    document.getElementById('btn-run').disabled = true;
  }

  const logEl = document.getElementById('log-container');
  logEl.innerHTML = '';
  logs.forEach((l, i) => {
    const d = document.createElement('div');
    d.className = 'log-row ' + l.type + (i === logs.length - 1 ? ' log-current' : '');
    d.textContent = l.msg;
    logEl.appendChild(d);
  });
  logEl.scrollTop = logEl.scrollHeight;
}

// Muestra u oculta la tabla de referencia de transición.
function toggleRef() {
  const c = document.getElementById('ref-content');
  const a = document.getElementById('ref-arrow');
  const open = c.classList.toggle('open');
  a.textContent = open ? '▾' : '▸';
}

// Atajo: presionar Enter en el campo de entrada carga la cinta.
document.getElementById('tape-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') loadTape();
});
