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
const charProgressFill = document.getElementById("charProgressFill");
const atitudeError = document.getElementById("atitudeError");
const submitBtn = document.getElementById("submitBtn");
const btnLabel = submitBtn.querySelector(".btn-label");
const successState = document.getElementById("successState");
const previewAuthor = document.getElementById("previewAuthor");
const previewQuote = document.getElementById("previewQuote");
const resetBtn = document.getElementById("resetBtn");

const DEFAULT_BTN_LABEL = btnLabel.innerHTML;

function updateCharMeter(length) {
  charCounter.textContent = `${length}/${MAX_ATITUDE_LENGTH}`;
  const percent = Math.min(100, (length / MAX_ATITUDE_LENGTH) * 100);
  charProgressFill.style.width = `${percent}%`;
  charProgressFill.classList.toggle("is-near-limit", length >= 260);
}

// Limpa erro do nome ao digitar
nomeInput.addEventListener("input", () => {
  if (nomeInput.value.trim().length > 0) {
    nomeError.textContent = "";
    nomeInput.classList.remove("is-invalid");
  }
});

// Atualiza contador e barra de progresso em tempo real
atitudeInput.addEventListener("input", () => {
  const length = atitudeInput.value.length;
  updateCharMeter(length);

  if (length > 0) {
    atitudeError.textContent = "";
    atitudeInput.classList.remove("is-invalid");
  }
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
    nomeInput.focus();
    return;
  }

  if (!atitude) {
    atitudeError.textContent = "Por favor, complete a frase com a sua atitude para 2027.";
    atitudeInput.classList.add("is-invalid");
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

    previewAuthor.textContent = nome;
    previewQuote.textContent = `“${fraseCompleta}”`;
    form.hidden = true;
    successState.hidden = false;
    successState.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    console.error("Erro ao salvar resposta:", err);
    atitudeError.textContent = "Não foi possível enviar agora. Tente novamente em instantes.";
  } finally {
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
  successState.hidden = true;
  form.hidden = false;
  nomeInput.focus();
});
