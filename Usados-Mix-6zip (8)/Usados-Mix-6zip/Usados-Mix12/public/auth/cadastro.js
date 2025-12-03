document.getElementById("formCadastro").addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.getElementById("nome").value;
    const email = document.getElementById("email").value;
    const senha = document.getElementById("senha").value;

    const usuario = { nome, email, senha };

    const res = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(usuario)
    });

    if (!res.ok) {
        alert("Erro ao cadastrar!");
        return;
    }

    alert("Conta criada com sucesso!");
    window.location.href = "/index.html"; 
});