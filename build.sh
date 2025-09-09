#!/bin/bash

echo "========================================"
echo "   CAIXA SUPERMERCADO - BUILD SCRIPT"
echo "========================================"
echo

echo "Instalando dependências..."
npm install
echo

echo "Gerando build para Windows..."
npm run build
echo

echo "========================================"
echo "Build concluído!"
echo "Arquivo executável em: dist/"
echo "========================================"
