// ===================================
// DOAÇÕES COM CONTROLE DE USUÁRIO
// ===================================

// Usuário logado
const usuarioLogado = JSON.parse(localStorage.getItem("usuarioLogado"));
if (!usuarioLogado) {
    alert("Você precisa fazer login!");
    window.location.href = "/auth/login.html";
}

let editandoID = null;
let imagemAtual = "";

const lista = document.getElementById("listaDoacoes");
const form = document.getElementById("formDoacao");

const idEdicao = document.getElementById("doacaoId");
const nome = document.getElementById("nome");
const categoria = document.getElementById("categoria");
const descricao = document.getElementById("descricao");
const pontoEntrega = document.getElementById("pontoEntrega");
const imagem = document.getElementById("imagem");

// ===================================
// Converter arquivo → Base64
// ===================================
function fileToBase64(file) {
    return new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
    });
}

// ===================================
// Carregar selects de categorias e pontos
// ===================================
async function carregarSelects() {
    const categoriasBD = await fetch("/api/categorias").then(r => r.json());
    const pontosBD = await fetch("/api/pontos").then(r => r.json());

    // Carregar todas as categorias
    categoria.innerHTML =
        `<option value="">Selecione...</option>` +
        categoriasBD.map(c => `<option value="${c.nome}">${c.nome}</option>`).join("");

    // FILTRAR: apenas pontos do usuário logado
    const meusPontos = pontosBD.filter(p => p.userId === usuarioLogado.id);

    pontoEntrega.innerHTML = `<option value="">Selecione...</option>`;

    if (meusPontos.length === 0) {
        pontoEntrega.innerHTML += `<option value="" disabled>Você não tem pontos cadastrados</option>`;
    } else {
        meusPontos.forEach(p => {
            pontoEntrega.innerHTML += `<option value="${p.nome}">${p.nome}</option>`;
        });
    }
}

// ===================================
// Carregar lista de doações
// ===================================
async function carregarDoacoes() {
    const doacoes = await fetch("/api/doacoes").then(r => r.json());

    // Filtra apenas as doações do usuário logado
    const minhasDoacoes = doacoes.filter(d => 
        String(d.userId) === String(usuarioLogado.id)
    );

    lista.innerHTML = "";

    if (minhasDoacoes.length === 0) {
        lista.innerHTML = `
            <div class="card" style="text-align:center; padding:20px;">
                <p>Você ainda não cadastrou nenhuma doação.</p>
            </div>
        `;
        return;
    }

    minhasDoacoes.forEach(d => {
        lista.innerHTML += `
            <div class="card">
                <img src="${d.imagem || '/images/Donation.jpg'}"
                     alt="${d.nome}" style="height:180px; object-fit:cover;">

                <h3>${d.nome}</h3>

                <p><strong>Descrição:</strong> ${d.descricao || 'Sem descrição'}</p>

                <p><strong>Categoria:</strong> ${d.categoria}</p>
                <p><strong>Ponto:</strong> ${d.pontoEntrega}</p>

                <button onclick="editar(${d.id})" class="btn-edit">Editar</button>
                <button onclick="excluir(${d.id})" class="btn-del">Excluir</button>
            </div>
        `;
    });
}

// ===================================
// EDITAR doação
// ===================================
async function editar(id) {
    const doacoes = await fetch("/api/doacoes").then(r => r.json());
    const item = doacoes.find(d => d.id === id);

    // Verifica se é o dono
    if (item.userId && item.userId !== usuarioLogado.id) {
        return alert("Você só pode editar suas próprias doações.");
    }

    editandoID = id;

    idEdicao.value = item.id;
    nome.value = item.nome;
    categoria.value = item.categoria;
    descricao.value = item.descricao;
    pontoEntrega.value = item.pontoEntrega;

    imagemAtual = item.imagem; // mantém imagem existente

    alert("Agora você pode editar a doação selecionada.");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// ===================================
// EXCLUIR
// ===================================
async function excluir(id) {
    if (!confirm("Excluir esta doação?")) return;

    const resp = await fetch(`/api/doacoes/${id}?userId=${usuarioLogado.id}`, { 
        method: "DELETE" 
    });

    const texto = await resp.text();

    if (!resp.ok) {
        alert("Erro: " + texto);
        return;
    }

    carregarDoacoes();
}

// ===================================
// SALVAR (POST ou PUT)
// ===================================
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    let imgBase64 = imagemAtual;

    if (imagem.files.length > 0) {
        imgBase64 = await fileToBase64(imagem.files[0]);
    }

    const doacao = {
        nome: nome.value,
        categoria: categoria.value,
        descricao: descricao.value,
        pontoEntrega: pontoEntrega.value,
        imagem: imgBase64,
        userId: usuarioLogado.id  // <<< DONO DA DOAÇÃO
    };

    if (editandoID) {
        await fetch(`/api/doacoes/${editandoID}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(doacao)
        });

        alert("Doação atualizada com sucesso!");
        editandoID = null;

    } else {
        await fetch(`/api/doacoes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(doacao)
        });

        alert("Doação cadastrada com sucesso!");
    }

    form.reset();
    imagemAtual = "";
    idEdicao.value = "";
    carregarDoacoes();
});

// ===================================
carregarSelects().then(() => carregarDoacoes());