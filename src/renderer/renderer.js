const { ipcRenderer } = require('electron');

class CaixaSupermercado {
    constructor() {
        this.carrinho = [];
        this.produtos = [];
        this.vendas = [];
        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.updateDateTime();
        this.loadProducts();
        this.loadTodayReport();
        
        // Atualizar hora a cada segundo
        setInterval(() => this.updateDateTime(), 1000);
        
        // Focar no campo de código de produto
        document.getElementById('productCode').focus();
    }

    setupEventListeners() {
        // Navegação
        document.querySelectorAll('.nav-button').forEach(button => {
            button.addEventListener('click', (e) => {
                this.showSection(e.target.dataset.section);
            });
        });

        // Caixa
        document.getElementById('productCode').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchProduct();
            }
        });

        document.getElementById('searchProduct').addEventListener('click', () => {
            this.searchProduct();
        });

        document.getElementById('finalizeSale').addEventListener('click', () => {
            this.finalizeSale();
        });

        document.getElementById('cancelSale').addEventListener('click', () => {
            this.cancelSale();
        });

        document.getElementById('discount').addEventListener('input', () => {
            this.updateTotals();
        });

        // Produtos
        document.getElementById('newProduct').addEventListener('click', () => {
            this.showProductForm();
        });

        document.getElementById('productFormElement').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProduct();
        });

        document.getElementById('cancelForm').addEventListener('click', () => {
            this.hideProductForm();
        });

        document.getElementById('productSearch').addEventListener('input', (e) => {
            this.filterProducts(e.target.value);
        });

        // Vendas
        document.getElementById('filterSales').addEventListener('click', () => {
            this.filterSales();
        });

        // Modal
        document.querySelector('.close').addEventListener('click', () => {
            this.hideModal();
        });

        // Atalhos de teclado
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F2') {
                e.preventDefault();
                this.showSection('caixa');
                this.newSale();
            } else if (e.key === 'F5') {
                e.preventDefault();
                this.showSection('produtos');
                this.showProductForm();
            } else if (e.key === 'F12') {
                e.preventDefault();
                this.finalizeSale();
            } else if (e.key === 'Escape') {
                this.hideModal();
                this.hideProductForm();
            }
        });

        // Eventos do main process
        ipcRenderer.on('nova-venda', () => {
            this.showSection('caixa');
            this.newSale();
        });

        ipcRenderer.on('cadastrar-produto', () => {
            this.showSection('produtos');
            this.showProductForm();
        });

        ipcRenderer.on('listar-produtos', () => {
            this.showSection('produtos');
        });

        ipcRenderer.on('relatorio-vendas', () => {
            this.showSection('relatorios');
        });
    }

    updateDateTime() {
        const now = new Date();
        const dateOptions = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        const timeOptions = { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        };

        document.getElementById('currentDate').textContent = 
            now.toLocaleDateString('pt-BR', dateOptions);
        document.getElementById('currentTime').textContent = 
            now.toLocaleTimeString('pt-BR', timeOptions);
    }

    showSection(sectionName) {
        // Remover active de todas as seções
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        document.querySelectorAll('.nav-button').forEach(button => {
            button.classList.remove('active');
        });

        // Ativar seção selecionada
        document.getElementById(`${sectionName}-section`).classList.add('active');
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Carregar dados específicos da seção
        if (sectionName === 'produtos') {
            this.loadProducts();
        } else if (sectionName === 'vendas') {
            this.loadSales();
        } else if (sectionName === 'relatorios') {
            this.loadReports();
        }
    }

    // === CAIXA ===
    async searchProduct() {
        const codigo = document.getElementById('productCode').value.trim();
        if (!codigo) return;

        try {
            const produto = await ipcRenderer.invoke('get-produto-by-codigo', codigo);
            if (produto) {
                this.addToCart(produto);
                document.getElementById('productCode').value = '';
                document.getElementById('productCode').focus();
            } else {
                this.showMessage('Produto não encontrado!', 'error');
            }
        } catch (error) {
            this.showMessage('Erro ao buscar produto: ' + error.message, 'error');
        }
    }

    addToCart(produto) {
        const existingItem = this.carrinho.find(item => item.produto_id === produto.id);
        
        if (existingItem) {
            existingItem.quantidade++;
            existingItem.subtotal = existingItem.quantidade * existingItem.preco_unitario;
        } else {
            this.carrinho.push({
                produto_id: produto.id,
                codigo: produto.codigo,
                nome: produto.nome,
                preco_unitario: produto.preco,
                quantidade: 1,
                subtotal: produto.preco
            });
        }

        this.renderCart();
        this.updateTotals();
    }

    renderCart() {
        const cartItems = document.getElementById('cartItems');
        cartItems.innerHTML = '';

        this.carrinho.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'cart-item';
            itemDiv.innerHTML = `
                <div>
                    <div class="item-name">${item.nome}</div>
                    <div class="item-code">${item.codigo}</div>
                </div>
                <div class="quantity-control">
                    <button class="quantity-btn" onclick="app.updateQuantity(${index}, -1)">-</button>
                    <input type="number" class="quantity-input" value="${item.quantidade}" 
                           onchange="app.setQuantity(${index}, this.value)" min="1">
                    <button class="quantity-btn" onclick="app.updateQuantity(${index}, 1)">+</button>
                </div>
                <div>R$ ${item.preco_unitario.toFixed(2)}</div>
                <div>R$ ${item.subtotal.toFixed(2)}</div>
                <div>
                    <button class="remove-item" onclick="app.removeFromCart(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            cartItems.appendChild(itemDiv);
        });
    }

    updateQuantity(index, delta) {
        if (this.carrinho[index]) {
            this.carrinho[index].quantidade += delta;
            if (this.carrinho[index].quantidade <= 0) {
                this.removeFromCart(index);
            } else {
                this.carrinho[index].subtotal = 
                    this.carrinho[index].quantidade * this.carrinho[index].preco_unitario;
                this.renderCart();
                this.updateTotals();
            }
        }
    }

    setQuantity(index, quantity) {
        quantity = parseInt(quantity);
        if (quantity <= 0) {
            this.removeFromCart(index);
        } else {
            this.carrinho[index].quantidade = quantity;
            this.carrinho[index].subtotal = 
                this.carrinho[index].quantidade * this.carrinho[index].preco_unitario;
            this.renderCart();
            this.updateTotals();
        }
    }

    removeFromCart(index) {
        this.carrinho.splice(index, 1);
        this.renderCart();
        this.updateTotals();
    }

    updateTotals() {
        const subtotal = this.carrinho.reduce((sum, item) => sum + item.subtotal, 0);
        const desconto = parseFloat(document.getElementById('discount').value) || 0;
        const totalFinal = subtotal - desconto;

        document.getElementById('subtotal').textContent = `R$ ${subtotal.toFixed(2)}`;
        document.getElementById('totalFinal').textContent = `R$ ${totalFinal.toFixed(2)}`;
    }

    async finalizeSale() {
        if (this.carrinho.length === 0) {
            this.showMessage('Carrinho vazio!', 'error');
            return;
        }

        const subtotal = this.carrinho.reduce((sum, item) => sum + item.subtotal, 0);
        const desconto = parseFloat(document.getElementById('discount').value) || 0;
        const totalFinal = subtotal - desconto;
        const formaPagamento = document.getElementById('paymentMethod').value;

        if (totalFinal <= 0) {
            this.showMessage('Total inválido!', 'error');
            return;
        }

        const venda = {
            total: subtotal,
            desconto: desconto,
            totalFinal: totalFinal,
            formaPagamento: formaPagamento,
            operador: 'Sistema', // Aqui poderia ter login de usuário
            itens: this.carrinho,
            observacoes: ''
        };

        try {
            const result = await ipcRenderer.invoke('save-venda', venda);
            this.showMessage(`Venda finalizada! Número: ${result.numero_venda}`, 'success');
            this.cancelSale();
            this.loadTodayReport();
        } catch (error) {
            this.showMessage('Erro ao finalizar venda: ' + error.message, 'error');
        }
    }

    cancelSale() {
        this.carrinho = [];
        this.renderCart();
        this.updateTotals();
        document.getElementById('discount').value = 0;
        document.getElementById('productCode').value = '';
        document.getElementById('productCode').focus();
    }

    newSale() {
        this.cancelSale();
    }

    // === PRODUTOS ===
    async loadProducts() {
        try {
            this.produtos = await ipcRenderer.invoke('get-produtos');
            this.renderProducts();
        } catch (error) {
            this.showMessage('Erro ao carregar produtos: ' + error.message, 'error');
        }
    }

    renderProducts() {
        const tbody = document.getElementById('productsTableBody');
        tbody.innerHTML = '';

        this.produtos.forEach(produto => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${produto.codigo}</td>
                <td>${produto.nome}</td>
                <td>${produto.categoria || '-'}</td>
                <td>R$ ${produto.preco.toFixed(2)}</td>
                <td>${produto.estoque}</td>
                <td class="action-cell">
                    <button class="btn btn-primary btn-small" onclick="app.editProduct(${produto.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-small" onclick="app.deleteProduct(${produto.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    filterProducts(searchTerm) {
        const rows = document.querySelectorAll('#productsTableBody tr');
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm.toLowerCase()) ? '' : 'none';
        });
    }

    showProductForm(produto = null) {
        const form = document.getElementById('productForm');
        const title = document.getElementById('formTitle');
        
        if (produto) {
            title.textContent = 'Editar Produto';
            document.getElementById('productId').value = produto.id;
            document.getElementById('productCodeForm').value = produto.codigo;
            document.getElementById('productName').value = produto.nome;
            document.getElementById('productDescription').value = produto.descricao || '';
            document.getElementById('productPrice').value = produto.preco;
            document.getElementById('productStock').value = produto.estoque;
            document.getElementById('productCategory').value = produto.categoria || '';
        } else {
            title.textContent = 'Cadastrar Produto';
            document.getElementById('productFormElement').reset();
            document.getElementById('productId').value = '';
        }
        
        form.style.display = 'block';
        document.getElementById('productCodeForm').focus();
    }

    hideProductForm() {
        document.getElementById('productForm').style.display = 'none';
        document.getElementById('productFormElement').reset();
    }

    async saveProduct() {
        const productId = document.getElementById('productId').value;
        const produto = {
            codigo: document.getElementById('productCodeForm').value.trim(),
            nome: document.getElementById('productName').value.trim(),
            descricao: document.getElementById('productDescription').value.trim(),
            preco: parseFloat(document.getElementById('productPrice').value),
            estoque: parseInt(document.getElementById('productStock').value),
            categoria: document.getElementById('productCategory').value
        };

        if (!produto.codigo || !produto.nome || !produto.preco || produto.estoque < 0) {
            this.showMessage('Preencha todos os campos obrigatórios!', 'error');
            return;
        }

        try {
            if (productId) {
                produto.id = parseInt(productId);
                await ipcRenderer.invoke('update-produto', produto);
                this.showMessage('Produto atualizado com sucesso!', 'success');
            } else {
                await ipcRenderer.invoke('save-produto', produto);
                this.showMessage('Produto cadastrado com sucesso!', 'success');
            }
            
            this.hideProductForm();
            this.loadProducts();
        } catch (error) {
            this.showMessage('Erro ao salvar produto: ' + error.message, 'error');
        }
    }

    async editProduct(id) {
        const produto = this.produtos.find(p => p.id === id);
        if (produto) {
            this.showProductForm(produto);
        }
    }

    async deleteProduct(id) {
        if (confirm('Tem certeza que deseja excluir este produto?')) {
            try {
                await ipcRenderer.invoke('delete-produto', id);
                this.showMessage('Produto excluído com sucesso!', 'success');
                this.loadProducts();
            } catch (error) {
                this.showMessage('Erro ao excluir produto: ' + error.message, 'error');
            }
        }
    }

    // === VENDAS ===
    async loadSales() {
        try {
            this.vendas = await ipcRenderer.invoke('get-vendas-hoje');
            this.renderSales();
        } catch (error) {
            this.showMessage('Erro ao carregar vendas: ' + error.message, 'error');
        }
    }

    renderSales() {
        const tbody = document.getElementById('salesTableBody');
        tbody.innerHTML = '';

        this.vendas.forEach(venda => {
            const row = document.createElement('tr');
            const dataVenda = new Date(venda.data_venda);
            row.innerHTML = `
                <td>${venda.numero_venda}</td>
                <td>${dataVenda.toLocaleString('pt-BR')}</td>
                <td>R$ ${venda.total_final.toFixed(2)}</td>
                <td>${venda.forma_pagamento}</td>
                <td>${venda.operador}</td>
                <td>${venda.total_itens}</td>
            `;
            tbody.appendChild(row);
        });
    }

    async filterSales() {
        const dateFilter = document.getElementById('dateFilter').value;
        if (!dateFilter) {
            this.loadSales();
            return;
        }

        try {
            this.vendas = await ipcRenderer.invoke('get-vendas-periodo', dateFilter, dateFilter);
            this.renderSales();
        } catch (error) {
            this.showMessage('Erro ao filtrar vendas: ' + error.message, 'error');
        }
    }

    // === RELATÓRIOS ===
    async loadReports() {
        this.loadTodayReport();
        this.loadTopProducts();
    }

    async loadTodayReport() {
        try {
            const hoje = new Date().toISOString().split('T')[0];
            const relatorio = await ipcRenderer.invoke('get-relatorio-vendas', hoje);
            
            document.getElementById('totalSalesToday').textContent = relatorio.total_vendas || 0;
            document.getElementById('revenuesToday').textContent = 
                `R$ ${(relatorio.faturamento_total || 0).toFixed(2)}`;
            document.getElementById('averageTicket').textContent = 
                `R$ ${(relatorio.ticket_medio || 0).toFixed(2)}`;
        } catch (error) {
            console.error('Erro ao carregar relatório:', error);
        }
    }

    async loadTopProducts() {
        try {
            const produtos = await ipcRenderer.invoke('get-produtos-mais-vendidos', 5);
            const container = document.getElementById('topProducts');
            container.innerHTML = '';

            if (produtos.length === 0) {
                container.innerHTML = '<p>Nenhuma venda hoje</p>';
                return;
            }

            produtos.forEach((produto, index) => {
                const div = document.createElement('div');
                div.className = 'top-product';
                div.innerHTML = `
                    <div style="display: flex; align-items: center;">
                        <div class="product-rank">${index + 1}</div>
                        <div>
                            <div style="font-weight: 600;">${produto.nome}</div>
                            <div style="font-size: 0.85rem; color: #7f8c8d;">${produto.codigo}</div>
                        </div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-weight: 600;">${produto.total_vendido} un.</div>
                        <div style="font-size: 0.85rem; color: #27ae60;">R$ ${produto.faturamento.toFixed(2)}</div>
                    </div>
                `;
                container.appendChild(div);
            });
        } catch (error) {
            console.error('Erro ao carregar produtos mais vendidos:', error);
        }
    }

    // === UTILS ===
    showMessage(message, type = 'info') {
        const modal = document.getElementById('messageModal');
        const messageDiv = document.getElementById('modalMessage');
        
        messageDiv.innerHTML = `
            <div class="message ${type}">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                ${message}
            </div>
        `;
        
        modal.style.display = 'block';
        
        // Auto-hide after 3 seconds for success messages
        if (type === 'success') {
            setTimeout(() => this.hideModal(), 3000);
        }
    }

    hideModal() {
        document.getElementById('messageModal').style.display = 'none';
    }
}

// Adicionar estilos para mensagens
const messageStyles = `
    .message {
        padding: 1rem;
        border-radius: 6px;
        display: flex;
        align-items: center;
        gap: 1rem;
        font-size: 1.1rem;
    }
    
    .message.success {
        background: #d4edda;
        color: #155724;
        border: 1px solid #c3e6cb;
    }
    
    .message.error {
        background: #f8d7da;
        color: #721c24;
        border: 1px solid #f5c6cb;
    }
    
    .message.info {
        background: #d1ecf1;
        color: #0c5460;
        border: 1px solid #bee5eb;
    }
`;

const styleSheet = document.createElement('style');
styleSheet.textContent = messageStyles;
document.head.appendChild(styleSheet);

// Inicializar aplicação
const app = new CaixaSupermercado();

// Disponibilizar globalmente para uso nos event handlers inline
window.app = app;
