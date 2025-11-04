import prisma from '../config/database.js';
import { AppError } from '../utils/validation.utils.js';

export class AlunoController {
  static async getPerfil(req, res) {
    try {
      const userId = req.user.codigo;
      
      // Buscar usuário com dados do aluno
      const usuario = await prisma.tb_utilizadores.findUnique({
        where: { codigo: userId },
        include: {
          tb_tipos_utilizador: true,
          aluno: {
            include: {
              tb_matriculas: {
                include: {
                  tb_confirmacoes: {
                    include: {
                      tb_turmas: {
                        include: {
                          tb_classes: true,
                          tb_cursos: true
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (!usuario || !usuario.aluno) {
        throw new AppError('Perfil de aluno não encontrado', 404);
      }

      // Buscar turma através da estrutura: aluno → matriculas → confirmacoes → turma
      if (!usuario.aluno.tb_matriculas || !usuario.aluno.tb_matriculas.tb_confirmacoes || usuario.aluno.tb_matriculas.tb_confirmacoes.length === 0) {
        throw new AppError('Aluno não está matriculado em nenhuma turma', 404);
      }

      // Pegar a primeira confirmação (assumindo que aluno tem uma turma ativa)
      const confirmacao = usuario.aluno.tb_matriculas.tb_confirmacoes[0];
      const turma = confirmacao.tb_turmas;

      // Buscar disciplinas da grade curricular da turma
      const disciplinasGrade = await prisma.tb_grade_curricular.findMany({
        where: {
          codigo_Turma: turma.codigo
        },
        include: {
          tb_disciplinas: true
        }
      });

      const disciplinas = disciplinasGrade.map(grade => grade.tb_disciplinas);

      // Buscar notas do aluno
      const notasAluno = await prisma.tb_notas_alunos.findMany({
        where: {
          codigo_Aluno: usuario.aluno.codigo
        },
        include: {
          tb_disciplinas: true
        }
      });

      // Organizar notas por disciplina e trimestre
      const notasPorDisciplina = {};
      
      disciplinas.forEach(disciplina => {
        notasPorDisciplina[disciplina.codigo] = {
          disciplina: {
            codigo: disciplina.codigo,
            designacao: disciplina.designacao
          },
          trimestre1: { mac: null, pp: null, pt: null, media: null, classificacao: null },
          trimestre2: { mac: null, pp: null, pt: null, media: null, classificacao: null },
          trimestre3: { mac: null, pp: null, pt: null, media: null, classificacao: null },
          mediaFinal: null,
          classificacaoFinal: null
        };
      });

      // Preencher com as notas existentes
      notasAluno.forEach(nota => {
        const disciplinaCodigo = nota.codigo_Disciplina;
        const trimestre = nota.trimestre;
        
        if (notasPorDisciplina[disciplinaCodigo]) {
          const trimestreKey = `trimestre${trimestre}`;
          
          if (notasPorDisciplina[disciplinaCodigo][trimestreKey]) {
            // Usar os campos corretos da tabela tb_notas_alunos
            notasPorDisciplina[disciplinaCodigo][trimestreKey] = {
              mac: nota.notaMAC,
              pp: nota.notaPP,
              pt: nota.notaPT,
              media: nota.mediaTrimestre,
              classificacao: nota.classificacao
            };
          }
        }
      });

      // Calcular média final para cada disciplina (média das médias dos trimestres)
      Object.keys(notasPorDisciplina).forEach(disciplinaCodigo => {
        const disciplina = notasPorDisciplina[disciplinaCodigo];
        const medias = [
          disciplina.trimestre1.media,
          disciplina.trimestre2.media,
          disciplina.trimestre3.media
        ].filter(media => media !== null && !isNaN(media));
        
        if (medias.length > 0) {
          // Calcular média final (média das médias dos trimestres)
          disciplina.mediaFinal = Math.round((medias.reduce((sum, media) => sum + media, 0) / medias.length) * 100) / 100;
          
          // Determinar classificação baseada na média final
          disciplina.classificacaoFinal = obterClassificacao(disciplina.mediaFinal);
          
          // Determinar aprovação/reprovação (>=10 = Aprovado, <10 = Reprovado)
          disciplina.aprovacao = disciplina.mediaFinal >= 10 ? 'Aprovado' : 'Reprovado';
        } else {
          disciplina.mediaFinal = null;
          disciplina.classificacaoFinal = null;
          disciplina.aprovacao = null;
        }
      });

      // Buscar estado financeiro
      const pagamentos = await prisma.tb_pagamentos.findMany({
        where: {
          codigo_Aluno: usuario.aluno.codigo
        },
        orderBy: {
          data: 'desc'
        }
      });

      const totalPago = pagamentos.reduce((sum, pag) => sum + (pag.total || 0), 0);
      const saldoAtual = usuario.aluno.saldo || 0;
      const totalDevido = Math.max(0, -saldoAtual); // Se saldo negativo, é o que deve

      const ultimoPagamento = pagamentos.length > 0 ? {
        data: pagamentos[0].data,
        valor: pagamentos[0].total || 0,
        descricao: pagamentos[0].mes || 'Pagamento'
      } : undefined;

      const estadoFinanceiro = {
        saldo: saldoAtual,
        totalPago,
        totalDevido,
        ultimoPagamento
      };

      // Montar resposta
      const perfilData = {
        usuario: {
          codigo: usuario.codigo,
          nome: usuario.nome,
          user: usuario.user,
          tipo: usuario.tb_tipos_utilizador.designacao
        },
        aluno: {
          codigo: usuario.aluno.codigo,
          nome: usuario.aluno.nome,
          email: usuario.aluno.email,
          telefone: usuario.aluno.telefone,
          dataNascimento: usuario.aluno.dataNascimento,
          sexo: usuario.aluno.sexo,
          saldo: usuario.aluno.saldo
        },
        turma: {
          codigo: turma.codigo,
          designacao: turma.designacao,
          classe: {
            codigo: turma.tb_classes.codigo,
            designacao: turma.tb_classes.designacao
          },
          curso: {
            codigo: turma.tb_cursos.codigo,
            designacao: turma.tb_cursos.designacao
          }
        },
        disciplinas,
        notas: Object.values(notasPorDisciplina),
        estadoFinanceiro
      };

      res.json({
        success: true,
        data: perfilData
      });

    } catch (error) {
      console.error('Erro ao buscar perfil do aluno:', error);
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({
          success: false,
          message: error.message
        });
      }
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }
}

// Função auxiliar para determinar classificação baseada na nota
function obterClassificacao(nota) {
  if (nota === null || nota === undefined) return null;
  if (nota >= 17) return 'Excelente';
  if (nota >= 14) return 'Muito Bom';
  if (nota >= 12) return 'Bom';
  if (nota >= 10) return 'Suficiente';
  return 'Insuficiente';
}
