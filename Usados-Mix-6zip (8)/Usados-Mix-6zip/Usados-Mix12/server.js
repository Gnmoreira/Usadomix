// ============================
//  Usado Mix - Servidor Node
// ============================

import express from "express";
import fs from "fs/promises";
import path from "path";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" })); // aceita base64 grande
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const __dirname = path.resolve();

// ============================
// Caminhos dos bancos JSON
// ============================
const DB_PATH = {
  produtos: path.join(__dirname, "db", "produtos.json"),
  usuarios: path.join(__dirname, "db", "usuarios.json"),
  categorias: path.join(__dirname, "db", "categorias.json"),
  pedidos: path.join(__dirname, "db", "pedidos.json"),
  comentarios: path.join(__dirname, "db", "comentarios.json"),
  pontos: path.join(__dirname, "db", "pontos.json"),
  doacoes: path.join(__dirname, "db", "doacoes.json")
};

// ============================
// Funções auxiliares
// ============================
async function readDB(type) {
  try {
    const data = await fs.readFile(DB_PATH[type], "utf8");
    return JSON.parse(data || "[]");
  } catch (err) {
    console.error(`⚠️ Erro ao ler o banco ${type}:`, err.message);
    return [];
  }
}

async function writeDB(type, data) {
  try {
    await fs.writeFile(DB_PATH[type], JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(`⚠️ Erro ao escrever no banco ${type}:`, err.message);
  }
}

// ============================
// Rotas: PRODUTOS (com trava por usuário)
// ============================

// LISTAR todos os produtos
app.get("/api/produtos", async (req, res) => {
  const produtos = await readDB("produtos");
  res.json(produtos);
});

// CRIAR produto
app.post("/api/produtos", async (req, res) => {
  const produtos = await readDB("produtos");

  const novo = {
    id: Date.now(),
    nome: req.body.nome || "",
    preco: req.body.preco || "",
    descricao: req.body.descricao || "",
    categoria: req.body.categoria || "",
    imagem: req.body.imagem || "",
    userId: req.body.userId    // <<< DONO DO PRODUTO
  };

  produtos.push(novo);
  await writeDB("produtos", produtos);

  res.json(novo);
});

// EDITAR produto
app.put("/api/produtos/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.body.userId; // quem está tentando editar

  let produtos = await readDB("produtos");
  const index = produtos.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Produto não encontrado" });
  }

  const produto = produtos[index];

  // trava: só o dono pode editar (se tiver userId salvo)
  if (produto.userId && produto.userId !== userId) {
    return res.status(403).json({ message: "Você não pode editar produtos de outro usuário." });
  }

  // mantém userId antigo
  produtos[index] = {
    ...produto,
    nome: req.body.nome ?? produto.nome,
    preco: req.body.preco ?? produto.preco,
    descricao: req.body.descricao ?? produto.descricao,
    categoria: req.body.categoria ?? produto.categoria,
    imagem: req.body.imagem || produto.imagem,
    userId: produto.userId || userId
  };

  await writeDB("produtos", produtos);

  res.json(produtos[index]);
});

// EXCLUIR produto
app.delete("/api/produtos/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.query.userId; // vem de ?userId= no front

  let produtos = await readDB("produtos");
  const produto = produtos.find(p => p.id === id);

  if (!produto) {
    return res.status(404).json({ message: "Produto não encontrado" });
  }

  // trava: só o dono pode excluir (se tiver userId salvo)
  if (produto.userId && String(produto.userId) !== String(userId)) {
    return res.status(403).json({ message: "Você não pode excluir produtos de outro usuário." });
  }

  produtos = produtos.filter(p => p.id !== id);
  await writeDB("produtos", produtos);

  res.json({ message: "Produto excluído com sucesso" });
});

// ============================
// Rotas: USUÁRIOS  (MANTIDO DO COMPLETO)
// ============================
app.get("/api/usuarios", async (req, res) => {
  res.json(await readDB("usuarios"));
});

app.post("/api/usuarios", async (req, res) => {
  const usuarios = await readDB("usuarios");

  const novo = { id: Date.now(), ...req.body };
  usuarios.push(novo);

  await writeDB("usuarios", usuarios);
  res.json(novo);
});

app.post("/api/login", async (req, res) => {
  const { email, senha } = req.body;
  const usuarios = await readDB("usuarios");

  const user = usuarios.find(u => u.email === email && u.senha === senha);

  if (!user) return res.status(401).json({ success: false, message: "Usuário ou senha inválidos" });

  res.json({ success: true, usuario: user });
});

