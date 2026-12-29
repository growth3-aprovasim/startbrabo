// Configuração carregada em runtime via /env.js (gerado pelo Docker no EasyPanel)
const RUNTIME_ENV = window.__ENV__ || {};

const SUPABASE_CONFIG = {
  url: RUNTIME_ENV.SUPABASE_URL || "",
  publishableKey: RUNTIME_ENV.SUPABASE_PUBLISHABLE_KEY || "",
  table: RUNTIME_ENV.SUPABASE_TABLE || "startb_respostas",
  storageKey: "brabo_2027_respostas",
};

const MAX_ATITUDE_LENGTH = 300;

const form = document.getElementById("braboForm");
const nomeInput = document.getElementById("nomeInput");
const nomeError = document.getElementById("nomeError");
const atitudeInput = document.getElementById("atitudeInput");
const charCounter = document.getElementById("charCounter");
const liveTyped = document.getElementById("liveTyped");
const livePhrase = liveTyped.closest(".live-phrase");
const fuel = document.getElementById("fuel");
const fuelFill = document.getElementById("fuelFill");
const fuelPercent = document.getElementById("fuelPercent");
const chips = document.querySelectorAll(".chip");
const heroBg = document.getElementById("heroBg");
const atitudeError = document.getElementById("atitudeError");
const submitBtn = document.getElementById("submitBtn");
const btnLabel = submitBtn.querySelector(".btn-label");
const pageWrapper = document.querySelector(".page-wrapper");
const finale = document.getElementById("finale");
const finaleNome = document.getElementById("finaleNome");
const finaleQuote = document.getElementById("finaleQuote");
const resetBtn = document.getElementById("resetBtn");
const launchOverlay = document.getElementById("launchOverlay");
const rocketSvg = document.getElementById("rocketSvg");
const smokeField = document.getElementById("smokeField");
const confettiField = document.getElementById("confettiField");
const nomeBlock = nomeInput.closest(".question-block");
const atitudeBlock = atitudeInput.closest(".question-block");
const nomeBadge = nomeBlock.querySelector(".step-badge");
const atitudeBadge = atitudeBlock.querySelector(".step-badge");

const DEFAULT_BTN_LABEL = btnLabel.innerHTML;

const ROCKET_LAUNCH_MS = 1700;
const OVERLAY_FADE_MS = 350;
const SMOKE_INTERVAL_MS = 40;
const SMOKE_WALL_MS = 900;
const CONFETTI_COUNT = 42;
const CONFETTI_COLORS = ["#EF3B24", "#FFFFFF", "#FFD166", "#FF8A73", "#C62914"];
// O tanque enche por etapa: nome = 40%, atitude completa o resto nos primeiros ~15 caracteres
const FUEL_NOME = 40;
const FUEL_ATITUDE_CHARS = 15;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const random = (min, max) => min + Math.random() * (max - min);

function setStepDone(block, badge, step, done) {
  block.classList.toggle("is-done", done);
  badge.textContent = done ? "✓" : step;
}

function updateReadyState() {
  const atitude = atitudeInput.value.trim();
  const nomeOk = nomeInput.value.trim().length > 0;
  const atitudeOk = atitude.length > 0;
  setStepDone(nomeBlock, nomeBadge, "1", nomeOk);
  setStepDone(atitudeBlock, atitudeBadge, "2", atitudeOk);
  submitBtn.classList.toggle("is-ready", nomeOk && atitudeOk);

  liveTyped.textContent = atitude || "…";
  liveTyped.classList.toggle("is-empty", !atitudeOk);

  const atitudeFuel = Math.min(1, atitude.length / FUEL_ATITUDE_CHARS) * (100 - FUEL_NOME);
  const level = Math.round((nomeOk ? FUEL_NOME : 0) + atitudeFuel);
  fuelFill.style.width = `${level}%`;
  fuelPercent.textContent = `${level}%`;
  fuel.classList.toggle("has-fuel", level > 0);
  fuel.classList.toggle("is-full", level === 100);

  const texto = atitude.toLowerCase();
  chips.forEach((chip) => {
    const used = texto.includes(chip.dataset.text);
    chip.classList.toggle("is-used", used);
    chip.setAttribute("aria-pressed", String(used));
  });
}

function bump(element) {
  element.classList.remove("is-bump");
  void element.offsetWidth;
  element.classList.add("is-bump");
}

