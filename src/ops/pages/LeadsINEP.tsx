import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, Building, CheckCircle, Mail, MapPin, KeyRound, User } from 'lucide-react';

interface LeadINEP {
  id: string;
  codigo_inep: string;
  nome_escola: string;
  uf: string;
  municipio: string;
  dependencia_adm: string;
  localizacao: string;
  status: string;
  telefone?: string | null;
}

import { formatarCNPJ, formatarCPF, validarCNPJ, validarCPF } from '../../utils/validators';

export const LeadsINEP: React.FC = () => {
  const [leads, setLeads] = useState<LeadINEP[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('Pendente');
  const [page, setPage] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);
  const ITEMS_PER_PAGE = 50;

  // Conversão
  const [leadSelecionado, setLeadSelecionado] = useState<LeadINEP | null>(null);
  const [formConversao, setFormConversao] = useState({
    cnpj: '',
    nomeGestor: '',
    cpfGestor: '',
    emailGestor: ''
  });
  const [convertendo, setConvertendo] = useState(false);

  // Ao trocar aba ou digitar, reseta a paginação
  useEffect(() => {
    setPage(1);
  }, [filtroStatus]); // A busca manual já reseta no handleSearch

  useEffect(() => {
    carregarLeads();
  }, [filtroStatus, page]);

  const carregarLeads = async () => {
    setLoading(true);
    let query = supabase
      .from('crm_leads_escolas')
      .select('*', { count: 'exact' })
      .eq('status', filtroStatus);

    if (searchTerm) {
      query = query.ilike('nome_escola', `%${searchTerm}%`);
    }

    const from = (page - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (!error && data) {
      setLeads(data);
      if (count !== null) setTotalLeads(count);
    }
    setLoading(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    carregarLeads();
  };

  const abrirModalConversao = (lead: LeadINEP) => {
    setLeadSelecionado(lead);
    setFormConversao({ cnpj: '', nomeGestor: '', cpfGestor: '', emailGestor: '' });
  };

  const fecharModal = () => {
    setLeadSelecionado(null);
  };

  const converterLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadSelecionado) return;
    
    setConvertendo(true);

    if (!validarCNPJ(formConversao.cnpj)) {
      alert('O CNPJ informado é inválido. Por favor, verifique.');
      setConvertendo(false);
      return;
    }

    if (!validarCPF(formConversao.cpfGestor)) {
      alert('O CPF do gestor é inválido. Por favor, verifique.');
      setConvertendo(false);
      return;
    }

    try {
      // 1. Criar a Escola
      const { data: escolaData, error: escolaError } = await supabase
        .from('escolas')
        .insert({
          nome: leadSelecionado.nome_escola,
          cnpj: formConversao.cnpj,
          telefone: leadSelecionado.telefone || null
        })
        .select()
        .single();

      if (escolaError || !escolaData) throw new Error('Erro ao criar escola: ' + (escolaError?.message || ''));

      // 2. Criar Usuário Root (Diretor) via Edge Function
      const { data: funcData, error: funcError } = await supabase.functions.invoke('create-school-user', {
        body: {
          email: formConversao.emailGestor,
          nome: formConversao.nomeGestor,
          cpf: formConversao.cpfGestor,
          escola_id: escolaData.id,
          papel: 'Diretor'
        }
      });

      if (funcError) throw new Error('Erro ao criar usuário: ' + funcError.message);
      if (funcData?.error) throw new Error('Erro ao criar usuário: ' + funcData.error);

      // 3. Atualizar o Lead
      await supabase
        .from('crm_leads_escolas')
        .update({ 
          status: 'Convertido',
          escola_id: escolaData.id
        })
        .eq('id', leadSelecionado.id);

      alert(`Escola ${escolaData.nome} ativada com sucesso! Um e-mail com a senha foi enviado para ${formConversao.emailGestor}.`);
      fecharModal();
      carregarLeads();

    } catch (err: any) {
      alert(err.message || 'Ocorreu um erro na conversão.');
    } finally {
      setConvertendo(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Leads INEP (CRM)</h2>
          <p className="text-sm text-muted-foreground">Base de prospecção de escolas mapeadas no Censo Escolar.</p>
        </div>
      </div>

      <div className="bg-card text-card-foreground p-4 rounded-xl border border-border shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearch} className="flex-1 w-full flex gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome da escola..."
              className="w-full pl-10 pr-4 py-2 border border-input rounded-lg text-sm focus:ring-2 focus:ring-ring bg-transparent text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-accent text-accent-foreground hover:bg-accent/80 font-medium rounded-lg text-sm transition-colors">
            Buscar
          </button>
        </form>
        
        <div className="flex gap-2 w-full md:w-auto">
          <select 
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            className="w-full md:w-auto px-4 py-2 border border-input rounded-lg text-sm bg-background text-foreground"
          >
            <option value="Pendente">Apenas Pendentes (Não Clientes)</option>
            <option value="Convertido">Já Convertidos (Clientes)</option>
          </select>
        </div>
      </div>

      <div className="bg-card text-card-foreground rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/60 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-semibold">INEP</th>
                <th className="px-6 py-4 font-semibold">Nome da Escola</th>
                <th className="px-6 py-4 font-semibold">Localidade</th>
                <th className="px-6 py-4 font-semibold">Dependência</th>
                <th className="px-6 py-4 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Buscando leads no banco...</td></tr>
              ) : leads.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Nenhum lead encontrado com esses filtros.</td></tr>
              ) : (
                leads.map(lead => (
                  <tr key={lead.id} className="border-b border-border last:border-0 hover:bg-muted/60 transition-colors">
                    <td className="px-6 py-4 font-mono text-muted-foreground">{lead.codigo_inep}</td>
                    <td className="px-6 py-4 font-bold text-foreground">{lead.nome_escola}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin size={14} /> {lead.municipio} - {lead.uf}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
                        {lead.dependencia_adm}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {lead.status === 'Convertido' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold text-xs bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 rounded-lg">
                          <CheckCircle size={14} /> Cliente
                        </span>
                      ) : (
                        <button 
                          onClick={() => abrirModalConversao(lead)}
                          className="bg-primary hover:bg-primary/90 text-primary-foreground px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm"
                        >
                          Ativar Cliente
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* PAGINAÇÃO */}
        <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground bg-muted/60">
          <div>
            Mostrando <span className="font-semibold text-foreground">{leads.length}</span> de <span className="font-semibold text-foreground">{totalLeads}</span> escolas
          </div>
          <div className="flex gap-2">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="px-3 py-1.5 border border-input rounded-lg hover:bg-accent disabled:opacity-50 transition-colors font-medium text-foreground shadow-sm"
            >
              Anterior
            </button>
            <button 
              disabled={page * ITEMS_PER_PAGE >= totalLeads}
              onClick={() => setPage(p => p + 1)}
              className="px-3 py-1.5 border border-input rounded-lg hover:bg-accent disabled:opacity-50 transition-colors font-medium text-foreground shadow-sm"
            >
              Próxima
            </button>
          </div>
        </div>
      </div>

      {leadSelecionado && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card text-card-foreground rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-border">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-accent">
              <div>
                <h2 className="text-lg font-bold text-accent-foreground">Converter em Cliente</h2>
                <p className="text-xs text-muted-foreground">Injetar escola no banco oficial do SaaS.</p>
              </div>
              <button onClick={fecharModal} className="text-muted-foreground hover:text-foreground text-2xl leading-none">&times;</button>
            </div>
            
            <form onSubmit={converterLead} className="p-6 space-y-4">
              <div className="p-3 bg-muted/60 border border-border rounded-xl mb-4">
                <p className="text-xs text-muted-foreground mb-1">Escola Selecionada:</p>
                <p className="font-bold text-foreground text-sm flex items-center gap-2"><Building size={16} className="text-muted-foreground dark:text-muted-foreground" /> {leadSelecionado.nome_escola}</p>
                <p className="text-xs text-muted-foreground mt-1">{leadSelecionado.municipio} - {leadSelecionado.uf}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">CNPJ da Escola</label>
                <input
                  required
                  value={formConversao.cnpj}
                  onChange={e => setFormConversao({...formConversao, cnpj: formatarCNPJ(e.target.value)})}
                  className="w-full p-2.5 border border-input rounded-lg focus:ring-2 focus:ring-ring text-sm bg-background text-foreground placeholder:text-muted-foreground"
                  placeholder="00.000.000/0000-00"
                  maxLength={18}
                />
              </div>

              <div className="border-t border-border pt-4 mt-2">
                <h4 className="text-xs font-bold text-muted-foreground uppercase mb-3">Dados do Gestor (1º Acesso)</h4>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1 flex items-center gap-1"><User size={14}/> Nome do Gestor</label>
                    <input
                      required
                      value={formConversao.nomeGestor}
                      onChange={e => setFormConversao({...formConversao, nomeGestor: e.target.value})}
                      className="w-full p-2.5 border border-input rounded-lg focus:ring-2 focus:ring-ring text-sm bg-background text-foreground placeholder:text-muted-foreground"
                      placeholder="Nome completo do diretor"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1 flex items-center gap-1"><KeyRound size={14}/> CPF do Gestor</label>
                    <input
                      required
                      value={formConversao.cpfGestor}
                      onChange={e => setFormConversao({...formConversao, cpfGestor: formatarCPF(e.target.value)})}
                      className="w-full p-2.5 border border-input rounded-lg focus:ring-2 focus:ring-ring text-sm bg-background text-foreground placeholder:text-muted-foreground"
                      placeholder="000.000.000-00"
                      maxLength={14}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1 flex items-center gap-1"><Mail size={14}/> E-mail do Gestor</label>
                    <input
                      required
                      type="email"
                      value={formConversao.emailGestor}
                      onChange={e => setFormConversao({...formConversao, emailGestor: e.target.value})}
                      className="w-full p-2.5 border border-input rounded-lg focus:ring-2 focus:ring-ring text-sm bg-background text-foreground placeholder:text-muted-foreground"
                      placeholder="diretor@escola.com.br"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Uma senha provisória será enviada para este e-mail.</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-end mt-6">
                <button type="button" onClick={fecharModal} className="px-4 py-2 rounded-lg border border-input text-sm font-medium text-foreground hover:bg-muted/60 transition-colors">
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={convertendo} 
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 disabled:opacity-70 flex items-center gap-2 shadow-sm"
                >
                  {convertendo ? 'Criando Conta...' : 'Ativar e Criar Conta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
