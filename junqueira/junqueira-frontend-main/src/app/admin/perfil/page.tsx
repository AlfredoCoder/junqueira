"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  GraduationCap, 
  BookOpen, 
  School, 
  Lock, 
  Eye, 
  EyeOff,
  Calendar,
  Mail,
  Phone,
  MapPin,
  DollarSign,
  FileText,
  Award
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '@/utils/api.utils';

interface Disciplina {
  codigo: number;
  designacao: string;
}

interface NotaTrimestre {
  mac: number | null;
  pp: number | null;
  pt: number | null;
  media: number | null;
  classificacao: string | null;
}

interface NotaDisciplina {
  disciplina: Disciplina;
  trimestre1: NotaTrimestre;
  trimestre2: NotaTrimestre;
  trimestre3: NotaTrimestre;
  mediaFinal: number | null;
  classificacaoFinal: string | null;
  aprovacao: string | null;
}

interface EstadoFinanceiro {
  saldo: number;
  totalPago: number;
  totalDevido: number;
  ultimoPagamento?: {
    data: string;
    valor: number;
    descricao: string;
  };
}

interface Aluno {
  codigo: number;
  nome: string;
  email?: string;
  telefone?: string;
  dataNascimento?: string;
  sexo?: string;
  saldo?: number;
}

interface Turma {
  codigo: number;
  designacao: string;
  classe: {
    codigo: number;
    designacao: string;
  };
  curso: {
    codigo: number;
    designacao: string;
  };
}

interface Usuario {
  codigo: number;
  nome: string;
  user: string;
  tipo: string;
}

interface PerfilAlunoData {
  usuario: Usuario;
  aluno: Aluno;
  turma: Turma;
  disciplinas: Disciplina[];
  notas: NotaDisciplina[];
  estadoFinanceiro: EstadoFinanceiro;
}

