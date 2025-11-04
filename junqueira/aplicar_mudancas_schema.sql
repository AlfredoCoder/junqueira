-- ===============================================================
-- APLICAR MUDANÇAS DO SCHEMA MANUALMENTE
-- ===============================================================

USE gestao_escolar;

-- 1. Verificar estrutura atual
DESCRIBE tb_utilizadores;

-- 2. Adicionar novas colunas se não existirem
ALTER TABLE tb_utilizadores 
ADD COLUMN IF NOT EXISTS Codigo_Professor INT UNSIGNED NULL UNIQUE COMMENT 'FK para tb_professores',
ADD COLUMN IF NOT EXISTS Codigo_Aluno INT UNSIGNED NULL UNIQUE COMMENT 'FK para tb_alunos';

-- 3. Modificar colunas existentes
ALTER TABLE tb_utilizadores 
MODIFY COLUMN Nome VARCHAR(200) NOT NULL COMMENT 'Nome completo do usuário',
MODIFY COLUMN Passe VARCHAR(255) NOT NULL COMMENT 'Hash da senha';

-- 4. Adicionar constraint UNIQUE no User se não existir
ALTER TABLE tb_utilizadores 
ADD CONSTRAINT UNIQUE KEY unique_user (User);

-- 5. Adicionar índices
CREATE INDEX IF NOT EXISTS idx_tb_utilizadores_professor ON tb_utilizadores(Codigo_Professor);
CREATE INDEX IF NOT EXISTS idx_tb_utilizadores_aluno ON tb_utilizadores(Codigo_Aluno);

-- 6. Adicionar constraints de chave estrangeira
ALTER TABLE tb_utilizadores
ADD CONSTRAINT IF NOT EXISTS fk_utilizadores_professor 
    FOREIGN KEY (Codigo_Professor) REFERENCES tb_professores(Codigo) 
    ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT IF NOT EXISTS fk_utilizadores_aluno 
    FOREIGN KEY (Codigo_Aluno) REFERENCES tb_alunos(Codigo) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- 7. Verificar resultado
DESCRIBE tb_utilizadores;
SHOW INDEX FROM tb_utilizadores;

SELECT 'Schema atualizado com sucesso!' as status;
