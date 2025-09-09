# Caixa de Supermercado - Electron

Sistema completo de Ponto de Venda (PDV) para supermercados desenvolvido em Electron com banco de dados SQLite.

## 🚀 Funcionalidades

### 📊 Caixa/PDV
- Interface intuitiva para operação de caixa
- Leitura de código de barras
- Carrinho de compras com controle de quantidade
- Cálculo automático de totais e descontos
- Múltiplas formas de pagamento (Dinheiro, Cartão, PIX)
- Atalhos de teclado para agilizar operações

### 📦 Gestão de Produtos
- Cadastro completo de produtos
- Controle de estoque
- Categorização de produtos
- Busca e filtros
- Edição e exclusão de produtos

### 📈 Relatórios
- Vendas do dia
- Produtos mais vendidos
- Faturamento total
- Ticket médio
- Relatórios por período

### 💾 Banco de Dados
- SQLite integrado
- Backup automático
- Estrutura relacional otimizada
- Transações seguras

## 🛠️ Tecnologias Utilizadas

- **Electron**: Framework para aplicações desktop
- **SQLite3**: Banco de dados local
- **HTML5/CSS3**: Interface moderna e responsiva
- **JavaScript**: Lógica de negócio
- **Font Awesome**: Ícones

## 📋 Pré-requisitos

- Node.js 16+ 
- NPM ou Yarn

## 🔧 Instalação

1. Clone o repositório:
```bash
git clone [seu-repositorio]
cd caixa-supermercado
```

2. Instale as dependências:
```bash
npm install
```

3. Execute em modo desenvolvimento:
```bash
npm run dev
```

4. Para produção:
```bash
npm start
```

## 📦 Build para Distribuição

Para gerar o executável para Windows:

```bash
npm run build
```

O arquivo será gerado na pasta `dist/`.

## ⌨️ Atalhos de Teclado

- **F2**: Nova Venda
- **F4**: Fechar Caixa
- **F5**: Cadastrar Produto
- **F6**: Listar Produtos
- **F12**: Finalizar Venda
- **ESC**: Cancelar/Fechar modais

## 📁 Estrutura do Projeto

```
caixa-supermercado/
├── main.js                 # Processo principal do Electron
├── package.json            # Configurações do projeto
├── src/
│   ├── database/
│   │   └── database.js     # Gerenciamento do SQLite
│   └── renderer/
│       ├── index.html      # Interface principal
│       ├── styles.css      # Estilos CSS
│       └── renderer.js     # Lógica do frontend
├── assets/                 # Ícones e recursos
└── data/                   # Banco de dados (gerado automaticamente)
```

## 🗄️ Estrutura do Banco de Dados

### Tabela: produtos
- id (INTEGER PRIMARY KEY)
- codigo (TEXT UNIQUE)
- nome (TEXT)
- descricao (TEXT)
- preco (REAL)
- estoque (INTEGER)
- categoria (TEXT)
- data_cadastro (DATETIME)
- ativo (BOOLEAN)

### Tabela: vendas
- id (INTEGER PRIMARY KEY)
- numero_venda (TEXT UNIQUE)
- data_venda (DATETIME)
- total (REAL)
- desconto (REAL)
- total_final (REAL)
- forma_pagamento (TEXT)
- operador (TEXT)
- observacoes (TEXT)

### Tabela: itens_venda
- id (INTEGER PRIMARY KEY)
- venda_id (INTEGER FK)
- produto_id (INTEGER FK)
- quantidade (INTEGER)
- preco_unitario (REAL)
- subtotal (REAL)

## 🔄 Fluxo de Operação

1. **Iniciar Venda**: Pressione F2 ou clique em "Nova Venda"
2. **Adicionar Produtos**: Digite ou escaneie o código de barras
3. **Ajustar Quantidades**: Use os botões +/- ou digite diretamente
4. **Aplicar Desconto**: Insira o valor do desconto se necessário
5. **Escolher Pagamento**: Selecione a forma de pagamento
6. **Finalizar**: Pressione F12 ou clique em "Finalizar Venda"

## 🛡️ Segurança

- Transações atômicas no banco de dados
- Validação de dados em todas as operações
- Backup automático do banco de dados
- Logs de todas as operações

## 🎨 Personalização

O sistema pode ser facilmente personalizado:

- **Cores e Temas**: Edite `src/renderer/styles.css`
- **Logo e Ícones**: Substitua arquivos em `assets/`
- **Categorias**: Modifique as opções em `src/renderer/index.html`
- **Relatórios**: Adicione novos relatórios em `src/database/database.js`

## 🐛 Solução de Problemas

### Erro de Banco de Dados
```bash
# Remova o banco e reinicie (perderá dados)
rm -rf data/
npm start
```

### Problemas de Build
```bash
# Limpe cache do npm
npm cache clean --force
rm -rf node_modules
npm install
```

## 📝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença ISC. Veja o arquivo `LICENSE` para detalhes.

## 👥 Suporte

Para dúvidas ou suporte:
- Abra uma issue no GitHub
- Entre em contato via email

---

**Desenvolvido com ❤️ para facilitar a gestão de supermercados**
