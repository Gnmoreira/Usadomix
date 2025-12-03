// ================================
// PRODUTOS.JS 100% FUNCIONANDO COM userId
// ================================

const lista = document.getElementById("listaProdutos");
const form = document.getElementById("formProduto");

const nome = document.getElementById("nome");
const preco = document.getElementById("preco");
const descricao = document.getElementById("descricao");
const categoria = document.getElementById("categoria");
const imagem = document.getElementById("imagem");

let editandoID = null;
let imagemAtual = "";

// usuário logado
const usuario = JSON.parse(localStorage.getItem("usuarioLogado"));
if (!usuario) {
    alert("Você precisa fazer login!");
    window.location.href = "/auth/login.html";
}


// ===============================
// Converter imagem em Base64
// ===============================
function fileToBase64(file) {
    return new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
    });
}

// ===============================
// Carregar categorias
// ===============================
async function carregarCategorias() {
    const categorias = await fetch("/api/categorias").then(r => r.json());

    categoria.innerHTML =
        `<option value="">Selecione a categoria</option>` +
        categorias.map(c => `<option value="${c.nome}">${c.nome}</option>`).join("");
}

// ===============================
// Carregar produtos
// ===============================
async function carregarProdutos() {
    const produtos = await fetch("/api/produtos").then(r => r.json());
    lista.innerHTML = "";

    produtos.forEach(p => {
        const ehMeu = String(p.userId) === String(usuario.id);

        lista.innerHTML += `
            <div class="produto-card">
                <img src="${p.imagem}" class="produto-img">

                <h3>${p.nome}</h3>
                <p>${p.descricao}</p>
                <p><strong>Preço:</strong> R$ ${p.preco}</p>
                <p><strong>Categoria:</strong> ${p.categoria}</p>

                ${ehMeu ? `
                    <button class="btn-edit" onclick="editar(${p.id})">Editar</button>
                    <button class="btn-del" onclick="excluir(${p.id})">Excluir</button>
                ` : `
                    <p style="color:#777">(Produto de outro usuário)</p>
                `}
            </div>
        `;
    });
}

// ===============================
// Editar
// ===============================
async function editar(id) {
    const produtos = await fetch("/api/produtos").then(r => r.json());
    const item = produtos.find(p => p.id === id);

    editandoID = id;

    nome.value = item.nome;
    preco.value = item.preco;
    descricao.value = item.descricao;
    categoria.value = item.categoria;
    imagemAtual = item.imagem;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// ===============================
// Excluir
// ===============================
async function excluir(id) {
    const confirmar = confirm("Excluir este produto?");
    if (!confirmar) return;

    const resp = await fetch(`/api/produtos/${id}?userId=${usuario.id}`, {
        method: "DELETE"
    });

    const texto = await resp.text();
    console.log("Resposta:", texto);

    if (!resp.ok) {
        alert("Erro: " + texto);
        return;
    }

    carregarProdutos();
}

// ===============================
// Salvar
// ===============================
form.addEventListener("submit", async e => {
    e.preventDefault();

    let imgBase64 = imagemAtual;
    if (imagem.files.length > 0) {
        imgBase64 = await fileToBase64(imagem.files[0]);
    }

    const produto = {
        nome: nome.value,
        preco: preco.value,
        descricao: descricao.value,
        categoria: categoria.value,
        userId: usuario.id,
        imagem: imgBase64,
        
    };

    if (editandoID) {
        await fetch(`/api/produtos/${editandoID}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(produto)
        });
        editandoID = null;
    } else {
        await fetch(`/api/produtos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(produto)
        });
    }

    form.reset();
    imagemAtual = "";
    carregarProdutos();
});

// Inicializa
carregarCategorias();
carregarProdutos();
