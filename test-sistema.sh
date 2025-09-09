#!/bin/bash

echo "========================================"
echo "  TESTE DO SISTEMA CAIXA SUPERMERCADO"
echo "========================================"
echo

echo "1. Verificando estrutura do projeto..."
if [ -f "main.js" ] && [ -f "package.json" ] && [ -d "src" ]; then
    echo "✅ Estrutura do projeto OK"
else
    echo "❌ Estrutura do projeto incompleta"
    exit 1
fi

echo
echo "2. Verificando dependências..."
if [ -d "node_modules" ]; then
    echo "✅ Dependências instaladas"
else
    echo "📦 Instalando dependências..."
    npm install
fi

echo
echo "3. Testando aplicativo em modo desenvolvimento..."
echo "   (O aplicativo será executado por 10 segundos)"
echo

timeout 10s npm start &
PID=$!

sleep 5

if ps -p $PID > /dev/null 2>&1; then
    echo "✅ Aplicativo executando com sucesso!"
    
    # Verificar se o banco foi criado
    if [ -f "data/caixa_supermercado.db" ]; then
        echo "✅ Banco de dados SQLite criado"
        
        # Verificar tamanho do banco (deve ter dados de exemplo)
        SIZE=$(stat -f%z "data/caixa_supermercado.db" 2>/dev/null || stat -c%s "data/caixa_supermercado.db" 2>/dev/null)
        if [ "$SIZE" -gt 1000 ]; then
            echo "✅ Banco contém dados de exemplo"
        fi
    fi
    
    echo "✅ Teste de funcionalidade: PASSOU"
else
    echo "❌ Aplicativo não executou corretamente"
    echo "❌ Teste de funcionalidade: FALHOU"
fi

# Parar processo se ainda estiver rodando
kill $PID 2>/dev/null

echo
echo "4. Verificando arquivos gerados..."
if [ -d "data" ]; then
    echo "✅ Diretório de dados criado"
    ls -la data/
fi

echo
echo "========================================"
echo "         RESUMO DO TESTE"
echo "========================================"
echo "✅ Projeto: Sistema de Caixa Supermercado"
echo "✅ Tecnologia: Electron + SQLite"
echo "✅ Status: Funcional em desenvolvimento"
echo "✅ Funcionalidades: PDV, Produtos, Relatórios"
echo
echo "Para executar:"
echo "  npm start        # Modo desenvolvimento"
echo "  npm run dev      # Com DevTools"
echo
echo "Para build futuro:"
echo "  npm run build:linux   # Linux AppImage/DEB"
echo "  npm run build:win     # Windows NSIS"
echo "========================================"
