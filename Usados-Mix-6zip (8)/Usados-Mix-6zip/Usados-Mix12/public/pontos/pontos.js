// ================================
// PONTOS COM CONTROLE DE USUÁRIO
// ================================

// Usuário logado
const usuarioLogado = JSON.parse(localStorage.getItem("usuarioLogado"));
if (!usuarioLogado) {
    alert("Você precisa fazer login!");
    window.location.href = "/auth/login.html";
}


const apiPontos = "/api/pontos";
const lista = document.getElementById("lista-pontos");
const form = document.getElementById("form-ponto");

let editandoID = null;

// ================================
// Função: carregar lista de pontos
// ================================
async function carregarPontos() {
  const res = await fetch(apiPontos);
  const pontos = await res.json();

  // Filtra apenas os pontos do usuário logado
  const meusPontos = pontos.filter(p => 
    String(p.userId) === String(usuarioLogado.id)
  );

  lista.innerHTML = "";

  if (meusPontos.length === 0) {
    lista.innerHTML = `
      <div class="card" style="text-align:center; padding:20px;">
        <p>Você ainda não cadastrou nenhum ponto de entrega.</p>
      </div>
    `;
    return;
  }

  meusPontos.forEach(p => {
    const div = document.createElement("div");
    div.classList.add("card");

    div.innerHTML = `
      <h3>${p.nome}</h3>
      <p><strong>Endereço:</strong> ${p.endereco}, ${p.bairro}</p>
      <p><strong>Cidade:</strong> ${p.cidade} - ${p.estado}</p>
      <p><strong>Telefone:</strong> ${p.telefone || "-"}</p>
      <p><strong>Horário:</strong> ${p.horario || "-"}</p>

      <button onclick="editar(${p.id})" style="background:#0984e3;margin-right:6px">Editar</button>
      <button onclick="excluir(${p.id})">Excluir</button>
    `;

    lista.appendChild(div);
  });
}

// =======================================
// Função: buscar endereço pelo CEP (ViaCEP)
// =======================================
async function buscarCEP(cep) {
  if (!cep || cep.length < 8) return;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await res.json();
    if (data.erro) {
      alert("CEP não encontrado!");
      return;
    }

    document.getElementById("endereco").value = data.logradouro || "";
    document.getElementById("bairro").value = data.bairro || "";
    document.getElementById("cidade").value = data.localidade || "";
    document.getElementById("estado").value = data.uf || "";

  } catch (err) {
    console.error("Erro ao buscar CEP:", err);
    alert("Erro ao consultar o CEP.");
  }
}

document.getElementById("cep").addEventListener("blur", (e) => {
  const cep = e.target.value.replace(/\D/g, "");
  buscarCEP(cep);
});

// ================================
// Função: ENVIAR FORMULÁRIO
// (cadastra ou edita)
// ================================
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const ponto = {
    nome: document.getElementById("nome").value,
    endereco: document.getElementById("endereco").value,
    bairro: document.getElementById("bairro").value,
    cidade: document.getElementById("cidade").value,
    estado: document.getElementById("estado").value,
    telefone: document.getElementById("telefone").value,
    horario: document.getElementById("horario").value,
    userId: usuarioLogado.id  // <<< DONO DO PONTO
  };

  // MODO EDIÇÃO
  if (editandoID) {
    await fetch(`${apiPontos}/${editandoID}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ponto)
    });

    editandoID = null;
    form.querySelector("button").textContent = "Cadastrar Ponto";

  } else {
    // MODO CADASTRO
    ponto.id = Date.now();
    await fetch(apiPontos, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ponto)
    });
  }

  form.reset();
  carregarPontos();
});

// ================================
// Função: editar
// ================================
async function editar(id) {
  const res = await fetch(apiPontos);
  const pontos = await res.json();
  const p = pontos.find(p => p.id === id);

  // Verifica se é o dono
  if (p.userId && p.userId !== usuarioLogado.id) {
    return alert("Você só pode editar seus próprios pontos.");
  }

  document.getElementById("nome").value = p.nome;
  document.getElementById("cep").value = "";
  document.getElementById("endereco").value = p.endereco;
  document.getElementById("bairro").value = p.bairro;
  document.getElementById("cidade").value = p.cidade;
  document.getElementById("estado").value = p.estado;
  document.getElementById("telefone").value = p.telefone;
  document.getElementById("horario").value = p.horario;

  editandoID = id;
  form.querySelector("button").textContent = "Salvar Alterações";

  alert("Você está editando este ponto.");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ================================
// Função: excluir ponto
// ================================
async function excluir(id) {
  if (!confirm("Deseja excluir este ponto?")) return;

  const resp = await fetch(`${apiPontos}/${id}?userId=${usuarioLogado.id}`, { 
    method: "DELETE" 
  });

  const texto = await resp.text();

  if (!resp.ok) {
    alert("Erro: " + texto);
    return;
  }

  carregarPontos();
}

// Máscaras
$(document).ready(() => {
  $("#cep").mask("00000-000");
  $("#telefone").mask("(00) 00000-0000");
});

carregarPontos();