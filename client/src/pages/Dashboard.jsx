import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  DollarSign, 
  Handshake, 
  Target, 
  Layers, 
  Users, 
  AlertTriangle, 
  TrendingUp, 
  Calendar, 
  Mail, 
  User, 
  FileText, 
  CheckCircle,
  FileDown
} from 'lucide-react';

const Dashboard = () => {
  const { user, API_URL } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`${API_URL}/dashboard`, { credentials: 'include' });
      if (res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500 dark:text-gray-400">
        Loading dashboard statistics...
      </div>
    );
  }

  if (user?.role === 'psm') {
    const { metrics, partners, atRiskLeads } = data || {};
    return (
      <div className="space-y-6 text-left">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100">Welcome back, {user.name} 👋</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Here is what is happening across your partner networks today.</p>
          </div>
        </div>

        {/* AI Insight Banner */}
        {atRiskLeads && atRiskLeads.length > 0 && (
          <div className="relative overflow-hidden bg-gradient-to-r from-red-500/10 to-orange-500/10 border border-red-500/20 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-500/20 rounded-xl text-red-500">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">Deals Attention Required</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  You have {atRiskLeads.length} referred deals that have been idle for more than 5 days. Suggest following up immediately.
                </p>
              </div>
            </div>
            <button className="flex-shrink-0 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold rounded-xl border border-red-500/30 transition-all duration-150 cursor-pointer">
              Review Pipeline
            </button>
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Total Revenue</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{formatCurrency(metrics?.totalRevenue || 0)}</h3>
              <p className="text-[10px] text-green-500 flex items-center gap-1 font-semibold">
                <TrendingUp className="w-3.5 h-3.5" /> +12.5% vs last month
              </p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Active Projects</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{metrics?.totalProjects || 0}</h3>
              <p className="text-[10px] text-gray-400 dark:text-gray-500">Milestone tasks tracked in portal</p>
            </div>
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <Layers className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Assigned Partners</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{metrics?.totalPartners || 0}</h3>
              <p className="text-[10px] text-gray-400 dark:text-gray-500">Registered agency partners</p>
            </div>
            <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-500">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Mid Section: Chart and Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue Overview (SVG Chart) */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4 mb-4">
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Revenue Trends Overview</h3>
              <span className="text-[10px] text-primary bg-primary/10 border border-primary/20 rounded px-2 py-0.5 font-bold uppercase">Real-Time</span>
            </div>
            <div className="h-48 flex items-end justify-between relative mt-4">
              {/* Custom SVG Line Chart */}
              <svg className="w-full h-full absolute inset-0 overflow-visible" viewBox="0 0 500 120" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Gridlines */}
                <line x1="0" y1="30" x2="500" y2="30" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
                <line x1="0" y1="70" x2="500" y2="70" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
                <line x1="0" y1="100" x2="500" y2="100" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
                {/* Area under curve */}
                <path d="M 0 100 L 100 85 L 200 90 L 300 40 L 400 65 L 500 25 L 500 120 L 0 120 Z" fill="url(#chartGrad)" />
                {/* Line curve */}
                <path d="M 0 100 Q 50 92.5 100 85 T 200 90 T 300 40 T 400 65 T 500 25" fill="none" stroke="#00f0ff" strokeWidth="2.5" />
                {/* Hover dots */}
                <circle cx="100" cy="85" r="4" fill="#00f0ff" stroke="#0f172a" strokeWidth="1.5" />
                <circle cx="300" cy="40" r="4" fill="#00f0ff" stroke="#0f172a" strokeWidth="1.5" />
                <circle cx="500" cy="25" r="4" fill="#00f0ff" stroke="#0f172a" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="flex justify-between text-[10px] text-gray-400 dark:text-gray-500 font-semibold px-1 mt-3">
              <span>Jan</span>
              <span>Feb</span>
              <span>Mar</span>
              <span>Apr</span>
              <span>May</span>
              <span>Jun (YTD)</span>
            </div>
          </div>

          {/* Performance Leaderboard */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 border-b border-gray-100 dark:border-gray-800 pb-4 mb-4 flex items-center justify-between">
              <span>Partner Leaderboard</span>
              <span className="text-[10px] text-indigo-400 font-semibold">Ranked by Rev</span>
            </h3>
            <div className="flex-1 overflow-y-auto space-y-3">
              {partners && partners.slice(0, 4).map((p, idx) => (
                <div key={p.id} className="flex items-center justify-between bg-gray-50 dark:bg-gray-950/40 p-2.5 rounded-xl border border-gray-150 dark:border-gray-900/30">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-400 w-5">#{idx + 1}</span>
                    <div className="text-left">
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block truncate max-w-[120px]">{p.name}</span>
                      <span className="text-[9px] text-gray-400 dark:text-gray-500">Won: {p.won_deals} deals</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-primary block">{formatCurrency(p.total_revenue)}</span>
                    <span className={`text-[9px] font-bold ${p.health_score >= 70 ? 'text-green-500' : 'text-orange-500'}`}>
                      Health: {p.health_score}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Row: At Risk Leads */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 border-b border-gray-100 dark:border-gray-800 pb-4 mb-4">
            At-Risk Pipeline Leads (No activity for 5+ days)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-gray-400 dark:text-gray-500 font-semibold">
                  <th className="py-3 px-2">Company</th>
                  <th className="py-3 px-2">Contact</th>
                  <th className="py-3 px-2">Pipeline Stage</th>
                  <th className="py-3 px-2">Value</th>
                  <th className="py-3 px-2">Lead Score</th>
                  <th className="py-3 px-2">Last Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-850">
                {atRiskLeads && atRiskLeads.map((lead) => (
                  <tr key={lead.id} className="text-gray-700 dark:text-gray-300">
                    <td className="py-3.5 px-2 font-bold text-gray-900 dark:text-gray-100">{lead.company}</td>
                    <td className="py-3.5 px-2">{lead.name}</td>
                    <td className="py-3.5 px-2">
                      <span className="px-2 py-0.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded font-medium capitalize">
                        {lead.status.toLowerCase()}
                      </span>
                    </td>
                    <td className="py-3.5 px-2 font-semibold">{formatCurrency(lead.value)}</td>
                    <td className="py-3.5 px-2">
                      <span className="font-bold text-gray-600 dark:text-gray-400">{lead.lead_score} pts</span>
                    </td>
                    <td className="py-3.5 px-2 text-gray-400 dark:text-gray-500">
                      {new Date(lead.updated_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {(!atRiskLeads || atRiskLeads.length === 0) && (
                  <tr>
                    <td colSpan="6" className="py-6 text-center text-gray-400 dark:text-gray-500">
                      All pipeline leads have recent activity. Well done!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (user?.role === 'partner') {
    const { metrics } = data || {};
    return (
      <div className="space-y-6 text-left">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100">Partner Dashboard</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Review performance metrics and commissions from referred deals.</p>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Total Deals Referred</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{metrics?.totalDeals || 0}</h3>
            </div>
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <Handshake className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">In Progress</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{metrics?.dealsInProgress || 0}</h3>
            </div>
            <div className="p-3 bg-yellow-500/10 rounded-xl text-yellow-500">
              <Target className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Deals Closed</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{metrics?.dealsClosed || 0}</h3>
            </div>
            <div className="p-3 bg-green-500/10 rounded-xl text-green-500">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Revenue Earned</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{formatCurrency(metrics?.totalRevenue || 0)}</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Referral info and Commission Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="border-b border-gray-150 dark:border-gray-800 pb-4 mb-4">
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Partnership Overview</h3>
            </div>
            <div className="space-y-4 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              <p>
                As a registered technology partner of Betopia, you earn a **10% referral commission** on all Closed Won deals. 
                Keep track of your leads in the **My Pipeline** pipeline view and communicate directly with your PSM.
              </p>
              <div className="grid grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-950/40 p-4 rounded-xl border border-gray-150 dark:border-gray-900/30 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Active Pipeline Value</span>
                  <span className="text-base font-bold text-primary">{formatCurrency(metrics?.pipelineValue || 0)}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Estimated Commission (10%)</span>
                  <span className="text-base font-bold text-green-500">{formatCurrency((metrics?.totalRevenue || 0) * 0.1)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 border-b border-gray-150 dark:border-gray-800 pb-4 mb-4">
              Partner Health Status
            </h3>
            <div className="flex-1 flex flex-col items-center justify-center space-y-4">
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-gray-200 dark:text-gray-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-primary"
                    strokeWidth="3.5"
                    strokeDasharray={`${user.health_score || 100}, 100`}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-lg font-bold text-gray-800 dark:text-gray-100 block">{user.health_score || 100}%</span>
                  <span className="text-[9px] text-gray-400 font-bold uppercase">Health Score</span>
                </div>
              </div>
              <p className="text-[11px] text-gray-400 text-center">
                Score based on conversion rate of won deals vs. total referred leads.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (user?.role === 'client') {
    const { metrics, assignedPSM } = data || {};
    return (
      <div className="space-y-6 text-left">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100">Welcome to your Portal</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Track active projects, check milestone schedules, and view billing invoices.</p>
        </div>

        {/* Client KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Active Projects</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{metrics?.activeProjectCount || 0}</h3>
            </div>
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <Layers className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Total Contract Value</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{formatCurrency(metrics?.totalDealValue || 0)}</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Outstanding Invoices</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{formatCurrency(metrics?.outstandingBalance || 0)}</h3>
            </div>
            <div className="p-3 bg-rose-500/10 rounded-xl text-rose-500">
              <FileText className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Project Next Milestone and Contact */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Milestone Block */}
          <div className="md:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="border-b border-gray-150 dark:border-gray-800 pb-4 mb-4">
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Next Upcoming Milestone</h3>
            </div>
            {metrics?.nextMilestoneDate ? (
              <div className="flex items-start gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/20">
                <div className="p-3 bg-primary/10 rounded-xl text-primary">
                  <Calendar className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <span className="text-[10px] uppercase font-bold text-primary block">Target Due Date: {new Date(metrics.nextMilestoneDate).toLocaleDateString()}</span>
                  <h4 className="text-sm font-bold text-gray-800 dark:text-gray-250 mt-1">{metrics.nextMilestoneName}</h4>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Please check the project status board for a full breakdown of milestones.</p>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-gray-400 dark:text-gray-500 text-xs">
                No upcoming milestones scheduled at this moment.
              </div>
            )}
          </div>

          {/* Assigned PSM Contact Block */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between text-left">
            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 border-b border-gray-150 dark:border-gray-800 pb-4 mb-4">
              Your Account Manager
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 text-primary border border-primary/30 flex items-center justify-center font-bold">
                  {assignedPSM?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">{assignedPSM?.name}</h4>
                  <span className="text-[10px] text-gray-400 font-semibold">Partner Success Manager</span>
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-850">
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <Mail className="w-3.5 h-3.5 text-primary" />
                  <span>{assignedPSM?.email}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default Dashboard;
