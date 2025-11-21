import React, { useEffect, useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { 
  LayoutDashboard, MessageSquare, AlertCircle, ThumbsUp, ThumbsDown, 
  Search, Download, Menu, X, Calendar, Filter
} from 'lucide-react';
import { getFeedbackStats } from '../services/db';
import { FeedbackRecord, ServiceCategory } from '../types';
import { Button } from '../components/ui/Button';
import { CATEGORIES_LIST } from '../constants';

const COLORS = ['#0B78D1', '#00C49F', '#FFBB28', '#FF8042', '#FF4D4D', '#8884d8', '#82ca9d'];

type TimeFilter = 'day' | 'week' | 'month' | 'year';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<{ total: number; avgSentiment: number; records: FeedbackRecord[] } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('month');

  useEffect(() => {
    const load = async () => {
      const data = await getFeedbackStats();
      setStats(data);
    };
    load();
  }, []);

  // Filter Data based on Time Selection
  const filteredRecords = useMemo(() => {
    if (!stats) return [];
    const now = new Date();
    return stats.records.filter(r => {
      const d = new Date(r.createdAt);
      if (timeFilter === 'day') return d.toDateString() === now.toDateString();
      if (timeFilter === 'week') return (now.getTime() - d.getTime()) / (1000 * 3600 * 24) <= 7;
      if (timeFilter === 'month') return (now.getTime() - d.getTime()) / (1000 * 3600 * 24) <= 30;
      if (timeFilter === 'year') return (now.getTime() - d.getTime()) / (1000 * 3600 * 24) <= 365;
      return true;
    });
  }, [stats, timeFilter]);

  // Analytics Calculations
  const sentimentData = useMemo(() => {
    // Group by date for line chart
    const grouped: Record<string, { sum: number, count: number }> = {};
    filteredRecords.forEach(r => {
      const dateKey = new Date(r.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      if (!grouped[dateKey]) grouped[dateKey] = { sum: 0, count: 0 };
      grouped[dateKey].sum += r.overallSentiment;
      grouped[dateKey].count += 1;
    });
    return Object.keys(grouped).map(k => ({
      date: k,
      sentiment: grouped[k].sum / grouped[k].count
    })).reverse();
  }, [filteredRecords]);

  const categoryCounts = useMemo(() => {
    return filteredRecords.flatMap(r => r.items).reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }, [filteredRecords]);

  const pieData = Object.keys(categoryCounts).map(k => ({ name: k, value: categoryCounts[k] }));

  // Heatmap Data Generation
  const heatmapData = useMemo(() => {
    // X-Axis: Time segments (Day 1, Day 2...) or Months (Jan, Feb...) depending on filter
    // Y-Axis: Categories
    // Value: Avg Sentiment
    
    const grid: Record<string, Record<string, {sum: number, count: number}>> = {};
    
    CATEGORIES_LIST.forEach(cat => {
      grid[cat] = {};
    });

    filteredRecords.forEach(r => {
      const d = new Date(r.createdAt);
      let timeKey = '';
      
      if (timeFilter === 'day') timeKey = d.getHours() + ':00';
      else if (timeFilter === 'week' || timeFilter === 'month') timeKey = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      else timeKey = d.toLocaleDateString(undefined, { month: 'short' }); // Year view -> Monthly columns

      r.items.forEach(item => {
        if (!grid[item.category][timeKey]) grid[item.category][timeKey] = { sum: 0, count: 0 };
        grid[item.category][timeKey].sum += r.overallSentiment; // Use record sentiment as proxy or item sentiment if available
        grid[item.category][timeKey].count += 1;
      });
    });

    // Collect all unique time keys to sort columns
    const allTimeKeys = Array.from(new Set(filteredRecords.map(r => {
       const d = new Date(r.createdAt);
       if (timeFilter === 'day') return d.getHours() + ':00';
       if (timeFilter === 'week' || timeFilter === 'month') return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
       return d.toLocaleDateString(undefined, { month: 'short' });
    }))).sort((a, b) => {
      // Try to roughly sort dates, simple string compare for demo often works for ISO, but here we have formatted strings
      return new Date(a).getTime() - new Date(b).getTime(); 
    });

    // Limit columns for readability (last 12)
    const displayColumns = allTimeKeys.slice(-12);

    return { grid, columns: displayColumns };
  }, [filteredRecords, timeFilter]);


  const getHeatmapColor = (avgSentiment: number) => {
    if (avgSentiment >= 0.5) return 'bg-green-500';
    if (avgSentiment >= 0.2) return 'bg-green-300';
    if (avgSentiment >= -0.2) return 'bg-yellow-300';
    if (avgSentiment >= -0.5) return 'bg-orange-300';
    return 'bg-red-400';
  };

  if (!stats) return <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-slate-50">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-slate-500 font-medium">Crunching analytics...</p>
    </div>
  </div>;

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 top-16 left-0 z-40 w-64 bg-slate-900 text-white transition-transform transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 shadow-xl`}>
        <nav className="mt-6 px-4 space-y-2">
          <button onClick={() => setActiveTab('overview')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'overview' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <LayoutDashboard size={18} /> Overview
          </button>
          <button onClick={() => setActiveTab('feedback')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'feedback' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <MessageSquare size={18} /> Feedback Feed
          </button>
          <div className="pt-4 border-t border-slate-700 mt-4">
            <p className="px-4 text-xs uppercase text-slate-500 font-bold tracking-wider mb-2">Settings</p>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors">
              <AlertCircle size={18} /> Configure Alerts
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
             <button onClick={() => setSidebarOpen(!sidebarOpen)} className="md:hidden text-slate-600"><Menu /></button>
             <h2 className="font-bold text-xl text-slate-800 capitalize flex items-center gap-2">
               {activeTab} Dashboard
             </h2>
          </div>

          <div className="flex items-center gap-3">
             {/* Time Filter */}
             <div className="bg-slate-100 rounded-lg p-1 flex text-sm font-medium text-slate-600">
               {(['day', 'week', 'month', 'year'] as TimeFilter[]).map((f) => (
                 <button
                   key={f}
                   onClick={() => setTimeFilter(f)}
                   className={`px-3 py-1 rounded-md capitalize transition-all ${timeFilter === f ? 'bg-white shadow-sm text-blue-600' : 'hover:text-slate-900'}`}
                 >
                   {f}
                 </button>
               ))}
             </div>
             <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
             <Button size="sm" variant="outline"><Download size={14} className="mr-2"/> Export</Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          
          {activeTab === 'overview' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                   <div className="flex justify-between items-start mb-2">
                     <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Feedback</p>
                     <MessageSquare size={16} className="text-blue-500 opacity-50" />
                   </div>
                   <p className="text-3xl font-bold text-slate-800">{filteredRecords.length}</p>
                   <p className="text-xs text-slate-400 mt-1">in selected period</p>
                </div>
                
                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                   <div className="flex justify-between items-start mb-2">
                     <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Net Sentiment</p>
                     <ThumbsUp size={16} className="text-green-500 opacity-50" />
                   </div>
                   <div className="flex items-baseline gap-2">
                     <p className={`text-3xl font-bold ${
                       filteredRecords.length > 0 
                       ? (filteredRecords.reduce((a,b)=>a+b.overallSentiment,0)/filteredRecords.length > 0 ? 'text-green-600' : 'text-red-500')
                       : 'text-slate-400'
                     }`}>
                       {filteredRecords.length > 0 
                         ? (filteredRecords.reduce((a,b)=>a+b.overallSentiment,0)/filteredRecords.length).toFixed(2) 
                         : '0.00'}
                     </p>
                     <span className="text-xs text-slate-400">scale -1 to +1</span>
                   </div>
                </div>

                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                   <div className="flex justify-between items-start mb-2">
                     <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Flagged Issues</p>
                     <AlertCircle size={16} className="text-red-500 opacity-50" />
                   </div>
                   <p className="text-3xl font-bold text-red-500">{filteredRecords.filter(r => r.isFlagged).length}</p>
                   <p className="text-xs text-slate-400 mt-1">Requires attention</p>
                </div>

                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                   <div className="flex justify-between items-start mb-2">
                     <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Top Category</p>
                     <Filter size={16} className="text-purple-500 opacity-50" />
                   </div>
                   <p className="text-xl font-bold text-slate-800 truncate">
                     {pieData.length > 0 ? pieData.sort((a,b) => b.value - a.value)[0].name : '-'}
                   </p>
                   <p className="text-xs text-slate-400 mt-1">Most reviewed service</p>
                </div>
              </div>

              {/* Service Heatmap Section */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">Service Performance Heatmap</h3>
                    <p className="text-slate-500 text-sm">Sentiment intensity per service over {timeFilter}.</p>
                  </div>
                  <div className="flex gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-400 rounded-sm"></div> Neg</div>
                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-yellow-300 rounded-sm"></div> Neu</div>
                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-500 rounded-sm"></div> Pos</div>
                  </div>
                </div>
                
                <div className="overflow-x-auto">
                  <div className="min-w-[800px]">
                    <div className="grid gap-1" style={{ gridTemplateColumns: `150px repeat(${heatmapData.columns.length}, 1fr)` }}>
                      {/* Header Row */}
                      <div className="font-semibold text-slate-400 text-xs uppercase tracking-wider self-end pb-2">Service</div>
                      {heatmapData.columns.map((col, idx) => (
                        <div key={idx} className="text-center text-xs text-slate-400 font-medium pb-2 truncate">{col}</div>
                      ))}

                      {/* Data Rows */}
                      {CATEGORIES_LIST.map(cat => (
                        <React.Fragment key={cat}>
                          <div className="text-sm font-medium text-slate-700 py-2 flex items-center">{cat}</div>
                          {heatmapData.columns.map((col, idx) => {
                            const cell = heatmapData.grid[cat][col];
                            const avg = cell && cell.count > 0 ? cell.sum / cell.count : 0;
                            const hasData = cell && cell.count > 0;
                            
                            return (
                              <div key={idx} className="h-10 p-0.5">
                                <div 
                                  className={`w-full h-full rounded-md flex items-center justify-center text-[10px] font-bold text-white transition-all hover:scale-105 cursor-default ${hasData ? getHeatmapColor(avg) : 'bg-slate-100 text-slate-300'}`}
                                  title={`${cat} on ${col}: ${hasData ? avg.toFixed(2) : 'No Data'}`}
                                >
                                  {hasData ? (avg * 100).toFixed(0) : '-'}
                                </div>
                              </div>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                   <h3 className="font-bold text-slate-800 mb-4">Sentiment Trend</h3>
                   <div className="h-72 w-full">
                     <ResponsiveContainer width="100%" height="100%">
                       <LineChart data={sentimentData}>
                         <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                         <XAxis dataKey="date" fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} dy={10} />
                         <YAxis domain={[-1, 1]} fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} />
                         <RechartsTooltip 
                           contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                         />
                         <Line 
                           type="monotone" 
                           dataKey="sentiment" 
                           stroke="#0B78D1" 
                           strokeWidth={3} 
                           dot={{r: 3, fill: '#0B78D1', strokeWidth: 2, stroke: '#fff'}} 
                           activeDot={{r: 6}}
                         />
                       </LineChart>
                     </ResponsiveContainer>
                   </div>
                 </div>
                 <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                   <h3 className="font-bold text-slate-800 mb-4">Feedback Mix</h3>
                   <div className="h-72 w-full flex items-center justify-center">
                     <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                         <Pie
                           data={pieData}
                           cx="50%"
                           cy="50%"
                           innerRadius={60}
                           outerRadius={80}
                           paddingAngle={4}
                           dataKey="value"
                           stroke="none"
                         >
                           {pieData.map((entry, index) => (
                             <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                           ))}
                         </Pie>
                         <RechartsTooltip />
                       </PieChart>
                     </ResponsiveContainer>
                   </div>
                   <div className="flex flex-wrap gap-2 justify-center mt-4">
                     {pieData.slice(0, 4).map((entry, index) => (
                       <div key={index} className="flex items-center gap-1 text-xs text-slate-500">
                         <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                         {entry.name}
                       </div>
                     ))}
                   </div>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-2 bg-white border rounded-lg px-3 py-2 w-64">
                  <Search size={16} className="text-slate-400" />
                  <input placeholder="Search guest name..." className="bg-transparent outline-none text-sm w-full" />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">Filter</Button>
                  <Button size="sm" variant="primary">Export CSV</Button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 font-medium">Date</th>
                      <th className="px-6 py-4 font-medium">Guest</th>
                      <th className="px-6 py-4 font-medium">Sentiment</th>
                      <th className="px-6 py-4 font-medium">Topics</th>
                      <th className="px-6 py-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecords.map(r => (
                      <tr key={r.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer group">
                        <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-slate-900">{r.guestName}</p>
                          <p className="text-xs text-slate-400">Rm {r.roomNumber}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              r.overallSentiment > 0 ? 'bg-green-100 text-green-600' : 
                              r.overallSentiment < 0 ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'
                            }`}>
                              {r.gesture === 'THUMBS_UP' && <ThumbsUp size={18}/>}
                              {r.gesture === 'THUMBS_DOWN' && <ThumbsDown size={18}/>}
                              {r.gesture === 'WAVE' && <span className="text-xl">👋</span>}
                              {r.gesture === 'NONE' && <span className="text-xs font-bold">{(r.overallSentiment*100).toFixed(0)}</span>}
                            </div>
                            <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${r.overallSentiment > 0 ? 'bg-green-500' : 'bg-red-500'}`} 
                                style={{ width: `${Math.abs(r.overallSentiment) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex gap-1 flex-wrap">
                            {r.items.map((i, idx) => (
                              <span key={idx} className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-600 shadow-sm">
                                {i.category}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                            r.status === 'NEW' ? 'bg-blue-100 text-blue-800' : 
                            r.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {r.status.toLowerCase().replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};
