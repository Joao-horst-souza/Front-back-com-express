import express from 'express';
import pkg from 'pg';
const { Pool } = pkg;

const app = express();

app.use(express.json());
app.use(express.static('public'));

// Configuração do Pool de conexões (garante que a variável 'pool' exista)
const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'root',
    database: 'cardapio_db'
});

// ─────────────────────────────────────────
// GET — listar todos os pratos (com filtro opcional por categoria)
// ─────────────────────────────────────────
app.get('/api/pratos', async (req, res) => {
    try {
        const { categoria } = req.query;
        
        let queryTexto = `
            SELECT p.*, c.nome AS categoria_nome 
            FROM pratos p 
            JOIN categorias c ON p.categoria_id = c.id
        `;
        const valores = [];

        if (categoria) {
            queryTexto += ` WHERE p.categoria_id = $1`;
            valores.push(categoria);
        }

        // Ordena primeiro pelo nome da categoria e depois pelo nome do prato
        queryTexto += ` ORDER BY c.nome ASC, p.nome ASC`;

        const resultado = await pool.query(queryTexto, valores);
        res.json(resultado.rows);
    } catch (erro) {
        console.error('ERRO NO GET /api/pratos:', erro.message);
        res.status(500).json({ erro: erro.message });
    }
});

// ─────────────────────────────────────────
// GET — buscar prato por ID
// ─────────────────────────────────────────
app.get('/api/pratos/:id', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT p.*, c.nome AS categoria_nome 
            FROM pratos p 
            JOIN categorias c ON p.categoria_id = c.id 
            WHERE p.id = $1
        `, [req.params.id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Prato não encontrado' });
        }
        res.json(resultado.rows[0]);
    } catch (erro) {
        console.error('ERRO NO GET /api/pratos/:id:', erro.message);
        res.status(500).json({ erro: erro.message });
    }
});

// ─────────────────────────────────────────
// GET — listar categorias
// ─────────────────────────────────────────
app.get('/api/categorias', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT * FROM categorias ORDER BY nome');
        res.json(resultado.rows);
    } catch (erro) {
        console.error('ERRO NO GET /api/categorias:', erro.message);
        res.status(500).json({ erro: erro.message });
    }
});

// ─────────────────────────────────────────
// POST — cadastrar prato
// ─────────────────────────────────────────
app.post('/api/pratos', async (req, res) => {
    try {
        const { nome, preco, categoria_id, descricao, disponivel } = req.body;

        if (!nome || !preco || !categoria_id) {
            return res.status(400).json({
                erro: 'Nome, preço e categoria são obrigatórios'
            });
        }

        const resultado = await pool.query(`
            INSERT INTO pratos (nome, descricao, preco, disponivel, categoria_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [nome, descricao || null, preco, disponivel ?? true, categoria_id]);

        res.status(201).json(resultado.rows[0]);
    } catch (erro) {
        console.error('ERRO NO POST /api/pratos:', erro.message);
        res.status(500).json({ erro: erro.message });
    }
});

// ─────────────────────────────────────────
// PUT — atualizar prato
// ─────────────────────────────────────────
app.put('/api/pratos/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nome, preco, categoria_id, descricao, disponivel } = req.body;

        const queryTexto = `
            UPDATE pratos 
            SET nome = $1, preco = $2, categoria_id = $3, descricao = $4, disponivel = $5 
            WHERE id = $6
            RETURNING *;
        `;

        const valores = [nome, preco, categoria_id, descricao, disponivel, id];
        const resultado = await pool.query(queryTexto, valores);

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: "Prato não encontrado." });
        }

        res.json(resultado.rows[0]);
    } catch (erro) {
        console.error('ERRO NO PUT /api/pratos/:id:', erro.message);
        res.status(500).json({ erro: erro.message });
    }
});

// ─────────────────────────────────────────
// DELETE — remover prato
// ─────────────────────────────────────────
app.delete('/api/pratos/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const pratoExistente = await pool.query('SELECT id FROM pratos WHERE id = $1', [id]);
        
        if (pratoExistente.rows.length === 0) {
            return res.status(404).json({ erro: 'Prato não encontrado' });
        }

        await pool.query('DELETE FROM pratos WHERE id = $1', [id]);
        res.json({ mensagem: 'Prato removido com sucesso!' });

    } catch (erro) {
        console.error('ERRO NO DELETE:', erro.message);
        res.status(500).json({ 
            erro: 'Erro ao remover prato', 
            detalhes: erro.message 
        });
    }
});

// ─────────────────────────────────────────
// INICIAR SERVIDOR
// ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});