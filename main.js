const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const Database = require('./src/database/database');

class MainApp {
    constructor() {
        this.mainWindow = null;
        this.database = null;
        this.isDev = process.argv.includes('--dev');
    }

    async createMainWindow() {
        this.mainWindow = new BrowserWindow({
            width: 1200,
            height: 800,
            minWidth: 1000,
            minHeight: 700,
            webPreferences: {
                nodeIntegration: true,
                contextIsolation: false,
                enableRemoteModule: true
            },
            icon: path.join(__dirname, 'assets', 'icon.png'),
            titleBarStyle: 'default',
            show: false
        });

        // Carregar a interface principal
        await this.mainWindow.loadFile('src/renderer/index.html');

        // Mostrar janela quando estiver pronta
        this.mainWindow.once('ready-to-show', () => {
            this.mainWindow.show();
            if (this.isDev) {
                this.mainWindow.webContents.openDevTools();
            }
        });

        // Configurar menu
        this.createMenu();

        // Evento de fechamento
        this.mainWindow.on('closed', () => {
            this.mainWindow = null;
        });
    }

    createMenu() {
        const template = [
            {
                label: 'Arquivo',
                submenu: [
                    {
                        label: 'Nova Venda',
                        accelerator: 'F2',
                        click: () => {
                            this.mainWindow.webContents.send('nova-venda');
                        }
                    },
                    {
                        label: 'Fechar Caixa',
                        accelerator: 'F4',
                        click: () => {
                            this.mainWindow.webContents.send('fechar-caixa');
                        }
                    },
                    { type: 'separator' },
                    {
                        label: 'Sair',
                        accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
                        click: () => {
                            app.quit();
                        }
                    }
                ]
            },
            {
                label: 'Produtos',
                submenu: [
                    {
                        label: 'Cadastrar Produto',
                        accelerator: 'F5',
                        click: () => {
                            this.mainWindow.webContents.send('cadastrar-produto');
                        }
                    },
                    {
                        label: 'Listar Produtos',
                        accelerator: 'F6',
                        click: () => {
                            this.mainWindow.webContents.send('listar-produtos');
                        }
                    }
                ]
            },
            {
                label: 'Relatórios',
                submenu: [
                    {
                        label: 'Vendas do Dia',
                        click: () => {
                            this.mainWindow.webContents.send('relatorio-vendas');
                        }
                    },
                    {
                        label: 'Produtos Mais Vendidos',
                        click: () => {
                            this.mainWindow.webContents.send('relatorio-produtos');
                        }
                    }
                ]
            }
        ];

        const menu = Menu.buildFromTemplate(template);
        Menu.setApplicationMenu(menu);
    }

    async initializeDatabase() {
        try {
            this.database = new Database();
            await this.database.initialize();
            console.log('Banco de dados inicializado com sucesso');
        } catch (error) {
            console.error('Erro ao inicializar banco de dados:', error);
        }
    }

    setupIpcHandlers() {
        // Produtos
        ipcMain.handle('get-produtos', async () => {
            return await this.database.getAllProdutos();
        });

        ipcMain.handle('get-produto-by-codigo', async (event, codigo) => {
            return await this.database.getProdutoByCodigo(codigo);
        });

        ipcMain.handle('save-produto', async (event, produto) => {
            return await this.database.saveProduto(produto);
        });

        ipcMain.handle('update-produto', async (event, produto) => {
            return await this.database.updateProduto(produto);
        });

        ipcMain.handle('delete-produto', async (event, id) => {
            return await this.database.deleteProduto(id);
        });

        // Vendas
        ipcMain.handle('save-venda', async (event, venda) => {
            return await this.database.saveVenda(venda);
        });

        ipcMain.handle('get-vendas-periodo', async (event, dataInicio, dataFim) => {
            return await this.database.getVendasPeriodo(dataInicio, dataFim);
        });

        ipcMain.handle('get-vendas-hoje', async () => {
            return await this.database.getVendasHoje();
        });

        // Relatórios
        ipcMain.handle('get-relatorio-vendas', async (event, data) => {
            return await this.database.getRelatorioVendas(data);
        });

        ipcMain.handle('get-produtos-mais-vendidos', async (event, limite) => {
            return await this.database.getProdutosMaisVendidos(limite);
        });
    }

    async initialize() {
        await this.initializeDatabase();
        this.setupIpcHandlers();
        await this.createMainWindow();
    }
}

// Instância principal da aplicação
const mainApp = new MainApp();

// Eventos do Electron
app.whenReady().then(async () => {
    await mainApp.initialize();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        await mainApp.createMainWindow();
    }
});

// Prevenir navegação externa
app.on('web-contents-created', (event, contents) => {
    contents.on('new-window', (event, navigationUrl) => {
        event.preventDefault();
    });
});
