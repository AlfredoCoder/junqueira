const fs = require('fs');
const path = require('path');

// Lista de arquivos com erros identificados
const filesToFix = [
  'src/app/admin/teacher-management/discpline-teacher/page.tsx',
  'src/app/admin/teacher-management/notas/page.tsx',
  'src/app/admin/teacher-management/notas/visualizar/page.tsx',
  'src/app/admin/teacher-management/professores/page.tsx',
  'src/components/FaturaTermica.tsx',
  'src/components/classes/classes-modal.tsx',
  'src/components/course/course-modal.tsx',
  'src/components/users/advanced-delete-modal.tsx',
  'src/components/users/users-modal.tsx'
];

function fixSyntaxErrors(filePath) {
  try {
    const fullPath = path.join('/home/alfredo/Transferências/junqueira/junqueira-frontend-main', filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.log(`❌ Arquivo não encontrado: ${filePath}`);
      return;
    }

    let content = fs.readFileSync(fullPath, 'utf8');
    let hasChanges = false;

    // Corrigir useEffect sem array de dependências
    const useEffectRegex = /useEffect\(\(\) => \{([^}]*)\}\);/g;
    if (useEffectRegex.test(content)) {
      content = content.replace(useEffectRegex, 'useEffect(() => {$1}, []);');
      hasChanges = true;
      console.log(`✅ Corrigido useEffect em: ${filePath}`);
    }

    // Corrigir useCallback sem array de dependências
    const useCallbackRegex = /useCallback\(\(\) => \{([^}]*)\}\);/g;
    if (useCallbackRegex.test(content)) {
      content = content.replace(useCallbackRegex, 'useCallback(() => {$1}, []);');
      hasChanges = true;
      console.log(`✅ Corrigido useCallback em: ${filePath}`);
    }

    // Corrigir funções que terminam com }; em vez de }, []
    const functionEndRegex = /(\s+)(\w+\(\) => \{[^}]*\});(\s*)/g;
    content = content.replace(functionEndRegex, (match, indent, func, spacing) => {
      if (func.includes('useEffect') || func.includes('useCallback')) {
        return `${indent}${func.slice(0, -1)}, []);${spacing}`;
      }
      return match;
    });

    // Adicionar imports necessários se não existirem
    if (content.includes('useCallback') && !content.includes('import React, { useCallback }') && !content.includes('useCallback') in content.match(/import.*from 'react'/)) {
      if (content.includes("import React from 'react'")) {
        content = content.replace("import React from 'react'", "import React, { useCallback } from 'react'");
        hasChanges = true;
        console.log(`✅ Adicionado import useCallback em: ${filePath}`);
      } else if (content.includes("import React, {")) {
        content = content.replace(/import React, \{([^}]*)\}/, (match, imports) => {
          if (!imports.includes('useCallback')) {
            return `import React, { ${imports.trim()}, useCallback }`;
          }
          return match;
        });
        hasChanges = true;
        console.log(`✅ Adicionado useCallback ao import em: ${filePath}`);
      }
    }

    if (hasChanges) {
      fs.writeFileSync(fullPath, content, 'utf8');
      console.log(`✅ Arquivo corrigido: ${filePath}`);
    } else {
      console.log(`ℹ️  Nenhuma correção necessária: ${filePath}`);
    }

  } catch (error) {
    console.error(`❌ Erro ao processar ${filePath}:`, error.message);
  }
}

console.log('🔧 Iniciando correção de erros de sintaxe...\n');

filesToFix.forEach(fixSyntaxErrors);

console.log('\n✅ Correção de sintaxe concluída!');
