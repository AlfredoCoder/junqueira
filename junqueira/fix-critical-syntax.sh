#!/bin/bash

echo "🔧 Corrigindo erros críticos de sintaxe..."

# Arquivos críticos para corrigir
FILES=(
    "src/components/classes/classes-modal.tsx"
    "src/components/users/advanced-delete-modal.tsx"
    "src/components/users/users-modal.tsx"
    "src/components/FaturaTermica.tsx"
)

# Backup dos arquivos originais
echo "📋 Fazendo backup dos arquivos..."
for file in "${FILES[@]}"; do
    if [ -f "/home/alfredo/Transferências/junqueira/junqueira-frontend-main/$file" ]; then
        cp "/home/alfredo/Transferências/junqueira/junqueira-frontend-main/$file" "/home/alfredo/Transferências/junqueira/junqueira-frontend-main/$file.backup"
        echo "✅ Backup: $file"
    fi
done

# Função para corrigir useEffect sem dependências
fix_useeffect() {
    local file="$1"
    echo "🔧 Corrigindo useEffect em: $file"
    
    # Corrigir useEffect(() => { ... };
    sed -i 's/useEffect(() => {/useEffect(() => {/g' "$file"
    sed -i 's/  };$/  }, []);/g' "$file"
    
    # Corrigir useCallback(() => { ... };
    sed -i 's/useCallback(() => {/useCallback(() => {/g' "$file"
    sed -i 's/  }$/  }, [])/g' "$file"
}

# Função para adicionar imports necessários
fix_imports() {
    local file="$1"
    echo "🔧 Corrigindo imports em: $file"
    
    # Adicionar useCallback se necessário
    if grep -q "useCallback" "$file" && ! grep -q "useCallback" "$file" | head -10; then
        sed -i 's/import React from '\''react'\''/import React, { useCallback } from '\''react'\''/g' "$file"
    fi
}

# Aplicar correções
for file in "${FILES[@]}"; do
    full_path="/home/alfredo/Transferências/junqueira/junqueira-frontend-main/$file"
    if [ -f "$full_path" ]; then
        echo "🔧 Processando: $file"
        fix_useeffect "$full_path"
        fix_imports "$full_path"
        echo "✅ Corrigido: $file"
    else
        echo "❌ Arquivo não encontrado: $file"
    fi
done

echo "✅ Correções aplicadas!"
echo "🚀 Execute 'npm run dev' para testar"