app.delete("/api/usuarios/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  let usuarios = await readDB("usuarios");

  usuarios = usuarios.filter(u => u.id !== id);
  await writeDB("usuarios", usuarios);

  res.json({ message: "Usuário excluído com sucesso" });
});

// ============================
// Rotas: CATEGORIAS  (MANTIDO)
// ============================
app.get("/api/categorias", async (req, res) => {
  res.json(await readDB("categorias"));
});

app.post("/api/categorias", async (req, res) => {
  const categorias = await readDB("categorias");
  const nova = { id: Date.now(), ...req.body };

  categorias.push(nova);
  await writeDB("categorias", categorias);

  res.json(nova);
});

app.put("/api/categorias/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  let categorias = await readDB("categorias");

  const index = categorias.findIndex(c => c.id === id);
  if (index === -1) return res.status(404).json({ message: "Categoria não encontrada" });

  categorias[index] = { ...categorias[index], ...req.body };
  await writeDB("categorias", categorias);

  res.json(categorias[index]);
});

app.delete("/api/categorias/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  let categorias = await readDB("categorias");

  categorias = categorias.filter(c => c.id !== id);
  await writeDB("categorias", categorias);

  res.json({ message: "Categoria excluída com sucesso" });
});

// ============================
// Rotas: PEDIDOS  (ATUALIZADO)
// ============================
app.get("/api/pedidos", async (req, res) => {
  res.json(await readDB("pedidos"));
});

// cria pedido já com usuarioId
app.post("/api/pedidos", async (req, res) => {
  const pedidos = await readDB("pedidos");

  const novo = {
    id: Date.now(),
    usuarioId: req.body.usuarioId,
    ...req.body
  };

  pedidos.push(novo);
  await writeDB("pedidos", pedidos);

  res.json(novo);
});

// atualiza pedido só se usuarioId bater
app.put("/api/pedidos/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  let pedidos = await readDB("pedidos");

  const index = pedidos.findIndex(p => p.id === id);
  if (index === -1)
    return res.status(404).json({ message: "Pedido não encontrado" });

  if (pedidos[index].usuarioId !== req.body.usuarioId) {
    return res.status(403).json({ message: "Você não pode editar pedidos de outro usuário" });
  }

  pedidos[index] = { ...pedidos[index], ...req.body };
  await writeDB("pedidos", pedidos);

  res.json(pedidos[index]);
});

// exclui pedido só se usuarioId bater
app.delete("/api/pedidos/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const usuarioId = parseInt(req.query.usuarioId);

  let pedidos = await readDB("pedidos");
  const pedido = pedidos.find(p => p.id === id);

  if (!pedido)
    return res.status(404).json({ message: "Pedido não encontrado" });

  if (pedido.usuarioId !== usuarioId) {
    return res.status(403).json({ message: "Você só pode excluir seus próprios pedidos" });
  }

  pedidos = pedidos.filter(p => p.id !== id);
  await writeDB("pedidos", pedidos);

  res.json({ message: "Pedido excluído com sucesso" });
});

// ============================
// Rotas: COMENTÁRIOS (COM CONTROLE DE USUÁRIO)
// ============================
app.get("/api/comentarios", async (req, res) => {
  res.json(await readDB("comentarios"));
});

app.post("/api/comentarios", async (req, res) => {
  const comentarios = await readDB("comentarios");

  const novo = { 
    id: Date.now(), 
    userId: req.body.userId,  // <<< DONO DO COMENTÁRIO
    ...req.body 
  };
  comentarios.push(novo);

  await writeDB("comentarios", comentarios);
  res.json(novo);
});

app.put("/api/comentarios/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.body.userId;

  let comentarios = await readDB("comentarios");

  const index = comentarios.findIndex(c => c.id === id);
  if (index === -1) return res.status(404).json({ message: "Comentário não encontrado" });

  const comentario = comentarios[index];

  // trava: só o dono pode editar
  if (comentario.userId && comentario.userId !== userId) {
    return res.status(403).json({ message: "Você não pode editar comentários de outro usuário." });
  }

  comentarios[index] = { 
    ...comentario, 
    ...req.body,
    userId: comentario.userId || userId  // mantém userId original
  };
  await writeDB("comentarios", comentarios);

  res.json(comentarios[index]);
});

