import React, { useState, useEffect } from 'react';
import { Widget } from '../types';
import { getHistoryByTopic, SensorRecord } from '../services/db';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart } from 'recharts';
import { Calendar, Filter, Download, Trash2, Activity } from 'lucide-react';

interface StatisticsProps {
  widgets: Widget[];
}

const Statistics: React.FC<StatisticsProps> = ({ widgets }) => {
  // Only show widgets that are sensors or charts (numerical data)
  const sensorWidgets = widgets.filter(w => w.type === 'sensor' || w.type === 'chart');

  const [selectedTopic, setSelectedTopic] = useState<string>(sensorWidgets.length > 0 ? sensorWidgets[0].topicSub : '');
  const [timeRange, setTimeRange] = useState<number>(24); // Hours
  const [data, setData] = useState<SensorRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Update selected topic if widgets change and current selection is invalid
  useEffect(() => {
    if (sensorWidgets.length > 0 && !sensorWidgets.find(w => w.topicSub === selectedTopic)) {
        setSelectedTopic(sensorWidgets[0].topicSub);
    }
  }, [widgets]);

  // Fetch data when topic or range changes
  useEffect(() => {
    const fetchData = async () => {
        if (!selectedTopic) return;
        setLoading(true);
        try {
            const records = await getHistoryByTopic(selectedTopic, timeRange);
            setData(records);
        } catch (error) {
            console.error("Failed to load history", error);
        } finally {
            setLoading(false);
        }
    };
    fetchData();
  }, [selectedTopic, timeRange]);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    if (timeRange <= 24) {
        return date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) + ' ' + date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  };

  const getStats = () => {
    if (data.length === 0) return { min: 0, max: 0, avg: 0, last: 0 };
    const values = data.map(d => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const last = values[values.length - 1];
    return { min, max, avg, last };
  };

  const stats = getStats();
  const currentWidget = widgets.find(w => w.topicSub === selectedTopic);

  if (sensorWidgets.length === 0) {
      return (
          <div className="p-12 text-center text-slate-500">
              <Activity size={48} className="mx-auto mb-4 opacity-50"/>
              <h2 className="text-xl font-bold">Nessun dato disponibile</h2>
              <p>Aggiungi dei widget di tipo "Sensore" o "Grafico" per vedere le statistiche.</p>
          </div>
      );
  }

  return (
    <div className="p-6 pb-24 max-w-7xl mx-auto space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface p-4 rounded-xl border border-slate-700 shadow-lg">
        <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Activity className="text-purple-500" />
                Statistiche Sensori
            </h1>
            <p className="text-slate-400 text-sm">Analisi storica dei dati salvati localmente</p>
        </div>

        <div className="flex flex-wrap gap-3">
             <div className="flex items-center gap-2 bg-slate-900 rounded-lg p-1 border border-slate-700">
                <select 
                    value={selectedTopic} 
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    className="bg-transparent text-white text-sm p-2 outline-none border-none min-w-[150px]"
                >
                    {sensorWidgets.map(w => (
                        <option key={w.id} value={w.topicSub}>{w.name}</option>
                    ))}
                </select>
             </div>

             <div className="flex items-center gap-1 bg-slate-900 rounded-lg p-1 border border-slate-700">
                {[
                    { label: '1h', val: 1 },
                    { label: '24h', val: 24 },
                    { label: '7g', val: 24 * 7 },
                    { label: 'Tutto', val: 0 }
                ].map(opt => (
                    <button
                        key={opt.label}
                        onClick={() => setTimeRange(opt.val)}
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                            timeRange === opt.val 
                            ? 'bg-purple-600 text-white' 
                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                    >
                        {opt.label}
                    </button>
                ))}
             </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface p-4 rounded-xl border border-slate-700 shadow flex flex-col items-center justify-center">
            <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Ultimo Valore</span>
            <span className="text-2xl font-bold text-white mt-1">{stats.last.toFixed(2)} <span className="text-sm text-slate-500">{currentWidget?.unit}</span></span>
        </div>
        <div className="bg-surface p-4 rounded-xl border border-slate-700 shadow flex flex-col items-center justify-center">
            <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Minimo</span>
            <span className="text-2xl font-bold text-blue-400 mt-1">{stats.min.toFixed(2)} <span className="text-sm text-slate-500">{currentWidget?.unit}</span></span>
        </div>
        <div className="bg-surface p-4 rounded-xl border border-slate-700 shadow flex flex-col items-center justify-center">
            <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Massimo</span>
            <span className="text-2xl font-bold text-red-400 mt-1">{stats.max.toFixed(2)} <span className="text-sm text-slate-500">{currentWidget?.unit}</span></span>
        </div>
        <div className="bg-surface p-4 rounded-xl border border-slate-700 shadow flex flex-col items-center justify-center">
            <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Media</span>
            <span className="text-2xl font-bold text-yellow-400 mt-1">{stats.avg.toFixed(2)} <span className="text-sm text-slate-500">{currentWidget?.unit}</span></span>
        </div>
      </div>

      {/* Main Chart */}
      <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-xl h-[500px] flex flex-col">
        {loading ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 animate-pulse">
                Caricamento dati in corso...
            </div>
        ) : data.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500">
                Nessun dato registrato per questo periodo.
            </div>
        ) : (
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                    <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis 
                        dataKey="timestamp" 
                        tickFormatter={formatTime} 
                        stroke="#64748b" 
                        fontSize={12} 
                        minTickGap={50}
                    />
                    <YAxis 
                        stroke="#64748b" 
                        fontSize={12} 
                        domain={['auto', 'auto']}
                    />
                    <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }}
                        itemStyle={{ color: '#e2e8f0' }}
                        labelFormatter={(label) => new Date(label).toLocaleString('it-IT')}
                        formatter={(value: number) => [value.toFixed(2), currentWidget?.unit || '']}
                    />
                    <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#a855f7" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorValue)" 
                    />
                </AreaChart>
            </ResponsiveContainer>
        )}
      </div>

      <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-2">
         <Filter size={14} />
         <span>I dati mostrati sono salvati localmente nel tuo browser. Se cancelli la cache, perderai lo storico.</span>
      </div>
    </div>
  );
};

export default Statistics;
