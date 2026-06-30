import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileCheck, FileDown, Plus, AlertCircle, CheckCircle, Clock } from 'lucide-react';

const Agreements = () => {
  const { user, API_URL } = useAuth();
  const [agreements, setAgreements] = useState([]);
  const [selectedAgreement, setSelectedAgreement] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Drafting new agreement (PSM only)
  const [partners, setPartners] = useState([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [agreementText, setAgreementText] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [error, setError] = useState('');

  const fetchAgreements = async () => {
    try {
      const res = await fetch(`${API_URL}/agreements`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setAgreements(data.agreements);
        if (data.agreements.length > 0) {
          setSelectedAgreement(data.agreements[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch agreements:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPartners = async () => {
    if (user?.role !== 'psm') return;
    try {
      const res = await fetch(`${API_URL}/dashboard`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        // Filter out partners that already have agreements to keep it simple, or just list all
        setPartners(data.partners || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAgreements();
    fetchPartners();
  }, []);

  const handleSignAgreement = async (id) => {
    const confirmSign = window.confirm('Do you agree to the terms and wish to sign this contract?');
    if (!confirmSign) return;

    try {
      const res = await fetch(`${API_URL}/agreements/${id}/sign`, {
        method: 'PATCH',
        credentials: 'include',
      });

      if (res.ok) {
        fetchAgreements(); // Reload agreements
      } else {
        const data = await res.json();
        throw new Error(data.message || 'Signature failed.');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateAgreement = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedPartnerId || !agreementText) {
      setError('Please select a partner and enter agreement text.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/agreements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partner_id: parseInt(selectedPartnerId),
          agreement_text: agreementText
        }),
        credentials: 'include',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to issue agreement.');
      }

      setIsDrafting(false);
      setSelectedPartnerId('');
      setAgreementText('');
      fetchAgreements();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLoadDraftTemplate = () => {
    const partnerName = partners.find(p => p.id === parseInt(selectedPartnerId))?.name || '[Partner Name]';
    setAgreementText(`
<h2>Betopia Partnership Referral Agreement</h2>
<p>This Referral Agreement is entered into by and between <strong>Betopia Limited</strong> ("Company") and <strong>${partnerName}</strong> ("Partner").</p>

<h3>1. Commission Structure</h3>
<p>Partner is eligible to receive a referral commission of <strong>10%</strong> on any gross project revenue received from Client Leads referred by Partner that transition to "Won" status and result in paid invoices.</p>

<h3>2. Payment Terms</h3>
<p>Commission payments will be processed within thirty (30) days following the receipt of cleared funds by Betopia from the client invoice associated with the milestone.</p>

<h3>3. Relationship of Parties</h3>
<p>The relationship between the parties is that of independent contractors. Nothing in this agreement shall be construed to create an agency, employer-employee, or joint venture relationship.</p>
    `.trim());
  };

  // Download Agreement DDoc
  const handleDownloadAgreement = (id) => {
    window.open(`${API_URL}/agreements/${id}/download`, '_blank');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500 dark:text-gray-400">
        Loading agreements...
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-10rem)] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden bg-white dark:bg-[#111827]/30 backdrop-blur-md">
      {/* Left panel listing agreements */}
      <div className="w-1/3 border-r border-gray-200 dark:border-gray-800 flex flex-col bg-gray-50/50 dark:bg-gray-900/10">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between text-left">
          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-primary" />
            <span>Agreements Ledger</span>
          </h2>
          {user.role === 'psm' && (
            <button
              onClick={() => {
                setIsDrafting(true);
                setSelectedAgreement(null);
              }}
              className="p-1 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-lg cursor-pointer transition-colors"
              title="Draft agreement"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-850">
          {agreements.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-400 dark:text-gray-500">
              No agreements created.
            </div>
          ) : (
            agreements.map((ag) => (
              <button
                key={ag.id}
                onClick={() => {
                  setSelectedAgreement(ag);
                  setIsDrafting(false);
                }}
                className={`w-full text-left p-4 hover:bg-gray-100 dark:hover:bg-gray-800/40 transition-colors duration-150 flex flex-col gap-1 cursor-pointer ${
                  selectedAgreement?.id === ag.id && !isDrafting ? 'bg-primary/5 dark:bg-primary/5 border-l-4 border-primary' : 'border-l-4 border-transparent'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
                    {user.role === 'psm' ? ag.partner_name : 'Betopia Ltd.'}
                  </span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded capitalize ${
                    ag.status === 'signed' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                  }`}>
                    {ag.status}
                  </span>
                </div>
                <span className="text-[10px] text-gray-500 dark:text-gray-400">Created: {new Date(ag.created_at).toLocaleDateString()}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right panel viewing / drafting agreements */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#090d16]/30 overflow-y-auto">
        {isDrafting && user.role === 'psm' ? (
          /* Drafting Form */
          <div className="p-6 space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4">
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Draft Partner Agreement</h3>
              <button 
                onClick={() => setIsDrafting(false)}
                className="text-xs text-gray-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateAgreement} className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Select Partner</label>
                <div className="flex gap-3">
                  <select
                    required
                    value={selectedPartnerId}
                    onChange={(e) => setSelectedPartnerId(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  >
                    <option value="">Select agency partner...</option>
                    {partners.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.email})</option>
                    ))}
                  </select>
                  {selectedPartnerId && (
                    <button
                      type="button"
                      onClick={handleLoadDraftTemplate}
                      className="px-3 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Load Template
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Agreement Text (HTML supported)</label>
                <textarea
                  required
                  value={agreementText}
                  onChange={(e) => setAgreementText(e.target.value)}
                  placeholder="Draft terms and conditions here..."
                  rows="12"
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200 font-mono resize-y"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-lg shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all duration-150 mt-4"
              >
                Issue Partnership Agreement
              </button>
            </form>
          </div>
        ) : selectedAgreement ? (
          /* Agreement Preview */
          <div className="p-6 text-left flex flex-col justify-between h-full">
            <div>
              {/* Header */}
              <div className="flex justify-between items-start border-b border-gray-100 dark:border-gray-800 pb-4 mb-6">
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    Agreement ID: AGREEMENT-{selectedAgreement.id}
                  </h3>
                  <div className="flex items-center gap-4 text-[10px] text-gray-400 dark:text-gray-500 mt-1 font-semibold">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Created: {new Date(selectedAgreement.created_at).toLocaleDateString()}
                    </span>
                    {selectedAgreement.status === 'signed' && (
                      <span className="flex items-center gap-1 text-green-500">
                        <CheckCircle className="w-3.5 h-3.5" /> Signed: {new Date(selectedAgreement.signed_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDownloadAgreement(selectedAgreement.id)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-900 dark:hover:bg-gray-850 border border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200 text-[10px] font-bold rounded-xl cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Download HTML</span>
                </button>
              </div>

              {/* Embed Document Body */}
              <div 
                className="bg-gray-50/50 dark:bg-gray-900/10 border border-gray-150 dark:border-gray-850 rounded-2xl p-6 overflow-y-auto max-h-[300px] text-xs space-y-4 text-gray-850 dark:text-gray-300 select-text leading-relaxed"
                dangerouslySetInnerHTML={{ __html: selectedAgreement.agreement_text }}
              />
            </div>

            {/* Bottom Actions (Sign Button for Partner) */}
            {user.role === 'partner' && selectedAgreement.status === 'pending' && (
              <div className="mt-8 border-t border-gray-100 dark:border-gray-850 pt-4 flex justify-end">
                <button
                  onClick={() => handleSignAgreement(selectedAgreement.id)}
                  className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-lg shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all duration-150"
                >
                  <FileCheck className="w-4.5 h-4.5 stroke-[2.5]" />
                  <span>Sign Agreement</span>
                </button>
              </div>
            )}

            {selectedAgreement.status === 'signed' && (
              <div className="mt-8 border-t border-gray-150 dark:border-gray-850 pt-4 flex justify-between items-center text-xs text-green-500 font-bold">
                <span>Contract executed and legally binding.</span>
                <span className="px-2 py-0.5 bg-green-500/10 border border-green-500/20 rounded text-[9px] uppercase">Signed</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 p-6">
            <FileCheck className="w-10 h-10 stroke-[1.5] text-primary/30 mb-2" />
            <p className="text-xs font-semibold">Select an agreement from the ledger or click draft to generate a new one.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Agreements;
