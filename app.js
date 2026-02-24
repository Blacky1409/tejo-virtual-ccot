const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSXrQtNHVpWf9gtDCrQdJvBDKTtlWj6PpSQopMujNjHW19Jz-AGoRkVPwWKr8vEjP1cgLfztOnQ8BRS/pub?gid=0&single=true&output=csv";
const CODIGO_ACCESO = "CCOT2026";
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyI8ioK3SOQZwRFthMV-N_64pYEqo0qRlCjKw3EXOCMUQTwj-7bKgx2g7oH6CNfAXbr/exec"

let preguntas = [];
let puntaje = 0;
let tiempo = 20;
let timer;
let indice = 0;
let jugador = "";
let lanzamientos = 0;
let preguntasCargadas = false;

/* =========================
   UTILIDAD: PARSER CSV
========================= */
function parseCSV(text) {
  const filas = [];
  let fila = [];
  let actual = "";
  let dentroComillas = false;

  for (let c of text) {
    if (c === '"') {
      dentroComillas = !dentroComillas;
    } else if (c === "," && !dentroComillas) {
      fila.push(actual);
      actual = "";
    } else if (c === "\n" && !dentroComillas) {
      fila.push(actual);
      filas.push(fila);
      fila = [];
      actual = "";
    } else {
      actual += c;
    }
  }
  if (actual) fila.push(actual);
  if (fila.length) filas.push(fila);

  return filas;
}

/* =========================
   CARGAR PREGUNTAS
========================= */
fetch(SHEET_URL)
  .then(r => r.text())
  .then(data => {
    const filas = parseCSV(data).slice(1);

    preguntas = filas.map(c => ({
      id: c[0],
      tipo: c[1],
      pregunta: c[2],
      A: c[3],
      B: c[4],
      C: c[5],
      D: c[6],
      correcta: c[7],
      relIzq: c[8],
      relDer: c[9]
    }));

    preguntas.sort(() => Math.random() - 0.5);
preguntas = preguntas.slice(0, 10);

preguntasCargadas = true;
  });

/* =========================
   TIMER
========================= */
function iniciarTimer() {
  tiempo = 20;
  document.getElementById("timer").innerText = tiempo;

  timer = setInterval(() => {
    tiempo--;
    document.getElementById("timer").innerText = tiempo;

    if (tiempo === 0) {
      clearInterval(timer);
      siguiente();
    }
  }, 1000);
}

/* =========================
   INICIAR JUEGO
========================= */
function iniciar() {

  if (!preguntasCargadas) {
    alert("Las preguntas aún están cargando, intenta nuevamente en unos segundos");
    return;
  }

  const nombre = document.getElementById("nombre").value.trim();
  const codigo = document.getElementById("codigo").value.trim();

  if (!nombre) return alert("Ingresa tu nombre");
  if (codigo !== CODIGO_ACCESO) return alert("Código incorrecto");

  jugador = nombre;
  lanzamientos = 0;
  document.getElementById("login").style.display = "none";
  document.getElementById("juego").style.display = "block";

  mostrarPregunta();
}


/* =========================
   MOSTRAR PREGUNTA
========================= */
function mostrarPregunta() {
  if (indice >= preguntas.length) return finalizarJuego();

  const p = preguntas[indice];
  document.getElementById("pregunta").innerText = p.pregunta;

document.getElementById("progreso").innerText =
  `Pregunta ${indice + 1} de ${preguntas.length}`;

  const cont = document.getElementById("opciones");
  cont.innerHTML = "";

  iniciarTimer();

  // SM y VF
  if (p.tipo === "SM" || p.tipo === "VF") {
    ["A", "B", "C", "D"].forEach(l => {
      if (p[l]) {
        const btn = document.createElement("button");
        btn.innerText = p[l];
        btn.onclick = () => validar(l);
        cont.appendChild(btn);
      }
    });
  }

  // RELACIONAR
  if (p.tipo === "REL") {
    const izq = p.relIzq.split("|");
    const der = p.relDer.split("|").sort(() => Math.random() - 0.5);

    izq.forEach(i => {
      const fila = document.createElement("div");
      fila.innerHTML = `
        <span>${i}</span>
        <select data-izq="${i}">
          <option value="">--</option>
          ${der.map(d => `<option value="${d}">${d}</option>`).join("")}
        </select>
      `;
      cont.appendChild(fila);
    });

    const btn = document.createElement("button");
    btn.innerText = "Validar";
    btn.onclick = validarRelacion;
    cont.appendChild(btn);
  }
}

