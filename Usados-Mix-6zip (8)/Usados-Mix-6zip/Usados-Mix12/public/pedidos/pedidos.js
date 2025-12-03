// ================================
// Usado Mix - Pedidos
// ================================

const usuarioLogado = JSON.parse(localStorage.getItem("usuarioLogado"));
if (!usuarioLogado) {
    window.location.href = "/index.html";
}

let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
let editandoID = null;

// ================================
// Carregar pontos (só do usuário logado)
// ================================
async function carregarPontos() {
    const select = document.getElementById("selectPonto");

    try {
        const res = await fetch(`/api/pontos?userId=${usuarioLogado.id}`);
        const pontos = await res.json();

        if (!pontos.length) {
            select.innerHTML = `<option value="">Você não tem pontos cadastrados</option>`;
            return;
        }

        select.innerHTML = `
            <option value="">Selecione o ponto...</option>
            ${pontos.map(p => `<option value="${p.nome}">${p.nome}</option>`).join("")}
        `;
    } catch (e) {
        console.error(e);
        select.innerHTML = `<option value="">Erro ao carregar pontos</option>`;
    }
}

// ================================
// Renderizar carrinho
// ================================
function renderCarrinho() {
    const lista = document.getElementById("listaCarrinho");

    if (!carrinho.length) {
        lista.innerHTML = "Seu carrinho está vazio.";
        atualizarResumo();
        return;
    }

    lista.innerHTML = "";

    carrinho.forEach((item, index) => {
        lista.innerHTML += `
            <div class="item-carrinho">
                <img src="${item.imagem || '/img/placeholder.png'}" class="thumb">
                <div>
                    <strong>${item.nome}</strong><br>
                    R$ ${Number(item.preco).toFixed(2)}
                </div>
                <button class="btn-del" onclick="removerItem(${index})">Remover</button>
            </div>
        `;
    });

    atualizarResumo();
}

function removerItem(i) {
    carrinho.splice(i, 1);
    localStorage.setItem("carrinho", JSON.stringify(carrinho));
    renderCarrinho();
}

// ================================
// Resumo
// ================================
function atualizarResumo() {
    const subtotal = carrinho.reduce((s, i) => s + Number(i.preco), 0);
    const taxa = 5;

    document.getElementById("qtdItens").innerText = carrinho.length;
    document.getElementById("subtotal").innerText = subtotal.toFixed(2);
    document.getElementById("taxa").innerText = taxa.toFixed(2);
    document.getElementById("total").innerText = (subtotal + taxa).toFixed(2);
}

// ================================
// Finalizar pedido
// ================================
document.getElementById("btnFinalizar").addEventListener("click", async () => {
    if (!carrinho.length) {
        alert("Seu carrinho está vazio.");
        return;
    }

    const selectPonto = document.getElementById("selectPonto");
    const ponto = selectPonto.value;

    if (!ponto) {
        alert("Selecione um ponto de entrega.");
        return;
    }

    const total = document.getElementById("total").innerText;

    const pedido = {
        userId: usuarioLogado.id,
        usuarioId: usuarioLogado.id,
        nome: `Pedido de ${usuarioLogado.nome || "usuário"}`,
        ponto,
        total,
        data: new Date().toLocaleString("pt-BR"),
        itens: carrinho
    };

    try {
        let response;
        if (editandoID) {
            response = await fetch(`/api/pedidos/${editandoID}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(pedido)
            });

            if (!response.ok) {
                const erro = await response.text();
                throw new Error(erro);
            }

            alert("Pedido atualizado com sucesso!");
            editandoID = null;
        } else {
            response = await fetch(`/api/pedidos`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(pedido)
            });

            if (!response.ok) {
                const erro = await response.text();
                throw new Error(erro);
            }

            alert("Pedido salvo com sucesso!");
        }

        carrinho = [];
        localStorage.removeItem("carrinho");
        renderCarrinho();
        carregarPedidosSalvos();
    } catch (e) {
        console.error(e);
        alert("Erro ao salvar pedido.");
    }
});

// ================================
// Carregar pedidos salvos (só do usuário)
// ================================
async function carregarPedidosSalvos() {
    const tbody = document.getElementById("tabelaPedidos");

    try {
        const res = await fetch(`/api/pedidos?userId=${usuarioLogado.id}`);
        const pedidos = await res.json();

        tbody.innerHTML = "";

        if (!pedidos.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;">Nenhum pedido salvo.</td>
                </tr>
            `;
            return;
        }

        pedidos.forEach(p => {
            tbody.innerHTML += `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.nome}</td>
                    <td>${p.ponto || p.pontoEntrega || ""}</td>
                    <td>R$ ${p.total}</td>
                    <td>${p.data || ""}</td>
                    <td>
                        <button class="btn-edit" onclick="editarPedido(${p.id})">Editar</button>
                        <button class="btn-del" onclick="excluirPedido(${p.id})">Excluir</button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        console.error(e);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">Erro ao carregar pedidos.</td>
            </tr>
        `;
    }
}

// ================================
// Editar pedido
// ================================
async function editarPedido(id) {
    try {
        const res = await fetch(`/api/pedidos?userId=${usuarioLogado.id}`);
        const pedidos = await res.json();
        const pedido = pedidos.find(p => p.id === id);

        if (!pedido) return alert("Pedido não encontrado.");

        editandoID = id;

        carrinho = pedido.itens || [];
        localStorage.setItem("carrinho", JSON.stringify(carrinho));
        renderCarrinho();

        document.getElementById("selectPonto").value = pedido.ponto || "";

        alert("Agora você pode editar este pedido e clicar em Finalizar para salvar.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
        console.error(e);
        alert("Erro ao carregar pedido para edição.");
    }
}

// ================================
// Excluir pedido
// ================================
async function excluirPedido(id) {
    if (!confirm("Deseja excluir este pedido?")) return;

    try {
        await fetch(`/api/pedidos/${id}?userId=${usuarioLogado.id}`, {
            method: "DELETE"
        });
        carregarPedidosSalvos();
    } catch (e) {
        console.error(e);
        alert("Erro ao excluir pedido.");
    }
}

// ================================
// Inicialização
// ================================
carregarPontos();
renderCarrinho();
carregarPedidosSalvos();