app.delete("/api/comentarios/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.query.userId;

  let comentarios = await readDB("comentarios");
  const comentario = comentarios.find(c => c.id === id);

  if (!comentario) {
    return res.status(404).json({ message: "Comentário não encontrado" });
  }

  // trava: só o dono pode excluir
  if (comentario.userId && String(comentario.userId) !== String(userId)) {
    return res.status(403).json({ message: "Você não pode excluir comentários de outro usuário." });
  }

  comentarios = comentarios.filter(c => c.id !== id);
  await writeDB("comentarios", comentarios);

  res.json({ message: "Comentário excluído com sucesso" });
});

// ============================
// Rotas: PONTOS DE ENTREGA (COM CONTROLE DE USUÁRIO)
// ============================
app.get("/api/pontos", async (req, res) => {
  res.json(await readDB("pontos"));
});

app.post("/api/pontos", async (req, res) => {
  const pontos = await readDB("pontos");

  const novo = { 
    id: Date.now(), 
    userId: req.body.userId,  // <<< DONO DO PONTO
    ...req.body 
  };
  pontos.push(novo);

  await writeDB("pontos", pontos);
  res.json(novo);
});

app.put("/api/pontos/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.body.userId;

  let pontos = await readDB("pontos");

  const index = pontos.findIndex(p => p.id === id);
  if (index === -1) return res.status(404).json({ message: "Ponto não encontrado" });

  const ponto = pontos[index];

  // trava: só o dono pode editar
  if (ponto.userId && ponto.userId !== userId) {
    return res.status(403).json({ message: "Você não pode editar pontos de outro usuário." });
  }

  pontos[index] = { 
    ...ponto, 
    ...req.body,
    userId: ponto.userId || userId  // mantém userId original
  };
  await writeDB("pontos", pontos);

  res.json(pontos[index]);
});

app.delete("/api/pontos/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.query.userId;

  let pontos = await readDB("pontos");
  const ponto = pontos.find(p => p.id === id);

  if (!ponto) {
    return res.status(404).json({ message: "Ponto não encontrado" });
  }

  // trava: só o dono pode excluir
  if (ponto.userId && String(ponto.userId) !== String(userId)) {
    return res.status(403).json({ message: "Você não pode excluir pontos de outro usuário." });
  }

  pontos = pontos.filter(p => p.id !== id);
  await writeDB("pontos", pontos);

  res.json({ message: "Ponto excluído com sucesso" });
});

// ============================
// Rotas: DOAÇÕES (COM CONTROLE DE USUÁRIO)
// ============================
app.get("/api/doacoes", async (req, res) => {
  res.json(await readDB("doacoes"));
});

app.post("/api/doacoes", async (req, res) => {
  const doacoes = await readDB("doacoes");

  const nova = {
    id: Date.now(),
    userId: req.body.userId,  // <<< DONO DA DOAÇÃO
    nome: req.body.nome,
    categoria: req.body.categoria,
    descricao: req.body.descricao,
    pontoEntrega: req.body.pontoEntrega,
    imagem: req.body.imagem
  };

  doacoes.push(nova);
  await writeDB("doacoes", doacoes);

  res.json(nova);
});

app.put("/api/doacoes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.body.userId;

  let doacoes = await readDB("doacoes");

  const index = doacoes.findIndex(d => d.id === id);
  if (index === -1) return res.status(404).json({ message: "Doação não encontrada" });

  const doacao = doacoes[index];

  // trava: só o dono pode editar
  if (doacao.userId && doacao.userId !== userId) {
    return res.status(403).json({ message: "Você não pode editar doações de outro usuário." });
  }

  doacoes[index] = { 
    ...doacao, 
    ...req.body,
    userId: doacao.userId || userId  // mantém userId original
  };
  await writeDB("doacoes", doacoes);

  res.json(doacoes[index]);
});

app.delete("/api/doacoes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const userId = req.query.userId;

  let doacoes = await readDB("doacoes");
  const doacao = doacoes.find(d => d.id === id);

  if (!doacao) {
    return res.status(404).json({ message: "Doação não encontrada" });
  }

  // trava: só o dono pode excluir
  if (doacao.userId && String(doacao.userId) !== String(userId)) {
    return res.status(403).json({ message: "Você não pode excluir doações de outro usuário." });
  }

  doacoes = doacoes.filter(d => d.id !== id);
  await writeDB("doacoes", doacoes);

  res.json({ message: "Doação excluída com sucesso" });
});

// ============================
// SERVIDOR
// ============================
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Servidor rodando na porta " + PORT);
});