export default function PerfilAlunoPage() {
  const [perfil, setPerfil] = useState<PerfilAlunoData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('informacoes');
  const [alterandoSenha, setAlterandoSenha] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);

  useEffect(() => {
    carregarPerfil();
  }, []);

  const carregarPerfil = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/aluno/perfil');
      
      if (response.data.success) {
        setPerfil(response.data.data);
      } else {
        toast.error('Erro ao carregar perfil');
      }
    } catch (error: any) {
      console.error('Erro ao carregar perfil:', error);
      toast.error(error?.response?.data?.message || 'Erro ao carregar perfil');
    } finally {
      setLoading(false);
    }
  };

  const alterarSenha = async () => {
    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      toast.error('Todos os campos são obrigatórios');
      return;
    }

    if (novaSenha !== confirmarSenha) {
      toast.error('Nova senha e confirmação não coincidem');
      return;
    }

    if (novaSenha.length < 6) {
      toast.error('Nova senha deve ter pelo menos 6 caracteres');
      return;
    }

    try {
      setAlterandoSenha(true);
      const response = await api.put('/api/auth/integrated/change-password', {
        senhaAtual,
        novaSenha
      });

      if (response.data.success) {
        toast.success('Senha alterada com sucesso');
        setSenhaAtual('');
        setNovaSenha('');
        setConfirmarSenha('');
      } else {
        toast.error(response.data.message || 'Erro ao alterar senha');
      }
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      toast.error(error?.response?.data?.message || 'Erro ao alterar senha');
    } finally {
      setAlterandoSenha(false);
    }
  };

  const formatarNota = (nota: number | null): string => {
    return nota !== null ? nota.toFixed(1) : '-';
  };

  const obterCorClassificacao = (classificacao: string | null): string => {
    if (!classificacao) return 'text-gray-500';
    
    switch (classificacao.toLowerCase()) {
      case 'excelente':
        return 'text-green-600 font-semibold';
      case 'muito bom':
        return 'text-blue-600 font-semibold';
      case 'bom':
        return 'text-yellow-600 font-semibold';
      case 'suficiente':
        return 'text-orange-600 font-semibold';
      case 'insuficiente':
        return 'text-red-600 font-semibold';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!perfil) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-gray-500">Perfil não encontrado</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <User className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Meu Perfil - Aluno</h1>
          <p className="text-gray-600">Visualize suas informações acadêmicas e notas</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="informacoes">Informações</TabsTrigger>
          <TabsTrigger value="financeiro">Estado Financeiro</TabsTrigger>
          <TabsTrigger value="notas">Visualizar Notas</TabsTrigger>
          <TabsTrigger value="seguranca">Segurança</TabsTrigger>
        </TabsList>

        <TabsContent value="informacoes" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Informações do Usuário */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Dados Pessoais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700">Nome Completo</Label>
                  <p className="text-gray-900 font-medium">{perfil.aluno.nome}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Nome de Usuário</Label>
                  <p className="text-gray-900">{perfil.usuario.user}</p>
                </div>
                {perfil.aluno.email && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Email</Label>
                    <p className="text-gray-900">{perfil.aluno.email}</p>
                  </div>
                )}
                {perfil.aluno.telefone && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Telefone</Label>
                    <p className="text-gray-900">{perfil.aluno.telefone}</p>
                  </div>
                )}
                {perfil.aluno.dataNascimento && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Data de Nascimento</Label>
                    <p className="text-gray-900">
                      {new Date(perfil.aluno.dataNascimento).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                )}
                {perfil.aluno.sexo && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Sexo</Label>
                    <p className="text-gray-900">{perfil.aluno.sexo}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Informações Acadêmicas */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Dados Acadêmicos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700">Turma</Label>
                  <p className="text-gray-900 font-medium">{perfil.turma.designacao}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Classe</Label>
                  <p className="text-gray-900">{perfil.turma.classe.designacao}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Curso</Label>
                  <p className="text-gray-900">{perfil.turma.curso.designacao}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Tipo de Usuário</Label>
                  <Badge variant="outline" className="mt-1">
                    {perfil.usuario.tipo}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="financeiro" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Estado Financeiro
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <DollarSign className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Saldo Atual</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {perfil.estadoFinanceiro.saldo.toLocaleString('pt-BR', { 
                      style: 'currency', 
                      currency: 'AOA' 
                    })}
                  </p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <Award className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Total Pago</p>
                  <p className="text-2xl font-bold text-green-600">
                    {perfil.estadoFinanceiro.totalPago.toLocaleString('pt-BR', { 
                      style: 'currency', 
                      currency: 'AOA' 
                    })}
                  </p>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <FileText className="h-8 w-8 text-red-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Total Devido</p>
                  <p className="text-2xl font-bold text-red-600">
                    {perfil.estadoFinanceiro.totalDevido.toLocaleString('pt-BR', { 
                      style: 'currency', 
                      currency: 'AOA' 
                    })}
                  </p>
                </div>
              </div>

              {perfil.estadoFinanceiro.ultimoPagamento && (
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold mb-2">Último Pagamento</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Data:</span> {' '}
                      {new Date(perfil.estadoFinanceiro.ultimoPagamento.data).toLocaleDateString('pt-BR')}
                    </div>
                    <div>
                      <span className="font-medium">Valor:</span> {' '}
                      {perfil.estadoFinanceiro.ultimoPagamento.valor.toLocaleString('pt-BR', { 
                        style: 'currency', 
                        currency: 'AOA' 
                      })}
                    </div>
                    <div>
                      <span className="font-medium">Descrição:</span> {' '}
                      {perfil.estadoFinanceiro.ultimoPagamento.descricao}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notas" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Minhas Notas - {perfil.turma.classe.designacao} ({perfil.turma.curso.designacao})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border border-gray-300 p-3 text-left font-semibold">Disciplina</th>
                      <th className="border border-gray-300 p-2 text-center font-semibold" colSpan={5}>1º Trimestre</th>
                      <th className="border border-gray-300 p-2 text-center font-semibold" colSpan={5}>2º Trimestre</th>
                      <th className="border border-gray-300 p-2 text-center font-semibold" colSpan={5}>3º Trimestre</th>
                      <th className="border border-gray-300 p-2 text-center font-semibold" colSpan={3}>Final</th>
                    </tr>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-300 p-2"></th>
                      <th className="border border-gray-300 p-1 text-xs">MAC</th>
                      <th className="border border-gray-300 p-1 text-xs">PP</th>
                      <th className="border border-gray-300 p-1 text-xs">PT</th>
                      <th className="border border-gray-300 p-1 text-xs">Média</th>
                      <th className="border border-gray-300 p-1 text-xs">Class.</th>
                      <th className="border border-gray-300 p-1 text-xs">MAC</th>
                      <th className="border border-gray-300 p-1 text-xs">PP</th>
                      <th className="border border-gray-300 p-1 text-xs">PT</th>
                      <th className="border border-gray-300 p-1 text-xs">Média</th>
                      <th className="border border-gray-300 p-1 text-xs">Class.</th>
                      <th className="border border-gray-300 p-1 text-xs">MAC</th>
                      <th className="border border-gray-300 p-1 text-xs">PP</th>
                      <th className="border border-gray-300 p-1 text-xs">PT</th>
                      <th className="border border-gray-300 p-1 text-xs">Média</th>
                      <th className="border border-gray-300 p-1 text-xs">Class.</th>
                      <th className="border border-gray-300 p-1 text-xs">Média Final</th>
                      <th className="border border-gray-300 p-1 text-xs">Class. Final</th>
                      <th className="border border-gray-300 p-1 text-xs">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {perfil.disciplinas.map((disciplina) => {
                      const notaDisciplina = perfil.notas.find(n => n.disciplina.codigo === disciplina.codigo);
                      
                      return (
                        <tr key={disciplina.codigo} className="hover:bg-gray-50">
                          <td className="border border-gray-300 p-3 font-medium">{disciplina.designacao}</td>
                          
                          {/* 1º Trimestre */}
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre1.mac || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre1.pp || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre1.pt || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm font-semibold">
                            {formatarNota(notaDisciplina?.trimestre1.media || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-xs">
                            <span className={obterCorClassificacao(notaDisciplina?.trimestre1.classificacao || null)}>
                              {notaDisciplina?.trimestre1.classificacao || '-'}
                            </span>
                          </td>
                          
                          {/* 2º Trimestre */}
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre2.mac || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre2.pp || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre2.pt || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm font-semibold">
                            {formatarNota(notaDisciplina?.trimestre2.media || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-xs">
                            <span className={obterCorClassificacao(notaDisciplina?.trimestre2.classificacao || null)}>
                              {notaDisciplina?.trimestre2.classificacao || '-'}
                            </span>
                          </td>
                          
                          {/* 3º Trimestre */}
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre3.mac || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre3.pp || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm">
                            {formatarNota(notaDisciplina?.trimestre3.pt || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-sm font-semibold">
                            {formatarNota(notaDisciplina?.trimestre3.media || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-xs">
                            <span className={obterCorClassificacao(notaDisciplina?.trimestre3.classificacao || null)}>
                              {notaDisciplina?.trimestre3.classificacao || '-'}
                            </span>
                          </td>
                          
                          {/* Final */}
                          <td className="border border-gray-300 p-2 text-center text-sm font-bold text-blue-600">
                            {formatarNota(notaDisciplina?.mediaFinal || null)}
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-xs">
                            <span className={obterCorClassificacao(notaDisciplina?.classificacaoFinal || null)}>
                              {notaDisciplina?.classificacaoFinal || '-'}
                            </span>
                          </td>
                          <td className="border border-gray-300 p-2 text-center text-xs font-semibold">
                            <span className={notaDisciplina?.aprovacao === 'Aprovado' ? 'text-green-600 bg-green-100 px-2 py-1 rounded' : notaDisciplina?.aprovacao === 'Reprovado' ? 'text-red-600 bg-red-100 px-2 py-1 rounded' : 'text-gray-500'}>
                              {notaDisciplina?.aprovacao || '-'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              
              <div className="mt-4 text-sm text-gray-600">
                <p><strong>Legenda:</strong></p>
                <p>MAC - Média de Avaliação Contínua | PP - Prova Parcial | PT - Prova Trimestral</p>
                <p><strong>Situação:</strong> <span className="text-green-600">Aprovado</span> (≥10) | <span className="text-red-600">Reprovado</span> (&lt;10)</p>
                <p>As notas são atualizadas automaticamente quando os professores lançam as avaliações.</p>
                <p>A média final é calculada como a média das médias dos trimestres.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="seguranca" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Alterar Senha
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="senhaAtual">Senha Atual</Label>
                <div className="relative">
                  <Input
                    id="senhaAtual"
                    type={mostrarSenhaAtual ? "text" : "password"}
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    placeholder="Digite sua senha atual"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setMostrarSenhaAtual(!mostrarSenhaAtual)}
                  >
                    {mostrarSenhaAtual ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="novaSenha">Nova Senha</Label>
                <div className="relative">
                  <Input
                    id="novaSenha"
                    type={mostrarNovaSenha ? "text" : "password"}
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    placeholder="Digite a nova senha (mín. 6 caracteres)"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setMostrarNovaSenha(!mostrarNovaSenha)}
                  >
                    {mostrarNovaSenha ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmarSenha">Confirmar Nova Senha</Label>
                <div className="relative">
                  <Input
                    id="confirmarSenha"
                    type={mostrarConfirmarSenha ? "text" : "password"}
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Confirme a nova senha"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setMostrarConfirmarSenha(!mostrarConfirmarSenha)}
                  >
                    {mostrarConfirmarSenha ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <Button 
                onClick={alterarSenha}
                disabled={alterandoSenha || !senhaAtual || !novaSenha || !confirmarSenha}
                className="w-full"
              >
                {alterandoSenha ? 'Alterando...' : 'Alterar Senha'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
