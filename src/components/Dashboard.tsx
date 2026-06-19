import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Legend, Cell, PieChart, Pie 
} from 'recharts';
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { getSearchLogs, SearchLog } from '../firebase';
import { X, TrendingUp, Users, CheckCircle, Activity, Calendar, FileSpreadsheet, Filter, Download } from 'lucide-react';
import { motion } from 'motion/react';
import * as XLSX from 'xlsx';
import { cn } from '../utils/cn';

interface DashboardProps {
  onClose: () => void;
  isAdmin: boolean;
}

type AggregationType = 'daily' | 'weekly' | 'monthly';

export function Dashboard({ onClose, isAdmin }: DashboardProps) {
  const [logs, setLogs] = useState<SearchLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [aggregation, setAggregation] = useState<AggregationType>('daily');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [projectFilter, setProjectFilter] = useState<string>('All');

  useEffect(() => {
    const fetchLogs = async () => {
      const data = await getSearchLogs();
      setLogs(data);
      setLoading(false);
    };
    fetchLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    let result = logs;
    
    if (startDate || endDate) {
      result = result.filter(log => {
        const logDate = log.date.toDate();
        const start = startDate ? startOfDay(new Date(startDate)) : new Date(0);
        const end = endDate ? endOfDay(new Date(endDate)) : new Date();
        return isWithinInterval(logDate, { start, end });
      });
    }

    if (projectFilter !== 'All') {
      result = result.filter(log => log.projectName === projectFilter);
    }
    
    return result;
  }, [logs, startDate, endDate, projectFilter]);

  const stats = useMemo(() => {
    if (filteredLogs.length === 0) return null;

    const totalRecords = filteredLogs.reduce((sum, log) => sum + log.recordsSearched, 0);
    const totalVerified = filteredLogs.reduce((sum, log) => sum + (log.verifiedEmailsFound || 0), 0);
    const totalEmails = filteredLogs.reduce((sum, log) => sum + (log.totalEmailsFound || 0), 0);
    const totalNpi = filteredLogs.reduce((sum, log) => sum + (log.npiFound || 0), 0);

    const emailSuccessRate = totalRecords > 0 ? (totalEmails / totalRecords) * 100 : 0;
    const verifiedSuccessRate = totalRecords > 0 ? (totalVerified / totalRecords) * 100 : 0;
    const npiSuccessRate = totalRecords > 0 ? (totalNpi / totalRecords) * 100 : 0;
    const uniqueUsers = new Set(filteredLogs.map(log => log.userEmail)).size;

    // Aggregation logic
    const aggregatedData = filteredLogs.reduce((acc: any, log) => {
      const date = log.date.toDate();
      let key = '';
      
      if (aggregation === 'daily') {
        key = format(date, 'MMM dd');
      } else if (aggregation === 'weekly') {
        key = `Week ${format(date, 'w')}`;
      } else {
        key = format(date, 'MMM yyyy');
      }

      if (!acc[key]) {
        acc[key] = { name: key, searched: 0, verified: 0, totalEmails: 0, npi: 0, count: 0 };
      }
      acc[key].searched += log.recordsSearched;
      acc[key].verified += (log.verifiedEmailsFound || 0);
      acc[key].totalEmails += (log.totalEmailsFound || 0);
      acc[key].npi += (log.npiFound || 0);
      acc[key].count += 1;
      return acc;
    }, {});

    const chartData = Object.values(aggregatedData).reverse();

    // Project distribution
    const projectDist = filteredLogs.reduce((acc: any, log) => {
      const p = log.projectName || 'N/A';
      acc[p] = (acc[p] || 0) + log.recordsSearched;
      return acc;
    }, {});

    const projectChartData = Object.entries(projectDist).map(([name, value]) => ({ name, value }));

    return {
      totalRecords,
      totalVerified,
      totalEmails,
      totalNpi,
      emailSuccessRate,
      verifiedSuccessRate,
      npiSuccessRate,
      uniqueUsers,
      chartData,
      projectChartData
    };
  }, [filteredLogs, aggregation]);

  const exportLogs = () => {
    if (filteredLogs.length === 0) {
      alert("No logs to export.");
      return;
    }

    const data = filteredLogs.map(log => ({
      Date: log.date.toDate().toLocaleString(),
      Project: log.projectName || 'N/A',
      'User Email': log.userEmail,
      'Records Searched': log.recordsSearched,
      'Emails Found (Total)': log.totalEmailsFound || 0,
      'Verified Emails Found': log.verifiedEmailsFound || 0,
      'NPIs Found': log.npiFound || 0,
      'Email Success Rate (%)': log.recordsSearched > 0 ? (((log.totalEmailsFound || 0) / log.recordsSearched) * 100).toFixed(2) : '0.00',
      'Verified Rate (%)': log.recordsSearched > 0 ? (((log.verifiedEmailsFound || 0) / log.recordsSearched) * 100).toFixed(2) : '0.00',
      'NPI Rate (%)': log.recordsSearched > 0 ? (((log.npiFound || 0) / log.recordsSearched) * 100).toFixed(2) : '0.00'
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Search Logs");
    XLSX.writeFile(wb, `Search_Log_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-2xl shadow-xl flex flex-col items-center gap-4">
          <Activity className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-slate-600 font-medium">Loading Analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-slate-50 w-full max-w-6xl max-h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="bg-white px-8 py-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Search Analytics</h2>
              <p className="text-sm text-slate-500 font-medium">Performance Insights & Summaries</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <button 
                onClick={exportLogs}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-md active:scale-95"
                title="Export Search Logs to Excel"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span className="hidden sm:inline">Export Log Report</span>
              </button>
            )}
            <button 
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2 text-slate-500">
              <Filter className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Filters</span>
            </div>
            
            <div className="flex items-center gap-4 flex-1 min-w-[300px]">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Start Date</label>
                <input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">End Date</label>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Project</label>
                <select 
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="All">All Projects</option>
                  <option value="JH">JH</option>
                  <option value="NL">NL</option>
                  <option value="RC">RC</option>
                </select>
              </div>
              {(startDate || endDate || projectFilter !== 'All') && (
                <button 
                  onClick={() => { setStartDate(''); setEndDate(''); setProjectFilter('All'); }}
                  className="mt-5 text-xs font-bold text-indigo-600 hover:text-indigo-700"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex bg-slate-100 p-1 rounded-xl">
              {(['daily', 'weekly', 'monthly'] as AggregationType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setAggregation(type)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                    aggregation === type 
                      ? 'bg-white text-indigo-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatCard 
              icon={<Activity className="w-5 h-5" />}
              label="Email Success Rate"
              value={`${stats?.emailSuccessRate?.toFixed(1) || '0.0'}%`}
              subValue="Verified + Assumed emails"
              color="indigo"
            />
            <StatCard 
              icon={<CheckCircle className="w-5 h-5" />}
              label="Verified Email Rate"
              value={`${stats?.verifiedSuccessRate?.toFixed(1) || '0.0'}%`}
              subValue="Directly verified emails"
              color="emerald"
            />
            <StatCard 
              icon={<TrendingUp className="w-5 h-5" />}
              label="NPI Success Rate"
              value={`${stats?.npiSuccessRate?.toFixed(1) || '0.0'}%`}
              subValue="NPI records identified"
              color="sky"
            />
          </div>

          {/* Overview Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Records</p>
              <p className="text-lg font-bold text-slate-900">{stats?.totalRecords?.toLocaleString() || '0'}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Emails Found</p>
              <p className="text-lg font-bold text-slate-900">{stats?.totalEmails?.toLocaleString() || '0'}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">NPIs Found</p>
              <p className="text-lg font-bold text-slate-900">{stats?.totalNpi?.toLocaleString() || '0'}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Unique Users</p>
              <p className="text-lg font-bold text-slate-900">{stats?.uniqueUsers?.toLocaleString() || '0'}</p>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Chart */}
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Search Volume Over Time</h3>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 bg-indigo-600 rounded-full" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Searched</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 bg-emerald-500 rounded-full" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Verified</span>
                  </div>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        borderRadius: '16px', 
                        border: 'none', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                        padding: '12px'
                      }}
                    />
                    <Bar dataKey="searched" name="Searched" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="verified" name="Verified" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Project Distribution Chart */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
              <h3 className="font-bold text-slate-900">Project Distribution</h3>
              <div className="h-[300px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats?.projectChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {stats?.projectChartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={
                          entry.name === 'JH' ? '#f59e0b' : 
                          entry.name === 'NL' ? '#0ea5e9' : 
                          entry.name === 'RC' ? '#a855f7' : '#94a3b8'
                        } />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="text-center">
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Volume by Project</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2" />
            {/* Distribution Chart */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
              <h3 className="font-bold text-slate-900">Success Distribution</h3>
              <div className="h-[300px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'NPI Found', value: stats?.totalVerified || 0 },
                        { name: 'Not Found', value: (stats?.totalRecords || 0) - (stats?.totalVerified || 0) }
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#f1f5f9" />
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="text-center">
                <p className="text-3xl font-black text-emerald-600">
                  {stats?.npiSuccessRate?.toFixed(1) || '0.0'}%
                </p>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">NPI Discovery Rate</p>
              </div>
            </div>
          </div>

          {/* Recent Logs Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50">
              <h3 className="font-bold text-slate-900">Search Activity Log</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Project</th>
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">User</th>
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Searched</th>
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Emails (T)</th>
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Verified</th>
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">NPI Found</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.slice(0, 20).map((log, idx) => {
                    const emailRate = log.recordsSearched > 0 ? ((log.totalEmailsFound || 0) / log.recordsSearched) * 100 : 0;
                    return (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 text-sm text-slate-600">{format(log.date.toDate(), 'MMM dd, HH:mm')}</td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-tighter",
                            log.projectName === 'JH' ? "bg-amber-100 text-amber-700 border border-amber-200" :
                            log.projectName === 'NL' ? "bg-sky-100 text-sky-700 border border-sky-200" :
                            "bg-purple-100 text-purple-700 border border-purple-200"
                          )}>
                            {log.projectName || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-slate-900">{log.userEmail}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{log.recordsSearched}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-indigo-600">{log.totalEmailsFound || 0}</span>
                            <span className="text-[10px] text-slate-400">{emailRate.toFixed(0)}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-emerald-600 font-bold">{log.verifiedEmailsFound || 0}</td>
                        <td className="px-6 py-4 text-sm text-sky-600 font-bold">{log.npiFound || 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function StatCard({ icon, label, value, subValue, color }: { icon: React.ReactNode, label: string, value: string, subValue: string, color: 'indigo' | 'emerald' | 'sky' | 'amber' }) {
  const colorMap = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    sky: 'bg-sky-50 text-sky-600',
    amber: 'bg-amber-50 text-amber-600'
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className={`p-2 rounded-xl ${colorMap[color]}`}>
          {icon}
        </div>
      </div>
      <div>
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-black text-slate-900">{value}</p>
      </div>
      <p className="text-xs text-slate-400 font-medium">{subValue}</p>
    </div>
  );
}