function shake(element) {
  element.classList.remove("form-shake");
  void element.offsetWidth;
  element.classList.add("form-shake");
}

// Inspiração vira texto no campo; a pessoa pode editar depois
chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    if (chip.classList.contains("is-used")) return;
    const atual = atitudeInput.value.trim().replace(/[.,;!]+$/, "");
    const novo = atual ? `${atual}, ${chip.dataset.text}` : chip.dataset.text;
    if (novo.length > MAX_ATITUDE_LENGTH) {
      shake(chip);
      return;
    }
    atitudeInput.value = novo;
    atitudeInput.dispatchEvent(new Event("input", { bubbles: true }));
    bump(livePhrase);
  });
});

// Parallax leve na foto do foguete do topo
if (!prefersReducedMotion()) {
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const offset = Math.min(window.scrollY, 600) * 0.18;
      heroBg.style.transform = `translateY(${offset}px) scale(1.04)`;
      ticking = false;
    });
  }, { passive: true });
}

// Solta um puff no bico do foguete; perto do chão a fumaça se espalha para os lados
function spawnSmokePuff(groundY) {
  const nozzle = rocketSvg.getBoundingClientRect();
  const x = nozzle.left + nozzle.width / 2;
  const y = nozzle.top + nozzle.height * 0.78;
  if (y < -40) return;

  const nearGround = groundY - y < 80;
  const puff = document.createElement("span");
  const size = random(34, 70);
  const duration = random(1.2, 2);
  puff.className = Math.random() < 0.18 ? "smoke-puff is-hot" : "smoke-puff";
  puff.style.left = `${x + random(-8, 8)}px`;
  puff.style.top = `${y}px`;
  puff.style.width = `${size}px`;
  puff.style.height = `${size}px`;
  puff.style.setProperty("--drift", `${nearGround ? random(-240, 240) : random(-50, 50)}px`);
  puff.style.setProperty("--fall", `${nearGround ? random(-40, 30) : random(30, 110)}px`);
  puff.style.setProperty("--grow", random(2.4, 4).toFixed(2));
  puff.style.setProperty("--puff-duration", `${duration}s`);
  smokeField.appendChild(puff);
  setTimeout(() => puff.remove(), duration * 1000 + 100);
}

function spawnConfetti() {
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const piece = document.createElement("span");
    const angle = random(-Math.PI, 0);
    const force = random(90, 220);
    const duration = random(1.3, 2.1);
    piece.className = Math.random() > 0.6 ? "confetti-piece is-round" : "confetti-piece";
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    piece.style.setProperty("--x", `${Math.cos(angle) * force * 1.4}px`);
    piece.style.setProperty("--y", `${Math.sin(angle) * force}px`);
    piece.style.setProperty("--rot", `${random(-720, 720)}deg`);
    piece.style.setProperty("--duration", `${duration}s`);
    confettiField.appendChild(piece);
    setTimeout(() => piece.remove(), duration * 1000 + 100);
  }
}

async function playLaunchSequence() {
  launchOverlay.hidden = false;
  void launchOverlay.offsetWidth;
  launchOverlay.classList.add("is-active");
  await wait(450);

  launchOverlay.style.setProperty("--rocket-duration", `${ROCKET_LAUNCH_MS}ms`);
  launchOverlay.style.setProperty("--wall-duration", `${SMOKE_WALL_MS}ms`);
  const groundY = rocketSvg.getBoundingClientRect().bottom;
  rocketSvg.classList.add("is-launching");
  launchOverlay.classList.add("is-launching");
  if (navigator.vibrate) navigator.vibrate([30, 40, 60]);

  const smokeTimer = setInterval(() => spawnSmokePuff(groundY), SMOKE_INTERVAL_MS);
  await wait(ROCKET_LAUNCH_MS * 0.7);

  // A fumaça sobe e cobre a tela; por trás dela o formulário vira a tela final
  launchOverlay.classList.add("is-covering");
  await wait(SMOKE_WALL_MS * 0.6);
  clearInterval(smokeTimer);
  await wait(SMOKE_WALL_MS * 0.4);

  showFinale();
  launchOverlay.classList.remove("is-active");
  await wait(OVERLAY_FADE_MS);
  resetLaunchOverlay();
}

function showFinale() {
  pageWrapper.hidden = true;
  finale.hidden = false;
  finale.scrollTop = 0;
}

