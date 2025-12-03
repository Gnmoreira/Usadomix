// ======================================
// COMENTÁRIOS COM CONTROLE DE USUÁRIO
// ======================================

// Usuário logado
const usuarioLogado = JSON.parse(localStorage.getItem("usuarioLogado"));
if (!usuarioLogado) {
    alert("Você precisa fazer login!");
    window.location.href = "/auth/login.html";
}

// ======================================
// Carregar pedidos para o SELECT
// ======================================
async function carregarPedidos() {
    const res = await fetch("/api/pedidos");
    const pedidos = await res.json();

    const select = document.getElementById("selectPedido");
    select.innerHTML = `<option value="">Selecione...</option>`;

    // FILTRAR: apenas pedidos do usuário logado
    const meusPedidos = pedidos.filter(p => p.userId === usuarioLogado.id);

    meusPedidos.forEach(p => {
        select.innerHTML += `
            <option value="${p.id}">
                ${p.nome} - ${p.data}
            </option>`;
    });
}


// ======================================
// SISTEMA DE ESTRELAS
// ======================================
let avaliacao = 0;

function setStarRating(n) {
    avaliacao = n;
    const stars = document.querySelectorAll(".star");

    stars.forEach((s, i) => {
        s.style.color = i < n ? "#ffb400" : "#ccc";
    });
}

// ======================================
// SALVAR OU EDITAR COMENTÁRIO
// ======================================
let editandoID = null;

async function salvarComentario() {
    const pedido = document.getElementById("selectPedido").value;
    const texto = document.getElementById("comentario").value;

    if (!pedido || avaliacao === 0 || texto.trim() === "") {
        return alert("Preencha tudo antes de enviar.");
    }

    const objeto = {
        pedidoId: pedido,

        avaliacao,
        texto,
        data: new Date().toLocaleDateString(),
        userId: usuarioLogado.id  // <<< DONO DO COMENTÁRIO
    };

    // EDITAR
    if (editandoID !== null) {
        await fetch(`/api/comentarios/${editandoID}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(objeto)
        });

        alert("Comentário atualizado!");
        editandoID = null;
    }
    // NOVO
    else {
        objeto.id = Date.now();
        await fetch("/api/comentarios", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(objeto)
        });

        alert("Comentário enviado!");
    }

    document.getElementById("comentario").value = "";
    avaliacao = 0;
    setStarRating(0);

    carregarComentarios();
}

// ======================================
// EXCLUIR
// ======================================
async function excluirComentario(id) {
    if (!confirm("Tem certeza que deseja excluir?")) return;

    const resp = await fetch(`/api/comentarios/${id}?userId=${usuarioLogado.id}`, { 
        method: "DELETE" 
    });

    const texto = await resp.text();

    if (!resp.ok) {
        alert("Erro: " + texto);
        return;
    }

    carregarComentarios();
}

// ======================================
// EDITAR
// ======================================
async function editarComentario(id) {
    const res = await fetch("/api/comentarios");
    const comentarios = await res.json();
    const c = comentarios.find(x => x.id == id);

    // Verifica se é o dono
    if (c.userId && c.userId !== usuarioLogado.id) {
        return alert("Você só pode editar seus próprios comentários.");
    }

    editandoID = id;

    document.getElementById("selectPedido").value = c.pedidoId;

    document.getElementById("comentario").value = c.texto;

    setStarRating(c.avaliacao);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// ======================================
// LISTAR COMENTÁRIOS
// ======================================
async function carregarComentarios() {
    const res = await fetch("/api/comentarios");
    const comentarios = await res.json();

    const lista = document.getElementById("listaComentarios");
    lista.innerHTML = "";

    comentarios.reverse().forEach(c => {
        const ehMeu = String(c.userId) === String(usuarioLogado.id);

        lista.innerHTML += `
        <div class="card" style="padding:12px; margin-bottom:10px;">
            <p><strong>Pedido:</strong> ${c.pedidoId}</p>

            <p><strong>Avaliação:</strong> ${"★".repeat(c.avaliacao)}</p>
            <p>${c.texto}</p>
            <small>${c.data}</small>

            ${ehMeu ? `
                <div style="margin-top:10px;">
                    <button class="btn-edit" onclick="editarComentario(${c.id})">Editar</button>
                    <button class="btn-delete" onclick="excluirComentario(${c.id})">Excluir</button>
                </div>
            ` : `
                <p style="color:#777; margin-top:10px;">(Comentário de outro usuário)</p>
            `}
        </div>`;
    });
}


// Inicialização
carregarPedidos();

carregarComentarios();

document.getElementById("btnEnviar").addEventListener("click", salvarComentario);