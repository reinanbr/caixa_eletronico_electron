const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class Database {
    constructor() {
        this.db = null;
        this.dbPath = path.join(__dirname, '../../data/caixa_supermercado.db');
    }

    async initialize() {
        return new Promise((resolve, reject) => {
            // Criar diretório data se não existir
            const fs = require('fs');
            const dataDir = path.dirname(this.dbPath);
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }

            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    reject(err);
                    return;
                }
                console.log('Conectado ao banco SQLite');
                this.createTables()
                    .then(() => resolve())
                    .catch(reject);
            });
        });
    }

    async createTables() {
        const createProdutosTable = `
            CREATE TABLE IF NOT EXISTS produtos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                codigo TEXT UNIQUE NOT NULL,
                nome TEXT NOT NULL,
                descricao TEXT,
                preco REAL NOT NULL,
                estoque INTEGER DEFAULT 0,
                categoria TEXT,
                data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
                ativo BOOLEAN DEFAULT 1
            )
        `;

        const createVendasTable = `
            CREATE TABLE IF NOT EXISTS vendas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                numero_venda TEXT UNIQUE NOT NULL,
                data_venda DATETIME DEFAULT CURRENT_TIMESTAMP,
                total REAL NOT NULL,
                desconto REAL DEFAULT 0,
                total_final REAL NOT NULL,
                forma_pagamento TEXT,
                operador TEXT,
                observacoes TEXT
            )
        `;

        const createItensVendaTable = `
            CREATE TABLE IF NOT EXISTS itens_venda (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                venda_id INTEGER NOT NULL,
                produto_id INTEGER NOT NULL,
                quantidade INTEGER NOT NULL,
                preco_unitario REAL NOT NULL,
                subtotal REAL NOT NULL,
                FOREIGN KEY (venda_id) REFERENCES vendas (id),
                FOREIGN KEY (produto_id) REFERENCES produtos (id)
            )
        `;

        const createConfigTable = `
            CREATE TABLE IF NOT EXISTS configuracoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                chave TEXT UNIQUE NOT NULL,
                valor TEXT,
                descricao TEXT
            )
        `;

        return new Promise((resolve, reject) => {
            this.db.serialize(() => {
                this.db.run(createProdutosTable);
                this.db.run(createVendasTable);
                this.db.run(createItensVendaTable);
                this.db.run(createConfigTable, (err) => {
                    if (err) {
                        reject(err);
                    } else {
                        this.insertDefaultData()
                            .then(resolve)
                            .catch(reject);
                    }
                });
            });
        });
    }

    async insertDefaultData() {
        // Inserir produtos de exemplo se a tabela estiver vazia
        return new Promise((resolve, reject) => {
            this.db.get("SELECT COUNT(*) as count FROM produtos", (err, row) => {
                if (err) {
                    reject(err);
                    return;
                }

                if (row.count === 0) {
                    const produtosExemplo = [
                        { codigo: '7891000100103', nome: 'Coca-Cola 2L', preco: 8.50, estoque: 50, categoria: 'Bebidas' },
                        { codigo: '7891000100110', nome: 'Pão de Açúcar 500g', preco: 3.20, estoque: 30, categoria: 'Padaria' },
                        { codigo: '7891000100127', nome: 'Leite Integral 1L', preco: 4.80, estoque: 25, categoria: 'Laticínios' },
                        { codigo: '7891000100134', nome: 'Arroz Branco 5kg', preco: 22.90, estoque: 15, categoria: 'Grãos' },
                        { codigo: '7891000100141', nome: 'Feijão Preto 1kg', preco: 7.30, estoque: 20, categoria: 'Grãos' }
                    ];

                    const stmt = this.db.prepare(`
                        INSERT INTO produtos (codigo, nome, preco, estoque, categoria)
                        VALUES (?, ?, ?, ?, ?)
                    `);

                    produtosExemplo.forEach(produto => {
                        stmt.run([produto.codigo, produto.nome, produto.preco, produto.estoque, produto.categoria]);
                    });

                    stmt.finalize((err) => {
                        if (err) {
                            reject(err);
                        } else {
                            console.log('Produtos de exemplo inseridos');
                            resolve();
                        }
                    });
                } else {
                    resolve();
                }
            });
        });
    }

    // Métodos para Produtos
    async getAllProdutos() {
        return new Promise((resolve, reject) => {
            this.db.all("SELECT * FROM produtos WHERE ativo = 1 ORDER BY nome", (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async getProdutoByCodigo(codigo) {
        return new Promise((resolve, reject) => {
            this.db.get("SELECT * FROM produtos WHERE codigo = ? AND ativo = 1", [codigo], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    async saveProduto(produto) {
        return new Promise((resolve, reject) => {
            const { codigo, nome, descricao, preco, estoque, categoria } = produto;
            this.db.run(`
                INSERT INTO produtos (codigo, nome, descricao, preco, estoque, categoria)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [codigo, nome, descricao, preco, estoque, categoria], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, ...produto });
                }
            });
        });
    }

    async updateProduto(produto) {
        return new Promise((resolve, reject) => {
            const { id, codigo, nome, descricao, preco, estoque, categoria } = produto;
            this.db.run(`
                UPDATE produtos 
                SET codigo = ?, nome = ?, descricao = ?, preco = ?, estoque = ?, categoria = ?
                WHERE id = ?
            `, [codigo, nome, descricao, preco, estoque, categoria, id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ changes: this.changes });
                }
            });
        });
    }

    async deleteProduto(id) {
        return new Promise((resolve, reject) => {
            this.db.run("UPDATE produtos SET ativo = 0 WHERE id = ?", [id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ changes: this.changes });
                }
            });
        });
    }

    // Métodos para Vendas
    async saveVenda(venda) {
        return new Promise((resolve, reject) => {
            const numeroVenda = `VDA${Date.now()}`;
            const { total, desconto, totalFinal, formaPagamento, operador, itens, observacoes } = venda;

            this.db.serialize(() => {
                this.db.run("BEGIN TRANSACTION");

                // Inserir venda
                this.db.run(`
                    INSERT INTO vendas (numero_venda, total, desconto, total_final, forma_pagamento, operador, observacoes)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `, [numeroVenda, total, desconto, totalFinal, formaPagamento, operador, observacoes], function(err) {
                    if (err) {
                        reject(err);
                        return;
                    }

                    const vendaId = this.lastID;
                    const stmt = this.db.prepare(`
                        INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario, subtotal)
                        VALUES (?, ?, ?, ?, ?)
                    `);

                    // Inserir itens da venda
                    let errors = [];
                    let completed = 0;

                    itens.forEach(item => {
                        stmt.run([vendaId, item.produto_id, item.quantidade, item.preco_unitario, item.subtotal], (err) => {
                            if (err) {
                                errors.push(err);
                            }
                            completed++;

                            if (completed === itens.length) {
                                stmt.finalize();
                                if (errors.length > 0) {
                                    this.db.run("ROLLBACK");
                                    reject(errors[0]);
                                } else {
                                    // Atualizar estoque
                                    this.updateEstoque(itens)
                                        .then(() => {
                                            this.db.run("COMMIT");
                                            resolve({ id: vendaId, numero_venda: numeroVenda });
                                        })
                                        .catch(err => {
                                            this.db.run("ROLLBACK");
                                            reject(err);
                                        });
                                }
                            }
                        });
                    });
                });
            });
        });
    }

    async updateEstoque(itens) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare("UPDATE produtos SET estoque = estoque - ? WHERE id = ?");
            
            let errors = [];
            let completed = 0;

            itens.forEach(item => {
                stmt.run([item.quantidade, item.produto_id], (err) => {
                    if (err) {
                        errors.push(err);
                    }
                    completed++;

                    if (completed === itens.length) {
                        stmt.finalize();
                        if (errors.length > 0) {
                            reject(errors[0]);
                        } else {
                            resolve();
                        }
                    }
                });
            });
        });
    }

    async getVendasHoje() {
        return new Promise((resolve, reject) => {
            const hoje = new Date().toISOString().split('T')[0];
            this.db.all(`
                SELECT v.*, COUNT(iv.id) as total_itens
                FROM vendas v
                LEFT JOIN itens_venda iv ON v.id = iv.venda_id
                WHERE DATE(v.data_venda) = ?
                GROUP BY v.id
                ORDER BY v.data_venda DESC
            `, [hoje], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async getVendasPeriodo(dataInicio, dataFim) {
        return new Promise((resolve, reject) => {
            this.db.all(`
                SELECT v.*, COUNT(iv.id) as total_itens
                FROM vendas v
                LEFT JOIN itens_venda iv ON v.id = iv.venda_id
                WHERE DATE(v.data_venda) BETWEEN ? AND ?
                GROUP BY v.id
                ORDER BY v.data_venda DESC
            `, [dataInicio, dataFim], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    // Métodos para Relatórios
    async getRelatorioVendas(data) {
        return new Promise((resolve, reject) => {
            this.db.all(`
                SELECT 
                    COUNT(*) as total_vendas,
                    SUM(total_final) as faturamento_total,
                    AVG(total_final) as ticket_medio,
                    SUM(CASE WHEN forma_pagamento = 'Dinheiro' THEN total_final ELSE 0 END) as vendas_dinheiro,
                    SUM(CASE WHEN forma_pagamento = 'Cartão' THEN total_final ELSE 0 END) as vendas_cartao,
                    SUM(CASE WHEN forma_pagamento = 'PIX' THEN total_final ELSE 0 END) as vendas_pix
                FROM vendas 
                WHERE DATE(data_venda) = ?
            `, [data], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row[0]);
                }
            });
        });
    }

    async getProdutosMaisVendidos(limite = 10) {
        return new Promise((resolve, reject) => {
            this.db.all(`
                SELECT 
                    p.nome,
                    p.codigo,
                    SUM(iv.quantidade) as total_vendido,
                    SUM(iv.subtotal) as faturamento
                FROM itens_venda iv
                JOIN produtos p ON iv.produto_id = p.id
                JOIN vendas v ON iv.venda_id = v.id
                WHERE DATE(v.data_venda) = DATE('now')
                GROUP BY p.id
                ORDER BY total_vendido DESC
                LIMIT ?
            `, [limite], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    close() {
        if (this.db) {
            this.db.close((err) => {
                if (err) {
                    console.error('Erro ao fechar banco:', err);
                } else {
                    console.log('Banco de dados fechado');
                }
            });
        }
    }
}

module.exports = Database;