function resetLaunchOverlay() {
  launchOverlay.hidden = true;
  launchOverlay.classList.remove("is-active", "is-launching", "is-covering");
  rocketSvg.classList.remove("is-launching");
  smokeField.replaceChildren();
}

function updateCharMeter(length) {
  charCounter.textContent = `${length}/${MAX_ATITUDE_LENGTH}`;
  charCounter.classList.toggle("is-near-limit", length >= 260);
}

// Limpa erro do nome ao digitar
nomeInput.addEventListener("input", () => {
  if (nomeInput.value.trim().length > 0) {
    nomeError.textContent = "";
    nomeInput.classList.remove("is-invalid");
  }
  updateReadyState();
});

// Atualiza contador, frase ao vivo e combustível em tempo real
atitudeInput.addEventListener("input", () => {
  const length = atitudeInput.value.length;
  updateCharMeter(length);

  if (length > 0) {
    atitudeError.textContent = "";
    atitudeInput.classList.remove("is-invalid");
  }
  updateReadyState();
});

// Envia resposta para o Supabase via REST API
async function salvarNoSupabase(registro) {
  if (!SUPABASE_CONFIG.url || !SUPABASE_CONFIG.publishableKey) {
    throw new Error("Variáveis SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY não configuradas.");
  }

  const endpoint = `${SUPABASE_CONFIG.url.replace(/\/$/, "")}/rest/v1/${SUPABASE_CONFIG.table}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_CONFIG.publishableKey,
      Authorization: `Bearer ${SUPABASE_CONFIG.publishableKey}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify(registro),
  });

  if (!response.ok) {
    const detalhes = await response.text();
    throw new Error(`Supabase (${response.status}): ${detalhes}`);
  }
}

function setLoadingState(isLoading) {
  submitBtn.disabled = isLoading;
  submitBtn.classList.toggle("is-loading", isLoading);
  btnLabel.innerHTML = isLoading ? "Enviando..." : DEFAULT_BTN_LABEL;
}

// Envio do formulário
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const nome = nomeInput.value.trim();
  const atitude = atitudeInput.value.trim();

  if (!nome) {
    nomeError.textContent = "Por favor, informe seu nome ou apelido.";
    nomeInput.classList.add("is-invalid");
    shake(nomeInput);
    nomeInput.focus();
    return;
  }

  if (!atitude) {
    atitudeError.textContent = "Por favor, complete a frase com a sua atitude para 2027.";
    atitudeInput.classList.add("is-invalid");
    shake(atitudeInput);
    atitudeInput.focus();
    return;
  }

  const fraseCompleta = `Em 2027, quero contribuir para a Brabo sendo uma pessoa que ${atitude}`;
  const registro = {
    nome,
    atitude,
    frase_completa: fraseCompleta,
  };

  setLoadingState(true);
  atitudeError.textContent = "";

  try {
    await salvarNoSupabase(registro);

    // Backup local opcional no navegador
    try {
      const existing = JSON.parse(localStorage.getItem(SUPABASE_CONFIG.storageKey) || "[]");
      existing.push({ ...registro, enviadoEm: new Date().toISOString() });
      localStorage.setItem(SUPABASE_CONFIG.storageKey, JSON.stringify(existing));
    } catch {
      // Ignora falha de localStorage se estiver bloqueado
    }

    finaleNome.textContent = nome;
    finaleQuote.textContent = `“Uma pessoa que ${atitude}”`;
    setLoadingState(false);

    if (prefersReducedMotion()) {
      showFinale();
    } else {
      await playLaunchSequence();
      spawnConfetti();
    }
  } catch (err) {
    console.error("Erro ao salvar resposta:", err);
    atitudeError.textContent = "Não foi possível enviar agora. Tente novamente em instantes.";
    shake(submitBtn);
    setLoadingState(false);
  }
});

// Permite enviar outra resposta
resetBtn.addEventListener("click", () => {
  form.reset();
  updateCharMeter(0);
  nomeError.textContent = "";
  nomeInput.classList.remove("is-invalid");
  atitudeError.textContent = "";
  atitudeInput.classList.remove("is-invalid");
  resetLaunchOverlay();
  confettiField.replaceChildren();
  updateReadyState();
  finale.hidden = true;
  pageWrapper.hidden = false;
  window.scrollTo({ top: 0 });
  nomeInput.focus();
});
