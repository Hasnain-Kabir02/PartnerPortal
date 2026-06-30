import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileText, Plus, FileDown, X, AlertCircle, CheckCircle, CreditCard, DollarSign } from 'lucide-react';

const Invoices = ({ searchTerm }) => {
  const { user, API_URL } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'paid', 'unpaid'
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [projects, setProjects] = useState([]);
  const [projectMilestones, setProjectMilestones] = useState([]);
  
  // Form fields
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedMilestoneId, setSelectedMilestoneId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [formError, setFormError] = useState('');

  const fetchInvoices = async () => {
    try {
      const res = await fetch(`${API_URL}/projects/all-invoices`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices);
      }
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    if (user?.role !== 'psm') return;
    try {
      const res = await fetch(`${API_URL}/projects`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMilestonesForProject = async (projId) => {
    if (!projId) return;
    try {
      const res = await fetch(`${API_URL}/projects/${projId}/milestones`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProjectMilestones(data.milestones || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchMilestonesForProject(selectedProjectId);
    } else {
      setProjectMilestones([]);
    }
  }, [selectedProjectId]);

  const handlePayInvoice = async (invoiceId) => {
    const confirmation = window.confirm('Proceed with simulated payment for this invoice?');
    if (!confirmation) return;

    try {
      const res = await fetch(`${API_URL}/projects/invoices/${invoiceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'paid' }),
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error('Payment processing failed.');
      }
      
      fetchInvoices(); // Refresh list
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!selectedProjectId || !invoiceNumber || !amount || !dueDate) {
      setFormError('Project, invoice number, amount, and due date are required.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/projects/${selectedProjectId}/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          milestone_id: selectedMilestoneId ? parseInt(selectedMilestoneId) : null,
          invoice_number: invoiceNumber,
          amount: parseFloat(amount),
          due_date: dueDate
        }),
        credentials: 'include',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to issue invoice.');
      }

      // Reset form
      setSelectedProjectId('');
      setSelectedMilestoneId('');
      setInvoiceNumber('');
      setAmount('');
      setDueDate('');
      setShowAddModal(false);
      
      // Refresh list
      fetchInvoices();
    } catch (err) {
      setFormError(err.message);
    }
  };

  // CSV Export Trigger
  const handleExportCSV = () => {
    window.open(`${API_URL}/reports/invoices/csv`, '_blank');
  };

  // Filter & Search Invoices
  const filteredInvoices = invoices.filter(inv => {
    // Status Filter
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
    
    // Search Term Filter
    const term = (searchTerm || '').toLowerCase();
    return (
      inv.invoice_number.toLowerCase().includes(term) ||
      inv.project_name.toLowerCase().includes(term) ||
      inv.client_company.toLowerCase().includes(term) ||
      (inv.milestone_name && inv.milestone_name.toLowerCase().includes(term))
    );
  });

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100">Invoices & Billing</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Review ledger transactions, client payments, and outstanding balances.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 font-bold text-xs rounded-xl hover:bg-gray-50 cursor-pointer transition-colors duration-150"
            title="Download CSV report"
          >
            <FileDown className="w-4 h-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          
          {user.role === 'psm' && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-md cursor-pointer active:scale-[0.98] transition-all duration-150"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Issue Invoice</span>
            </button>
          )}
        </div>
      </div>

      {/* Toolbar filters */}
      <div className="flex gap-2 border-b border-gray-100 dark:border-gray-850 pb-3">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            statusFilter === 'all' ? 'bg-primary/10 text-primary' : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          All Invoices
        </button>
        <button
          onClick={() => setStatusFilter('unpaid')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            statusFilter === 'unpaid' ? 'bg-rose-500/10 text-rose-500' : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          Unpaid
        </button>
        <button
          onClick={() => setStatusFilter('paid')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            statusFilter === 'paid' ? 'bg-green-500/10 text-green-500' : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          Paid
        </button>
      </div>

      {/* Invoices Table */}
      {loading ? (
        <div className="flex items-center justify-center h-96 text-gray-500 dark:text-gray-400">
          Loading billing data...
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-gray-400 dark:text-gray-500 font-semibold">
                  <th className="py-3 px-2">Invoice Number</th>
                  <th className="py-3 px-2">Project</th>
                  <th className="py-3 px-2">Client Company</th>
                  <th className="py-3 px-2">Milestone / Scope</th>
                  <th className="py-3 px-2">Due Date</th>
                  <th className="py-3 px-2">Amount</th>
                  <th className="py-3 px-2">Status</th>
                  {user.role !== 'partner' && <th className="py-3 px-2 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-850">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="text-gray-700 dark:text-gray-300">
                    <td className="py-3.5 px-2 font-bold text-gray-950 dark:text-gray-200 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" />
                      <span>{inv.invoice_number}</span>
                    </td>
                    <td className="py-3.5 px-2">{inv.project_name}</td>
                    <td className="py-3.5 px-2 font-semibold">{inv.client_company}</td>
                    <td className="py-3.5 px-2 text-gray-400 dark:text-gray-500">{inv.milestone_name || 'Project-wide'}</td>
                    <td className="py-3.5 px-2">{new Date(inv.due_date).toLocaleDateString()}</td>
                    <td className="py-3.5 px-2 font-bold text-gray-900 dark:text-gray-100">{formatCurrency(inv.amount)}</td>
                    <td className="py-3.5 px-2">
                      <span className={`px-2 py-0.5 border rounded font-semibold text-[10px] uppercase ${
                        inv.status === 'paid'
                          ? 'bg-green-500/10 text-green-500 border-green-500/20'
                          : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    {user.role !== 'partner' && (
                      <td className="py-3.5 px-2 text-right">
                        {inv.status === 'unpaid' && (
                          <button
                            onClick={() => handlePayInvoice(inv.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/30 rounded-lg text-[10px] font-bold cursor-pointer transition-all duration-150"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{user.role === 'client' ? 'Pay Now' : 'Mark Paid'}</span>
                          </button>
                        )}
                        {inv.status === 'paid' && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-green-500 font-bold px-2.5">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Paid</span>
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {filteredInvoices.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-gray-450 dark:text-gray-550">
                      No invoices found matching criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Invoice Modal */}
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
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Issue Milestone Invoice</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Request client payments linked to project milestones.</p>
            </div>

            {formError && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateInvoice} className="space-y-4 text-left">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Select Project</label>
                <select
                  required
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                >
                  <option value="">Choose active project...</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.client_company})</option>
                  ))}
                </select>
              </div>

              {selectedProjectId && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Select Milestone / Task (Optional)</label>
                  <select
                    value={selectedMilestoneId}
                    onChange={(e) => setSelectedMilestoneId(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  >
                    <option value="">No specific milestone (Project-wide Billing)</option>
                    {projectMilestones.map(m => (
                      <option key={m.id} value={m.id}>{m.name} (Stage: {m.status})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Invoice Number</label>
                <input
                  type="text"
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="e.g., INV-2026-099"
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Amount ($)</label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="15000"
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-lg shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all duration-150 mt-4"
              >
                Issue Invoice
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoices;
