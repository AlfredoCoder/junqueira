import express from 'express';
// Controlador simplificado inline para evitar problemas de relacionamento
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// Funções auxiliares
const calcularMediaTrimestre = (notaMAC, notaPP, notaPT) => {
  // Verificar se todas as 3 notas estão preenchidas
  if (notaMAC === null || notaMAC === undefined || isNaN(notaMAC) ||
      notaPP === null || notaPP === undefined || isNaN(notaPP) ||
      notaPT === null || notaPT === undefined || isNaN(notaPT)) {
    return null; // Não calcula se alguma nota estiver faltando
  }
  
  // Fórmula: MT = (MAC + PP + PT) / 3
  const media = (parseFloat(notaMAC) + parseFloat(notaPP) + parseFloat(notaPT)) / 3;
  return Math.round(media * 100) / 100; // Arredondar para 2 casas decimais
};

const determinarClassificacao = (media) => {
  if (media === null || media === undefined) return null;
  if (media >= 17) return 'Excelente';
  if (media >= 14) return 'Muito Bom';
  if (media >= 12) return 'Bom';
  if (media >= 10) return 'Suficiente';
  return 'Insuficiente';
};

// Controlador simplificado
const notasController = {
  listarPeriodos: async (req, res) => {
    try {
      const { anoLectivo, trimestre, tipoAvaliacao } = req.query;
      const where = {
        status: 'Activo',
        ...(anoLectivo && { anoLectivo }),
        ...(trimestre && { trimestre: parseInt(trimestre) }),
        ...(tipoAvaliacao && { tipoAvaliacao })
      };

      const periodos = await prisma.tb_periodos_avaliacao.findMany({
        where,
        orderBy: [{ anoLectivo: 'desc' }, { trimestre: 'asc' }, { tipoAvaliacao: 'asc' }]
      });

      res.json({ success: true, data: periodos });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  criarPeriodo: async (req, res) => {
    try {
      const { designacao, tipoAvaliacao, trimestre, dataInicio, dataFim, anoLectivo, observacoes } = req.body;

      if (!designacao || !tipoAvaliacao || !trimestre || !dataInicio || !dataFim || !anoLectivo) {
        return res.status(400).json({ success: false, message: 'Todos os campos obrigatórios devem ser preenchidos' });
      }

      const periodo = await prisma.tb_periodos_avaliacao.create({
        data: {
          designacao, tipoAvaliacao, trimestre: parseInt(trimestre),
          dataInicio: new Date(dataInicio), dataFim: new Date(dataFim),
          anoLectivo, observacoes
        }
      });

      res.status(201).json({ success: true, message: 'Período criado com sucesso', data: periodo });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  buscarAlunosTurma: async (req, res) => {
    try {
      // Dados fictícios para demonstração
      const alunos = [
        { codigo: 1, nome: 'Pedro Sebastião Paulo', email: 'pedro.paulo@email.com' },
        { codigo: 2, nome: 'Maria Antónia Silva', email: 'maria.silva@email.com' },
        { codigo: 3, nome: 'João Carlos Mateus', email: 'joao.mateus@email.com' },
        { codigo: 4, nome: 'Ana Beatriz Santos', email: 'ana.santos@email.com' },
        { codigo: 5, nome: 'Carlos Eduardo Lima', email: 'carlos.lima@email.com' }
      ];
      res.json({ success: true, data: alunos });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  buscarNotasTurma: async (req, res) => {
    try {
      const { turmaId, disciplinaId, trimestre } = req.params;
      const { anoLectivo } = req.query;

      const notas = await prisma.tb_notas_alunos.findMany({
        where: {
          codigo_Turma: parseInt(turmaId),
          codigo_Disciplina: parseInt(disciplinaId),
          trimestre: parseInt(trimestre),
          anoLectivo, status: 'Activo'
        },
        include: { tb_professores: { select: { codigo: true, nome: true } } },
        orderBy: { codigo_Aluno: 'asc' }
      });

      const alunosNomes = {
        1: 'Pedro Sebastião Paulo', 2: 'Maria Antónia Silva', 3: 'João Carlos Mateus',
        4: 'Ana Beatriz Santos', 5: 'Carlos Eduardo Lima'
      };

      const notasComAlunos = notas.map(nota => ({
        ...nota,
        tb_alunos: { codigo: nota.codigo_Aluno, nome: alunosNomes[nota.codigo_Aluno] || `Aluno ${nota.codigo_Aluno}` }
      }));

      res.json({ success: true, data: notasComAlunos });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  lancarNota: async (req, res) => {
    try {
      const { codigo_Aluno, codigo_Professor, codigo_Disciplina, codigo_Turma, codigo_Periodo, trimestre, anoLectivo, notaMAC, notaPP, notaPT, observacoes } = req.body;
      const lancadoPor = req.user?.codigo || 1;

      if (!codigo_Aluno || !codigo_Professor || !codigo_Disciplina || !codigo_Turma || !trimestre || !anoLectivo) {
        return res.status(400).json({ success: false, message: 'Campos obrigatórios não preenchidos' });
      }

      const mediaTrimestre = calcularMediaTrimestre(notaMAC, notaPP, notaPT);
      const classificacao = determinarClassificacao(mediaTrimestre);

      const notaExistente = await prisma.tb_notas_alunos.findFirst({
        where: { codigo_Aluno: parseInt(codigo_Aluno), codigo_Disciplina: parseInt(codigo_Disciplina), codigo_Turma: parseInt(codigo_Turma), trimestre: parseInt(trimestre), anoLectivo }
      });

      let nota;
      if (notaExistente) {
        nota = await prisma.tb_notas_alunos.update({
          where: { codigo: notaExistente.codigo },
          data: {
            ...(notaMAC !== null && { notaMAC: parseFloat(notaMAC) }),
            ...(notaPP !== null && { notaPP: parseFloat(notaPP) }),
            ...(notaPT !== null && { notaPT: parseFloat(notaPT) }),
            mediaTrimestre, classificacao, observacoes, lancadoPor
          }
        });
      } else {
        nota = await prisma.tb_notas_alunos.create({
          data: {
            codigo_Aluno: parseInt(codigo_Aluno), codigo_Professor: parseInt(codigo_Professor),
            codigo_Disciplina: parseInt(codigo_Disciplina), codigo_Turma: parseInt(codigo_Turma),
            codigo_Periodo: parseInt(codigo_Periodo), trimestre: parseInt(trimestre), anoLectivo,
            ...(notaMAC !== null && { notaMAC: parseFloat(notaMAC) }),
            ...(notaPP !== null && { notaPP: parseFloat(notaPP) }),
            ...(notaPT !== null && { notaPT: parseFloat(notaPT) }),
            mediaTrimestre, classificacao, observacoes, lancadoPor
          }
        });
      }

      res.json({ success: true, message: `Nota ${notaExistente ? 'atualizada' : 'lançada'} com sucesso`, data: nota });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  lancarNotasLote: async (req, res) => {
    try {
      const { codigo_Professor, codigo_Disciplina, codigo_Turma, codigo_Periodo, trimestre, anoLectivo, notas } = req.body;
      const lancadoPor = req.user?.codigo || 1;

      if (!codigo_Professor || !codigo_Disciplina || !codigo_Turma || !trimestre || !anoLectivo || !Array.isArray(notas)) {
        return res.status(400).json({ success: false, message: 'Dados inválidos para lançamento em lote' });
      }

      const resultados = [];
      const erros = [];

      for (const notaData of notas) {
        try {
          const { codigo_Aluno, notaMAC, notaPP, notaPT, observacoes } = notaData;
          const mediaTrimestre = calcularMediaTrimestre(notaMAC, notaPP, notaPT);
          const classificacao = determinarClassificacao(mediaTrimestre);

          const notaExistente = await prisma.tb_notas_alunos.findFirst({
            where: { codigo_Aluno: parseInt(codigo_Aluno), codigo_Disciplina: parseInt(codigo_Disciplina), codigo_Turma: parseInt(codigo_Turma), trimestre: parseInt(trimestre), anoLectivo }
          });

          let nota;
          if (notaExistente) {
            nota = await prisma.tb_notas_alunos.update({
              where: { codigo: notaExistente.codigo },
              data: {
                ...(notaMAC !== null && notaMAC !== undefined && { notaMAC: parseFloat(notaMAC) }),
                ...(notaPP !== null && notaPP !== undefined && { notaPP: parseFloat(notaPP) }),
                ...(notaPT !== null && notaPT !== undefined && { notaPT: parseFloat(notaPT) }),
                mediaTrimestre, classificacao, observacoes, lancadoPor
              }
            });
          } else {
            nota = await prisma.tb_notas_alunos.create({
              data: {
                codigo_Aluno: parseInt(codigo_Aluno), codigo_Professor: parseInt(codigo_Professor),
                codigo_Disciplina: parseInt(codigo_Disciplina), codigo_Turma: parseInt(codigo_Turma),
                codigo_Periodo: parseInt(codigo_Periodo), trimestre: parseInt(trimestre), anoLectivo,
                ...(notaMAC !== null && notaMAC !== undefined && { notaMAC: parseFloat(notaMAC) }),
                ...(notaPP !== null && notaPP !== undefined && { notaPP: parseFloat(notaPP) }),
                ...(notaPT !== null && notaPT !== undefined && { notaPT: parseFloat(notaPT) }),
                mediaTrimestre, classificacao, observacoes, lancadoPor
              }
            });
          }

          resultados.push({ codigo_Aluno: parseInt(codigo_Aluno), sucesso: true, nota });
        } catch (error) {
          erros.push({ codigo_Aluno: notaData.codigo_Aluno, erro: error.message });
        }
      }

      res.json({
        success: true, message: `${resultados.length} notas processadas com sucesso`,
        data: { sucessos: resultados.length, erros: erros.length, resultados, erros }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  buscarHistoricoNota: async (req, res) => {
    try {
      const { notaId } = req.params;
      const historico = await prisma.tb_historico_notas.findMany({
        where: { codigo_Nota: parseInt(notaId) },
        orderBy: { dataAlteracao: 'desc' }
      });

      const historicoComUsuarios = historico.map(item => ({
        ...item, tb_utilizadores: { nome: `Usuário ${item.alteradoPor}` }
      }));

      res.json({ success: true, data: historicoComUsuarios });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  relatorioNotasTurma: async (req, res) => {
    try {
      const { turmaId, disciplinaId, trimestre } = req.params;
      const { anoLectivo } = req.query;

      const turma = {
        codigo: parseInt(turmaId), designacao: `Turma ${turmaId}`,
        tb_classes: { designacao: "7ª Classe" },
        tb_cursos: { designacao: "I Ciclo do Ensino Secundário" }
      };

      const disciplina = {
        codigo: parseInt(disciplinaId),
        designacao: disciplinaId == 1 ? "Matemática" : disciplinaId == 2 ? "Português" : "Física"
      };

      const notas = await prisma.tb_notas_alunos.findMany({
        where: { codigo_Turma: parseInt(turmaId), codigo_Disciplina: parseInt(disciplinaId), trimestre: parseInt(trimestre), anoLectivo, status: 'Activo' },
        include: { tb_professores: { select: { nome: true } } },
        orderBy: { codigo_Aluno: 'asc' }
      });

      const alunosNomes = {
        1: 'Pedro Sebastião Paulo', 2: 'Maria Antónia Silva', 3: 'João Carlos Mateus',
        4: 'Ana Beatriz Santos', 5: 'Carlos Eduardo Lima'
      };

      const notasComAlunos = notas.map(nota => ({
        ...nota, tb_alunos: { codigo: nota.codigo_Aluno, nome: alunosNomes[nota.codigo_Aluno] || `Aluno ${nota.codigo_Aluno}` }
      }));

      const totalAlunos = notasComAlunos.length;
      const aprovados = notasComAlunos.filter(nota => nota.classificacao === 'Aprovado').length;
      const reprovados = notasComAlunos.filter(nota => nota.classificacao === 'Reprovado').length;
      const pendentes = notasComAlunos.filter(nota => nota.classificacao === 'Pendente').length;
      const medias = notasComAlunos.filter(nota => nota.mediaTrimestre !== null).map(nota => nota.mediaTrimestre);
      const mediaGeral = medias.length > 0 ? medias.reduce((sum, media) => sum + media, 0) / medias.length : 0;

      res.json({
        success: true,
        data: {
          turma, disciplina, trimestre: parseInt(trimestre), anoLectivo, notas: notasComAlunos,
          estatisticas: {
            totalAlunos, aprovados, reprovados, pendentes,
            mediaGeral: parseFloat(mediaGeral.toFixed(2)),
            percentualAprovacao: totalAlunos > 0 ? parseFloat(((aprovados / totalAlunos) * 100).toFixed(2)) : 0
          }
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Erro interno do servidor', error: error.message });
    }
  },

  recalcularMediasExistentes: async (req, res) => {
    try {
      console.log('🔄 Iniciando recálculo de médias...');
      
      // Buscar todas as notas que têm as 3 notas preenchidas mas média nula
      const notasParaRecalcular = await prisma.tb_notas_alunos.findMany({
        where: {
          notaMAC: { not: null },
          notaPP: { not: null },
          notaPT: { not: null },
          OR: [
            { mediaTrimestre: null },
            { classificacao: null }
          ]
        }
      });

      console.log(`📊 Encontradas ${notasParaRecalcular.length} notas para recalcular`);

      let recalculadas = 0;
      
      for (const nota of notasParaRecalcular) {
        const mediaTrimestre = calcularMediaTrimestre(nota.notaMAC, nota.notaPP, nota.notaPT);
        const classificacao = determinarClassificacao(mediaTrimestre);
        
        if (mediaTrimestre !== null) {
          await prisma.tb_notas_alunos.update({
            where: { codigo: nota.codigo },
            data: {
              mediaTrimestre,
              classificacao
            }
          });
          recalculadas++;
          console.log(`✅ Recalculada nota ${nota.codigo}: MAC=${nota.notaMAC}, PP=${nota.notaPP}, PT=${nota.notaPT} → Média=${mediaTrimestre}, Class=${classificacao}`);
        }
      }

      res.json({
        success: true,
        message: `${recalculadas} médias recalculadas com sucesso`,
        data: {
          totalEncontradas: notasParaRecalcular.length,
          recalculadas
        }
      });

    } catch (error) {
      console.error('Erro ao recalcular médias:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }
};

const router = express.Router();

// ===============================================================
// ROTAS DE NOTAS E AVALIAÇÃO
// ===============================================================

/**
 * @route GET /api/notas/periodos
 * @desc Listar períodos de avaliação
 * @access Private
 */
router.get('/periodos', notasController.listarPeriodos);

/**
 * @route POST /api/notas/periodos
 * @desc Criar período de avaliação
 * @access Private
 */
router.post('/periodos', notasController.criarPeriodo);

/**
 * @route GET /api/notas/turmas/:turmaId/alunos
 * @desc Buscar alunos de uma turma para lançamento de notas
 * @access Private
 */
router.get('/turmas/:turmaId/alunos', notasController.buscarAlunosTurma);

/**
 * @route GET /api/notas/turmas/:turmaId/disciplinas/:disciplinaId/trimestres/:trimestre
 * @desc Buscar notas de uma turma/disciplina/trimestre
 * @access Private
 */
router.get('/turmas/:turmaId/disciplinas/:disciplinaId/trimestres/:trimestre', notasController.buscarNotasTurma);

/**
 * @route POST /api/notas/lancar
 * @desc Lançar/atualizar nota de um aluno
 * @access Private
 */
router.post('/lancar', notasController.lancarNota);

/**
 * @route POST /api/notas/lancar-lote
 * @desc Lançar notas em lote para uma turma
 * @access Private
 */
router.post('/lancar-lote', notasController.lancarNotasLote);

/**
 * @route GET /api/notas/:notaId/historico
 * @desc Buscar histórico de alterações de uma nota
 * @access Private
 */
router.get('/:notaId/historico', notasController.buscarHistoricoNota);

/**
 * @route GET /api/notas/relatorio/turmas/:turmaId/disciplinas/:disciplinaId/trimestres/:trimestre
 * @desc Relatório de notas por turma
 * @access Private
 */
router.get('/relatorio/turmas/:turmaId/disciplinas/:disciplinaId/trimestres/:trimestre', notasController.relatorioNotasTurma);

/**
 * @route POST /api/notas/recalcular-medias
 * @desc Recalcular médias de todas as notas existentes
 * @access Private
 */
router.post('/recalcular-medias', notasController.recalcularMediasExistentes);

export default router;
