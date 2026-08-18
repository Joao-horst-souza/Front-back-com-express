import express from 'express';
import pkg from 'pg';
const { Client } = pkg;

const app = express();

app.use(express.json());
app.use(express.static('public'));

function criarCliente() {
    return new Client({
        host:     'localhost',
        port:     5432,
        user:     'postgres',
        password: 'root',
        database: 'cardapio_db'
    });
}

// ─────────────────────────────────────────
// GET — listar todos os pratos com JOIN
// ─────────────────────────────────────────
app.get('/api/pratos', async (req, res) => {
    const client = criarCliente(); 
    try {
        await client.connect();
        const resultado = await client.query(`
        SELECT p.*, c.nome AS categoria_nome 
        FROM pratos p 
        JOIN categorias c ON p.categoria_id = c.id
        `);
        res.json(resultado.rows);
    } catch (erro) {
        res.status(500).json({ erro: erro.message });
    } finally {
        await client.end();
    }
});

// ─────────────────────────────────────────
// GET — buscar prato por ID com JOIN
// ─────────────────────────────────────────
app.get('/api/pratos/:id', async (req, res) => {
    const client = criarCliente();
    try {
        await client.connect();
        const resultado = await client.query(`
        SELECT p.*, c.nome AS categoria_nome 
        FROM pratos p 
        JOIN categorias c ON p.categoria_id = c.id 
        WHERE p.id = $1
        `, [req.params.id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'prato não encontrado' });
        }
        res.json(resultado.rows[0]);
    } catch (erro) {
        res.status(500).json({ erro: erro.message });
    } finally {
        await client.end();
    }
});

// // ─────────────────────────────────────────
// // GET — listar categorias (para popular o select)
// // ─────────────────────────────────────────
app.get('/api/categorias', async (req, res) => {
    const client = criarCliente();
    try {
        await client.connect();
        const resultado = await client.query(
            'SELECT * FROM categorias ORDER BY nome'
        );
        res.json(resultado.rows);
    } catch (erro) {
        res.status(500).json({ erro: erro.message });
    } finally {
        await client.end();
    }
});

// // ─────────────────────────────────────────
// // POST — cadastrar prato
// // ─────────────────────────────────────────
app.post('/api/pratos', async (req, res) => {
    const client = criarCliente();
    try {
        await client.connect();
        const { nome, preco, categoria_id } = req.body;

        if (!nome || !preco || !categoria_id) {
            return res.status(400).json({
                erro: 'Nome, preço e categoria são obrigatórios'
            });
        }

        const resultado = await client.query(`
            INSERT INTO pratos (nome, preco, categoria_id)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [nome, preco, categoria_id]);

        res.status(201).json(resultado.rows[0]);
    } catch (erro) {
        res.status(500).json({ erro: erro.message });
    } finally {
        await client.end();
    }
});

// // ─────────────────────────────────────────
// // PUT — atualizar os pratos
// // ─────────────────────────────────────────
app.put('/api/pratos/:id', async (req, res) => {
    const client = criarCliente();
    try {
        await client.connect();

        const { id } = req.params;
        const { nome, preco, categoria_id, descricao } = req.body;


        const queryTexto = `
            UPDATE pratos 
            SET nome = $1, preco = $2, categoria_id = $3, descricao = $4 
            WHERE id = $5
            RETURNING *;
        `;


        const valores = [nome, preco, categoria_id, descricao, id];

        const resultado = await client.query(queryTexto, valores);

 
        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: "Prato não encontrado." });
        }

        res.json(resultado.rows[0]);

    } catch (erro) {
        res.status(500).json({ erro: erro.message });
    } finally {
        await client.end();
    }
});




// ─────────────────────────────────────────
// DELETE — remover prato
// ─────────────────────────────────────────
app.delete('/api/pratos/:id', async (req, res) => {
    const client = criarCliente();
    try {
        const { id } = req.body; // Recebe o ID via JSON no corpo da requisição

        if (!id) {
            return res.status(400).json({ erro: 'ID do prato não fornecido no formato JSON.' });
        }

        await client.connect();

        // Verifica se o prato existe antes de deletar
        const pratoExistente = await client.query('SELECT * FROM pratos WHERE id = $1', [id]);
        if (pratoExistente.rows.length === 0) {
            return res.status(404).json({ erro: 'Prato não encontrado' });
        }

        await client.query('DELETE FROM pratos WHERE id = $1', [id]);

        res.json({ mensagem: 'Prato removido com sucesso!' });
    } catch (erro) {
        res.status(500).json({ 
            erro: 'Erro ao remover prato', 
            detalhes: erro.message 
        });
    } finally {
        await client.end();
    }
});

// ─────────────────────────────────────────
// INICIAR SERVIDOR
// ─────────────────────────────────────────
app.listen(3000, () => {
    console.log('Servidor rodando em http://localhost:3000');
});