/* =========================
   VALIDAR SM / VF
========================= */
function validar(op) {
  clearInterval(timer);

  console.log("Seleccionado:", op);
  console.log("Correcta:", preguntas[indice].correcta);

  if (op === preguntas[indice].correcta) {
    puntaje += 10;
    lanzamientos++;
    document.getElementById("okSound").play();
  } else {
    document.getElementById("failSound").play();
  }

  siguiente();
}
/* =========================
   VALIDAR REL (CORREGIDO)
========================= */
function validarRelacion() {

  clearInterval(timer);

  const correctas = preguntas[indice].correcta.split("|");

  const selects = document.querySelectorAll("select");

  let aciertos = 0;

  selects.forEach(s => {

    const resp = `${s.dataset.izq}-${s.value}`;

    if (correctas.includes(resp)) {
      aciertos++;
    }

  });

  puntaje += aciertos * 4; // 5 parejas = 20 puntos

  siguiente();
}


/* =========================
   SIGUIENTE
========================= */
function siguiente() {
  if (indice >= preguntas.length - 1) {
    finalizarJuego();
    return;
  }

  indice++;
  mostrarPregunta();
}

/* =========================
   FINAL PREGUNTAS
========================= */
function finalizarJuego() {
  document.getElementById("juego").style.display = "none";
  document.getElementById("tejoGame").style.display = "block";

  document.getElementById("lanzamientosRestantes").innerText = lanzamientos;

  iniciarTejo();
}

/* =========================
   INICIALIZAR CANCHA
========================= */
let canvas;
let ctx;
let tejo = { x: 250, y: 280 };

function iniciarTejo() {
  canvas = document.getElementById("canchaTejo");
  ctx = canvas.getContext("2d");

  dibujarCancha();
}

/* =========================
   DIBUJAR CANCHA
========================= */

function dibujarCancha() {

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fondo
  ctx.fillStyle = "#caa472";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Bocin (objetivo)
  ctx.beginPath();
  ctx.arc(250, 40, 15, 0, Math.PI * 2);
  ctx.fillStyle = "red";
  ctx.fill();

  // Tejo
  ctx.beginPath();
  ctx.arc(tejo.x, tejo.y, 12, 0, Math.PI * 2);
  ctx.fillStyle = "gray";
  ctx.fill();
}

/* =========================
   LANZAR TEJO
========================= */

function lanzarTejo() {

  if (lanzamientos <= 0) return;

  lanzamientos--;
  document.getElementById("lanzamientosRestantes").innerText = lanzamientos;

  let direccion = parseInt(document.getElementById("direccion").value);
  let fuerza = parseInt(document.getElementById("fuerza").value);

  let velocidadX = direccion * 0.1;
  let velocidadY = -fuerza;

  let intervalo = setInterval(() => {

    tejo.x += velocidadX;
    tejo.y += velocidadY;

    velocidadY += 0.5; // gravedad

    dibujarCancha();

    if (tejo.y > 280) {

      clearInterval(intervalo);
      calcularPuntajeTejo();

      tejo.x = 250;
      tejo.y = 280;
      dibujarCancha();

      if (lanzamientos === 0) mostrarResultadoFinal();
    }

  }, 30);
}

/* =========================
   CALCULAR PUNTAJE
========================= */

function calcularPuntajeTejo() {

  let distancia = Math.sqrt(
    Math.pow(tejo.x - 250, 2) +
    Math.pow(tejo.y - 40, 2)
  );

  let puntos = 0;

  if (distancia < 20) puntos = 100;
  else if (distancia < 50) puntos = 50;
  else if (distancia < 80) puntos = 20;

  puntaje += puntos;

  alert("Ganaste " + puntos + " puntos!");
}

/* =========================
   RESULTADO FINAL
========================= */

function mostrarResultadoFinal() {

  alert(`Juego terminado 🎉
Puntaje total: ${puntaje}`);

  document.getElementById("ranking").style.display = "block";

}