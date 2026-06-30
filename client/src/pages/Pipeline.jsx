import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Search, Filter, RefreshCw, X, AlertCircle } from 'lucide-react';

const Pipeline = ({ searchTerm }) => {
  const { user, API_URL } = useAuth();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [partners, setPartners] = useState([]); // For PSM to assign referrer
  
  // Form fields
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadValue, setLeadValue] = useState('');
  const [leadReferrer, setLeadReferrer] = useState('');
  const [formError, setFormError] = useState('');

  const columns = [
    { id: 'EOI', title: 'EOI', color: 'bg-indigo-500' },
    { id: 'Qualified', title: 'Qualified', color: 'bg-blue-500' },
    { id: 'Proposition', title: 'Proposition', color: 'bg-yellow-500' },
    { id: 'Hold', title: 'Hold', color: 'bg-orange-500' },
    { id: 'Won', title: 'Won', color: 'bg-green-500' },
    { id: 'Lost', title: 'Lost', color: 'bg-red-500' }
  ];

  const fetchLeads = async () => {
    try {
      const res = await fetch(`${API_URL}/leads`, { credentials: 'include' });
      if (res.ok) {
        const result = await res.json();
        setLeads(result.leads);
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPartners = async () => {
    if (user?.role !== 'psm') return;
    try {
      const res = await fetch(`${API_URL}/dashboard`, { credentials: 'include' });
      if (res.ok) {
        const result = await res.json();
        setPartners(result.partners || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchLeads();
    fetchPartners();
  }, []);

  // HTML5 Drag & Drop handlers
  const handleDragStart = (e, leadId) => {
    e.dataTransfer.setData('text/plain', leadId.toString());
    e.currentTarget.classList.add('dragging');
  };

  const handleDragEnd = (e) => {
    e.currentTarget.classList.remove('dragging');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    const leadId = parseInt(e.dataTransfer.getData('text/plain'));
    if (!leadId) return;

    // Find the dragged lead
    const draggedLead = leads.find(l => l.id === leadId);
    if (!draggedLead || draggedLead.status === targetStatus) return;

    // Optimistically update status locally
    const originalLeads = [...leads];
    setLeads(leads.map(l => l.id === leadId ? { ...l, status: targetStatus, updated_at: new Date() } : l));

    try {
      const res = await fetch(`${API_URL}/leads/${leadId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetStatus }),
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error('Failed to update status');
      }
      
      // Trigger list refresh to sync lead score and project generations
      fetchLeads();
    } catch (err) {
      console.error(err);
      // Revert if error
      setLeads(originalLeads);
    }
  };

  const handleAddLead = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!leadName || !leadEmail || !leadCompany) {
      setFormError('Name, email, and company are required.');
      return;
    }

    try {
      const bodyData = {
        name: leadName,
        email: leadEmail,
        phone: leadPhone,
        company: leadCompany,
        value: leadValue ? parseFloat(leadValue) : 0,
      };

      if (user.role === 'psm' && leadReferrer) {
        bodyData.referrer_id = parseInt(leadReferrer);
      }

      const res = await fetch(`${API_URL}/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
        credentials: 'include',
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to create lead.');
      }

      // Reset form
      setLeadName('');
      setLeadEmail('');
      setLeadPhone('');
      setLeadCompany('');
      setLeadValue('');
      setLeadReferrer('');
      setShowAddModal(false);
      
      // Refresh list
      fetchLeads();
    } catch (err) {
      setFormError(err.message);
    }
  };

  // Filter leads by search term
  const filteredLeads = leads.filter(lead => {
    const term = (searchTerm || '').toLowerCase();
    return (
      lead.company.toLowerCase().includes(term) ||
      lead.name.toLowerCase().includes(term) ||
      lead.email.toLowerCase().includes(term)
    );
  });

  const getLeadsByStatus = (status) => {
    return filteredLeads.filter(l => l.status === status);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6 text-left relative min-h-[calc(100vh-10rem)]">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100 font-sans">Sales Pipeline</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Drag and drop leads between columns to update status.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchLeads}
            className="p-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:text-primary cursor-pointer transition-colors duration-150"
            title="Refresh pipeline"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-md cursor-pointer active:scale-[0.98] transition-all duration-150"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Register Lead</span>
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="flex items-center justify-center h-96 text-gray-500 dark:text-gray-400">
          Loading pipeline...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 overflow-x-auto pb-4">
          {columns.map((col) => {
            const colLeads = getLeadsByStatus(col.id);
            const totalValue = colLeads.reduce((sum, l) => sum + parseFloat(l.value || 0), 0);

            return (
              <div
                key={col.id}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, col.id)}
                className="bg-gray-50/50 dark:bg-gray-900/10 border border-gray-150 dark:border-gray-800/80 rounded-2xl p-3 flex flex-col min-w-[200px] h-[550px] overflow-hidden"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between border-b border-gray-200/50 dark:border-gray-850 pb-2 mb-3">
                  <div className="flex items-center gap-2 text-left">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.color}`}></span>
                    <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200">{col.title}</h3>
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 bg-gray-150/50 dark:bg-gray-800 px-1.5 py-0.5 rounded-full">
                    {colLeads.length}
                  </span>
                </div>
                
                {/* Column Total Value */}
                {totalValue > 0 && (
                  <div className="text-[10px] text-left text-gray-400 dark:text-gray-500 font-semibold mb-3 px-1">
                    Value: <span className="text-gray-800 dark:text-gray-300">{formatCurrency(totalValue)}</span>
                  </div>
                )}

                {/* Cards Container */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, lead.id)}
                      onDragEnd={handleDragEnd}
                      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800/80 rounded-xl p-3 shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/40 dark:hover:border-primary/40 transition-all duration-200 select-none text-left space-y-2 group"
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-100 group-hover:text-primary leading-tight line-clamp-1">{lead.company}</span>
                        {lead.lead_score > 0 && (
                          <span className="text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 px-1 rounded">
                            {lead.lead_score}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 space-y-0.5">
                        <p className="truncate">Ref: {lead.name}</p>
                        {lead.value > 0 && (
                          <p className="font-semibold text-gray-800 dark:text-gray-300">
                            {formatCurrency(lead.value)}
                          </p>
                        )}
                      </div>
                      {lead.referrer_name && (
                        <div className="pt-1.5 border-t border-gray-100 dark:border-gray-850 flex items-center justify-between text-[9px] text-gray-400 dark:text-gray-500">
                          <span className="truncate">Ref: {lead.referrer_name}</span>
                        </div>
                      )}
                    </div>
                  ))}
                  {colLeads.length === 0 && (
                    <div className="h-28 flex items-center justify-center text-[10px] text-gray-400 dark:text-gray-500 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
                      Empty column
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-md p-6 relative shadow-2xl space-y-4">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-left">
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Register New Lead</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Submit pipeline data for enterprise engagement.</p>
            </div>

            {formError && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddLead} className="space-y-4 text-left">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Company Name</label>
                <input
                  type="text"
                  required
                  value={leadCompany}
                  onChange={(e) => setLeadCompany(e.target.value)}
                  placeholder="Acme Corp"
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Contact Name</label>
                  <input
                    type="text"
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="John Doe"
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Estimated Value ($)</label>
                  <input
                    type="number"
                    value={leadValue}
                    onChange={(e) => setLeadValue(e.target.value)}
                    placeholder="50000"
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Email Address</label>
                  <input
                    type="email"
                    required
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    placeholder="jdoe@acme.com"
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Phone (Optional)</label>
                  <input
                    type="text"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="555-0199"
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>

              {user.role === 'psm' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Referring Partner (Optional)</label>
                  <select
                    value={leadReferrer}
                    onChange={(e) => setLeadReferrer(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  >
                    <option value="">No Referrer (Direct Lead)</option>
                    {partners.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-lg shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all duration-150 mt-4"
              >
                Register Lead
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pipeline;
