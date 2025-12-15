import React, { useState, useEffect, useRef } from 'react';
import { Widget, RealtimeData, HistoryData, AutomationRule } from '../types';
import { Power, Thermometer, Droplets, Gauge, Lightbulb, Activity, ArrowUp, ArrowDown, CarFront, Warehouse, LineChart, Pause, Settings2, Anchor, Zap, Plus, Trash2, X, Save } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface DashboardProps {
  widgets: Widget[];
  data: RealtimeData;
  history: HistoryData;
  onPublish: (topic: string, payload: string) => void;
  connectionStatus: 'connected' | 'disconnected' | 'connecting';
  // Props per le automazioni (ricevute da App.tsx)
  rules: AutomationRule[];
  onAddRule: (rule: AutomationRule) => void;
  onDeleteRule: (id: string) => void;
  onToggleRule: (id: string) => void;
}

// --- COMPONENTE PANNELLO AUTOMAZIONI ---
const AutomationPanel = ({ 
  widgets, rules, onAddRule, onDeleteRule, onToggleRule, onClose 
}: {
  widgets: Widget[]; rules: AutomationRule[]; onAddRule: (rule: AutomationRule) => void; onDeleteRule: (id: string) => void; onToggleRule: (id: string) => void; onClose: () => void;
}) => {
  const [newRule, setNewRule] = useState<Partial<AutomationRule>>({ condition: '>', threshold: 0, actionPayload: 'ON', enabled: true });
  const sensors = widgets.filter(w => w.type !== 'switch'); 
  const actuators = widgets.filter(w => w.topicPub && w.topicPub.length > 0);

  const handleAdd = () => {
    if (newRule.name && newRule.triggerTopic && newRule.actionTopic && newRule.threshold !== undefined) {
      onAddRule({ ...newRule, id: Date.now().toString() } as AutomationRule);
      setNewRule({ condition: '>', threshold: 0, actionPayload: 'ON', enabled: true, name: '' });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-800 rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400"><Zap size={24} /></div>
            <div><h2 className="text-xl font-bold text-white">Gestione Automazioni</h2><p className="text-slate-400 text-sm">Definisci soglie e reazioni automatiche</p></div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors"><X size={24} /></button>
        </div>
        <div className="p-6 overflow-y-auto flex-1 space-y-8">
          <div className="bg-slate-800/50 p-5 rounded-lg border border-slate-700">
            <h3 className="text-sm font-bold text-slate-300 uppercase mb-4 flex items-center gap-2"><Plus size={16} /> Nuova Regola</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <input type="text" placeholder="Nome" className="bg-slate-900 border border-slate-700 rounded p-2 text-white text-sm outline-none col-span-2 focus:border-purple-500" value={newRule.name || ''} onChange={e => setNewRule({...newRule, name: e.target.value})} />
              <div className="space-y-2"><label className="text-xs font-mono text-slate-500">SE (Sensore)</label><select className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white text-sm outline-none" onChange={e => setNewRule({...newRule, triggerTopic: e.target.value})} value={newRule.triggerTopic || ''}><option value="">Seleziona...</option>{sensors.map(s => <option key={s.id} value={s.topicSub}>{s.name}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-2"><div className="space-y-2"><label className="text-xs font-mono text-slate-500">CONDIZIONE</label><select className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white text-sm outline-none" value={newRule.condition} onChange={e => setNewRule({...newRule, condition: e.target.value as any})}><option value=">">&gt;</option><option value="<">&lt;</option><option value="==">==</option></select></div><div className="space-y-2"><label className="text-xs font-mono text-slate-500">SOGLIA</label><input type="number" className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white text-sm outline-none" value={newRule.threshold} onChange={e => setNewRule({...newRule, threshold: parseFloat(e.target.value)})} /></div></div>
              <div className="space-y-2"><label className="text-xs font-mono text-slate-500">ALLORA (Target)</label><select className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white text-sm outline-none" onChange={e => setNewRule({...newRule, actionTopic: e.target.value})} value={newRule.actionTopic || ''}><option value="">Seleziona...</option>{actuators.map(a => <option key={a.id} value={a.topicPub}>{a.name}</option>)}</select></div>
              <div className="space-y-2"><label className="text-xs font-mono text-slate-500">PAYLOAD</label><input type="text" placeholder="ON/OFF" className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white text-sm outline-none" value={newRule.actionPayload || ''} onChange={e => setNewRule({...newRule, actionPayload: e.target.value})} /></div>
            </div>
            <button onClick={handleAdd} disabled={!newRule.name || !newRule.triggerTopic || !newRule.actionTopic} className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded shadow transition-colors disabled:opacity-50 flex items-center justify-center gap-2"><Save size={18} /> Salva</button>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-300 uppercase mb-4">Regole Attive</h3>
            {rules.length === 0 ? <div className="text-center p-8 border-2 border-dashed border-slate-700 rounded-lg text-slate-500">Nessuna regola.</div> : 
              <div className="space-y-3">{rules.map(rule => (
                  <div key={rule.id} className={`p-4 rounded-lg border flex items-center justify-between ${rule.enabled ? 'bg-slate-800 border-slate-600' : 'bg-slate-900 border-slate-800 opacity-60'}`}>
                    <div className="flex items-center gap-4">
                      <div onClick={() => onToggleRule(rule.id)} className={`w-10 h-6 rounded-full p-1 cursor-pointer transition-colors ${rule.enabled ? 'bg-green-500' : 'bg-slate-600'}`}><div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${rule.enabled ? 'translate-x-4' : 'translate-x-0'}`}></div></div>
                      <div><h4 className="font-bold text-white text-sm">{rule.name}</h4><div className="text-xs text-slate-400 font-mono mt-1">{rule.triggerTopic} {rule.condition} {rule.threshold} ➜ {rule.actionTopic}</div></div>
                    </div>
                    <button onClick={() => onDeleteRule(rule.id)} className="text-slate-500 hover:text-red-400"><Trash2 size={18} /></button>
                  </div>
              ))}</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- VISUALIZER GARAGE (GRAFICA COMPLETA) ---
const GarageVisualizer = ({ data, onPublish }: { data: RealtimeData, onPublish: (t: string, p: string) => void }) => {
  const doorTopic = 'garage/door';
  const liftTopic = 'garage/lift';

  // Internal state for positions (0 = Closed/Down, 100 = Open/Up)
  const [doorPos, setDoorPos] = useState(0); 
  const [liftPos, setLiftPos] = useState(100); // Start UP (Retracted)
  
  // State to track if motors are moving (for vibration effect)
  const [isDoorMoving, setIsDoorMoving] = useState(false);
  const [isLiftMoving, setIsLiftMoving] = useState(false);

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Optimized Animation Loop
  useEffect(() => {
    let animationFrameId: number;

    const animate = () => {
        const currentData = dataRef.current;
        const speed = 0.4; 

        // --- DOOR LOGIC ---
        const doorCmdRaw = currentData[doorTopic];
        const doorCmd = doorCmdRaw ? doorCmdRaw.toString().trim().toUpperCase() : '';
        
        setDoorPos(prev => {
            let next = prev;
            let moving = false;
            if (doorCmd === 'OPEN' || doorCmd === 'ON') {
                next = Math.min(prev + speed, 100);
                moving = next < 100;
            } else if (doorCmd === 'CLOSED' || doorCmd === 'OFF') {
                next = Math.max(prev - speed, 0);
                moving = next > 0;
            }
            setIsDoorMoving(moving);
            return next;
        });

        // --- HOIST/HOOK LOGIC ---
        const liftCmdRaw = currentData[liftTopic];
        const liftCmd = liftCmdRaw ? liftCmdRaw.toString().trim().toUpperCase() : '';

        setLiftPos(prev => {
            let next = prev;
            let moving = false;
            if (liftCmd === 'UP' || liftCmd === 'ON') {
                next = Math.min(prev + speed, 100); // Retract
                moving = next < 100;
            } else if (liftCmd === 'DOWN' || liftCmd === 'OFF') {
                next = Math.max(prev - speed, 0); // Extend down
                moving = next > 0;
            }
            setIsLiftMoving(moving);
            return next;
        });

        animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  const getStatusText = (pos: number, type: 'door' | 'lift') => {
      if (type === 'door') {
          if (pos === 0) return 'CHIUSO';
          if (pos === 100) return 'APERTO';
          return `${Math.round(pos)}%`;
      } else {
          // Lift/Hook logic
          if (pos === 100) return 'RITRATTO'; // Up
          if (pos === 0) return 'ESTESO'; // Down
          return `${Math.round(pos)}%`;
      }
  };

  const currentDoorCmd = (data[doorTopic] || 'IDLE').toUpperCase();
  const currentLiftCmd = (data[liftTopic] || 'IDLE').toUpperCase();

  const hookExtensionPx = (100 - liftPos) * 1.6;

  // Calculate opacity for the interior darkness overlay (0 when open, 0.9 when closed)
  const darknessOpacity = 0.9 - (doorPos / 100) * 0.9;

  return (
    <div className="col-span-full bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl mb-6 relative overflow-hidden">
        {/* Background ambience */}
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Warehouse size={150} />
        </div>
        
        <h2 className="text-xl font-bold text-white mb-8 flex items-center gap-3 relative z-10">
            <div className={`p-2 rounded-lg bg-slate-700 border border-slate-600 ${isDoorMoving || isLiftMoving ? 'animate-pulse ring-2 ring-primary/50' : ''}`}>
                <Settings2 className={isDoorMoving || isLiftMoving ? "text-primary animate-spin" : "text-slate-400"} size={20} style={{ animationDuration: '3s' }} />
            </div>
            Officina Virtuale
            {(isDoorMoving || isLiftMoving) && (
                <span className="text-xs font-mono text-primary bg-primary/10 px-2 py-0.5 rounded animate-pulse">
                    MOTORI ATTIVI
                </span>
            )}
        </h2>

        <div className="flex flex-col lg:flex-row gap-12 items-center justify-center relative z-10">
            
            {/* --- VISUAL SCENE --- */}
            <div className="relative w-80 h-72 bg-slate-900 border-4 border-slate-600 rounded-lg shadow-2xl flex flex-col justify-end items-center overflow-hidden ring-1 ring-slate-800 group">
                
                {/* 1. BACK WALL (Furthest back) */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-700 via-slate-800 to-slate-950 z-0"></div>
                
                {/* 2. HOIST SYSTEM (Interior) */}
                <div className="absolute top-0 w-full h-full z-10 pointer-events-none">
                    {/* Ceiling Beam */}
                    <div className="absolute top-4 left-0 w-full h-4 bg-slate-800 border-y border-slate-600 shadow-lg"></div>

                    {/* The Winch Motor */}
                    <div className={`absolute top-2 left-1/2 -translate-x-1/2 w-16 h-10 bg-yellow-600 rounded-md border border-yellow-800 shadow-xl z-20 flex items-center justify-center ${isLiftMoving ? 'animate-[vibrate_0.1s_infinite]' : ''}`}>
                         <div className="w-12 h-6 bg-yellow-800/50 rounded-sm flex items-center justify-center gap-1">
                             <div className={`w-3 h-3 rounded-full border border-yellow-900 ${isLiftMoving ? 'bg-green-400 animate-pulse' : 'bg-red-500'}`}></div>
                         </div>
                    </div>

                    {/* The Cable */}
                    <div 
                        className="absolute top-10 left-1/2 -translate-x-1/2 w-1 bg-slate-400 origin-top shadow-sm z-10 will-change-transform"
                        style={{ height: `${hookExtensionPx + 15}px` }} 
                    ></div>

                    {/* The Hook */}
                    <div 
                        className="absolute top-10 left-1/2 -translate-x-1/2 z-20 will-change-transform flex flex-col items-center"
                        style={{ transform: `translate3d(-50%, ${hookExtensionPx}px, 0)` }}
                    >
                        <div className="w-6 h-6 bg-yellow-600 rounded flex items-center justify-center border border-yellow-800 shadow-lg">
                             <div className="w-2 h-2 rounded-full bg-slate-900"></div>
                        </div>
                        <Anchor size={32} className="text-slate-300 -mt-1 drop-shadow-lg" strokeWidth={2.5} />
                    </div>
                </div>

                {/* 3. TARGET CAR (Floor, Interior) */}
                <div className="absolute bottom-4 flex flex-col items-center z-10">
                    <CarFront size={64} className="text-slate-500 drop-shadow-xl" strokeWidth={1} />
                    <div className="w-32 h-2 bg-black/40 rounded-full blur-sm mt-[-5px]"></div>
                </div>

                {/* 4. FLOOR (Interior) */}
                <div className="absolute bottom-0 w-full h-4 bg-slate-800 border-t border-slate-600 z-10">
                     <div className="w-full h-full bg-[linear-gradient(45deg,transparent_25%,rgba(0,0,0,0.2)_25%,rgba(0,0,0,0.2)_50%,transparent_50%,transparent_75%,rgba(0,0,0,0.2)_75%,rgba(0,0,0,0.2)_100%)] bg-[length:10px_10px]"></div>
                </div>

                {/* 5. DARKNESS OVERLAY (Simulates lack of light inside when door is closed) */}
                <div 
                    className="absolute inset-0 bg-black z-20 pointer-events-none transition-opacity duration-100 ease-linear"
                    style={{ opacity: darknessOpacity }}
                ></div>

                {/* 6. GARAGE DOOR SYSTEM (Exterior - Topmost Layer) */}
                <div className="absolute top-0 left-0 w-full h-full z-30 pointer-events-none">
                    {/* Header/Frame stays fixed */}
                    <div className="absolute top-0 left-0 w-full h-8 bg-slate-700 border-b border-slate-950 z-40 shadow-md">
                         {/* Optional warning light on frame */}
                         <div className={`absolute right-4 top-2 w-4 h-4 rounded-full border border-slate-800 ${isDoorMoving ? 'bg-orange-500 animate-ping' : 'bg-red-900'}`}></div>
                         <div className={`absolute right-4 top-2 w-4 h-4 rounded-full border border-slate-800 ${isDoorMoving ? 'bg-orange-500' : 'bg-red-900'}`}></div>
                    </div>
                    
                    {/* The Moving Door Panel (Solid) */}
                    <div 
                        className="absolute top-8 left-0 right-0 bg-slate-500 border-b-4 border-slate-600 flex flex-col justify-end items-center shadow-2xl will-change-transform"
                        style={{ 
                            height: '100%',
                            // When doorPos is 0 (Closed), translate is 0. Door covers everything.
                            // When doorPos is 100 (Open), translate is negative (Moves Up).
                            transform: `translate3d(0, -${doorPos * 0.85}%, 0)`,
                        }}
                    >
                        {/* Door Texture */}
                        {Array.from({ length: 12 }).map((_, i) => (
                            <div key={i} className="w-full h-1/6 border-t border-slate-400/30 bg-gradient-to-b from-slate-500 to-slate-600 flex items-center justify-center">
                                {/* Rivets detail */}
                                <div className="w-full flex justify-between px-4 opacity-30">
                                    <div className="w-1 h-1 bg-slate-800 rounded-full"></div>
                                    <div className="w-1 h-1 bg-slate-800 rounded-full"></div>
                                </div>
                            </div>
                        ))}
                        
                        {/* Door Handle/Lock */}
                        <div className="absolute bottom-10 w-12 h-2 bg-slate-800 rounded shadow-sm opacity-60"></div>

                        {/* Door Status Badge attached to door */}
                        <div className="absolute bottom-4 bg-slate-900/90 px-3 py-1 rounded border border-slate-500 shadow-lg backdrop-blur-sm">
                            <span className={`text-[10px] font-bold font-mono ${doorPos > 90 ? 'text-green-400' : doorPos < 10 ? 'text-red-400' : 'text-yellow-400'}`}>
                                {getStatusText(doorPos, 'door')}
                            </span>
                        </div>
                    </div>

                    {/* Door Tracks (Side Rails) - Always visible on top sides */}
                    <div className="absolute top-0 left-0 w-3 h-full bg-slate-800 border-r border-slate-900 z-50"></div>
                    <div className="absolute top-0 right-0 w-3 h-full bg-slate-800 border-l border-slate-900 z-50"></div>
                </div>

            </div>

            {/* --- CONTROLS --- */}
            <div className="flex flex-col gap-6 w-full max-w-sm">
                
                {/* Door Controls */}
                <div className="bg-slate-900/50 p-5 rounded-xl border border-slate-700/50 backdrop-blur-sm">
                    <div className="flex justify-between items-center mb-4">
                         <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wide flex items-center gap-2">
                            Garage
                            {isDoorMoving && <span className="flex h-2 w-2 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                            </span>}
                         </h3>
                         <span className="text-xs font-mono text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-800">{currentDoorCmd}</span>
                    </div>
                    
                    <div className="flex gap-2">
                        <button 
                            onClick={() => onPublish(doorTopic, 'OPEN')}
                            className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-lg font-medium transition-all active:scale-95 ${
                                currentDoorCmd === 'OPEN' 
                                ? 'bg-gradient-to-b from-green-500 to-green-600 text-white shadow-[0_0_15px_rgba(34,197,94,0.4)] border border-green-400' 
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-600'
                            }`}
                        >
                            <ArrowUp size={20} /> <span className="text-xs">APRI</span>
                        </button>
                        
                        <button 
                            onClick={() => onPublish(doorTopic, 'STOP')}
                            className={`flex-none w-16 flex flex-col items-center justify-center gap-1 py-3 rounded-lg font-medium transition-all active:scale-95 ${
                                currentDoorCmd === 'STOP' 
                                ? 'bg-gradient-to-b from-orange-500 to-orange-600 text-white shadow-[0_0_15px_rgba(249,115,22,0.4)] border border-orange-400' 
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-600'
                            }`}
                        >
                            <Pause size={20} fill="currentColor" /> <span className="text-xs">STOP</span>
                        </button>

                        <button 
                            onClick={() => onPublish(doorTopic, 'CLOSED')}
                            className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-lg font-medium transition-all active:scale-95 ${
                                currentDoorCmd === 'CLOSED' 
                                ? 'bg-gradient-to-b from-red-500 to-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.4)] border border-red-400' 
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-600'
                            }`}
                        >
                            <ArrowDown size={20} /> <span className="text-xs">CHIUDI</span>
                        </button>
                    </div>
                </div>

                {/* Hoist/Hook Controls */}
                <div className="bg-slate-900/50 p-5 rounded-xl border border-slate-700/50 backdrop-blur-sm">
                    <div className="flex justify-between items-center mb-4">
                         <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wide flex items-center gap-2">
                            Argano / Gancio
                            {isLiftMoving && <span className="flex h-2 w-2 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-500 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-yellow-500"></span>
                            </span>}
                         </h3>
                         <span className="text-xs font-mono text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-800">{currentLiftCmd}</span>
                    </div>

                    <div className="flex gap-2">
                        <button 
                            onClick={() => onPublish(liftTopic, 'UP')}
                             className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-lg font-medium transition-all active:scale-95 ${
                                currentLiftCmd === 'UP' 
                                ? 'bg-gradient-to-b from-yellow-500 to-yellow-600 text-white shadow-[0_0_15px_rgba(234,179,8,0.4)] border border-yellow-400' 
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-600'
                            }`}
                        >
                            <ArrowUp size={20} /> <span className="text-xs">SALI</span>
                        </button>

                        <button 
                            onClick={() => onPublish(liftTopic, 'STOP')}
                             className={`flex-none w-16 flex flex-col items-center justify-center gap-1 py-3 rounded-lg font-medium transition-all active:scale-95 ${
                                currentLiftCmd === 'STOP' 
                                ? 'bg-gradient-to-b from-orange-500 to-orange-600 text-white shadow-[0_0_15px_rgba(249,115,22,0.4)] border border-orange-400' 
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-600'
                            }`}
                        >
                            <Pause size={20} fill="currentColor" /> <span className="text-xs">STOP</span>
                        </button>

                        <button 
                            onClick={() => onPublish(liftTopic, 'DOWN')}
                             className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-lg font-medium transition-all active:scale-95 ${
                                currentLiftCmd === 'DOWN' 
                                ? 'bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-[0_0_15px_rgba(59,130,246,0.4)] border border-blue-400' 
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-600'
                            }`}
                        >
                            <ArrowDown size={20} /> <span className="text-xs">SCENDI</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
        
        {/* Helper style for the vibration animation */}
        <style>{`
            @keyframes vibrate {
                0% { transform: translate3d(0, 0, 0) rotate(0deg); }
                25% { transform: translate3d(1px, 0, 0) rotate(0.5deg); }
                50% { transform: translate3d(0, 0, 0) rotate(0deg); }
                75% { transform: translate3d(-1px, 0, 0) rotate(-0.5deg); }
                100% { transform: translate3d(0, 0, 0) rotate(0deg); }
            }
        `}</style>
    </div>
  );
};

const Dashboard: React.FC<DashboardProps> = ({ 
  widgets, data, history, onPublish, connectionStatus,
  rules, onAddRule, onDeleteRule, onToggleRule // Props ricevute da App
}) => {
  
  const [isAutoPanelOpen, setIsAutoPanelOpen] = useState(false);

  const getIcon = (type: string, name: string) => {
    const lowerName = name.toLowerCase();
    if (type === 'switch') return <Power size={24} />;
    if (lowerName.includes('temp')) return <Thermometer size={24} />;
    if (lowerName.includes('umi') || lowerName.includes('hum')) return <Droplets size={24} />;
    if (lowerName.includes('luce') || lowerName.includes('light')) return <Lightbulb size={24} />;
    if (lowerName.includes('porta') || lowerName.includes('door')) return <Warehouse size={24} />;
    return <Activity size={24} />;
  };

  const formatValue = (val: string | undefined) => {
    if (val === undefined) return '--';
    const num = parseFloat(val);
    if (!isNaN(num)) return num % 1 !== 0 ? num.toFixed(1) : num.toString();
    return val;
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="p-6 pb-24 max-w-7xl mx-auto relative">
      
      {/* MODALE AUTOMAZIONI */}
      {isAutoPanelOpen && (
        <AutomationPanel 
          widgets={widgets}
          rules={rules}
          onAddRule={onAddRule}
          onDeleteRule={onDeleteRule}
          onToggleRule={onToggleRule}
          onClose={() => setIsAutoPanelOpen(false)}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-2xl font-bold text-white tracking-tight">Garage Dashboard</h1>
        
        <div className="flex items-center gap-4">
          <button onClick={() => setIsAutoPanelOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-white transition-all shadow-lg hover:shadow-purple-500/20 group">
            <Zap size={18} className={rules.some(r => r.enabled) ? "text-purple-400 fill-purple-400" : "text-slate-400"} />
            <span className="text-sm font-medium">Automazioni</span>
            {rules.filter(r => r.enabled).length > 0 && (<span className="ml-1 px-1.5 py-0.5 bg-purple-500 text-white text-[10px] rounded-full font-bold">{rules.filter(r => r.enabled).length}</span>)}
          </button>

          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors duration-500 ${connectionStatus === 'connected' ? 'bg-green-500/10 text-green-400 border-green-500/20' : connectionStatus === 'connecting' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
            <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-400 shadow-[0_0_8px_currentColor]' : 'bg-red-400'}`}></div>
            {connectionStatus === 'connected' ? 'CONNESSO' : connectionStatus === 'connecting' ? 'CONNESSIONE...' : 'DISCONNESSO'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* VISUALIZER SECTION (Ora incluso!) */}
        <GarageVisualizer data={data} onPublish={onPublish} />

        {/* WIDGETS SECTION */}
        {widgets.map(widget => {
          const currentValue = data[widget.topicSub];
          const widgetHistory = history[widget.topicSub] || [];
          const activeRuleForWidget = rules.find(r => r.enabled && r.triggerTopic === widget.topicSub);

          if (widget.type === 'chart') {
            return (
                <div key={widget.id} className="col-span-1 md:col-span-2 lg:col-span-2 bg-surface rounded-xl border border-slate-700 shadow-xl overflow-hidden flex flex-col hover:border-slate-600 transition-colors group">
                    <div className="p-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/50">
                        <div className="flex items-center gap-3">
                             <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400 group-hover:text-purple-300 transition-colors"><LineChart size={20} /></div>
                             <div><h3 className="font-semibold text-white">{widget.name}</h3><p className="text-xs text-slate-500 font-mono">Storico: {widget.topicSub}</p></div>
                        </div>
                        <div className="text-right"><span className="text-2xl font-bold text-white tabular-nums">{formatValue(currentValue)}</span><span className="text-sm text-slate-400 ml-1">{widget.unit}</span></div>
                    </div>
                    <div className="h-64 w-full p-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={widgetHistory}>
                                <defs><linearGradient id={`color-${widget.id}-big`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#a855f7" stopOpacity={0.4}/><stop offset="95%" stopColor="#a855f7" stopOpacity={0}/></linearGradient></defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                                <XAxis dataKey="timestamp" tickFormatter={formatTime} stroke="#64748b" fontSize={12} tickMargin={10} />
                                <YAxis domain={['auto', 'auto']} stroke="#64748b" fontSize={12} />
                                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff', borderRadius: '8px' }} labelFormatter={(label) => formatTime(label)} formatter={(value: number) => [value.toFixed(2), widget.unit]} />
                                <Area type="monotone" dataKey="value" stroke="#a855f7" strokeWidth={3} fillOpacity={1} fill={`url(#color-${widget.id}-big)`} activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }} animationDuration={1000} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )
          }

          const isOn = currentValue === (widget.payloadOn || 'ON');
          return (
            <div key={widget.id} className="bg-surface rounded-xl border border-slate-700 shadow-xl overflow-hidden flex flex-col hover:border-slate-500 transition-all duration-300 group hover:-translate-y-1 relative">
              {activeRuleForWidget && (
                 <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-purple-500 animate-pulse shadow-[0_0_8px_rgba(168,85,247,0.8)]" title={`Automazione attiva: ${activeRuleForWidget.name}`}></div>
              )}
              <div className="p-5 flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg transition-colors ${widget.type === 'switch' && isOn ? 'bg-amber-500/20 text-amber-500' : 'bg-slate-700/50 text-slate-400 group-hover:text-slate-300'}`}>{getIcon(widget.type, widget.name)}</div>
                  <div><h3 className="font-semibold text-white group-hover:text-primary transition-colors">{widget.name}</h3><p className="text-xs text-slate-500 font-mono mt-0.5">{widget.topicSub}</p></div>
                </div>
                {widget.type === 'switch' && (
                  <button onClick={() => { const nextPayload = isOn ? (widget.payloadOff || 'OFF') : (widget.payloadOn || 'ON'); if (widget.topicPub) onPublish(widget.topicPub, nextPayload); }} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-slate-900 ${isOn ? 'bg-primary' : 'bg-slate-700'}`}>
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isOn ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                )}
              </div>
              <div className="px-5 pb-2">
                 <div className="flex items-baseline gap-1"><span className="text-3xl font-bold text-white tracking-tight tabular-nums">{formatValue(currentValue)}</span><span className="text-slate-400 font-medium">{widget.unit}</span></div>
              </div>
              {widget.type === 'sensor' && (
                <div className="h-24 w-full mt-auto relative">
                    <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent to-surface/20 pointer-events-none z-10"></div>
                    <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={widgetHistory}>
                        <defs><linearGradient id={`color-${widget.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient></defs>
                        <XAxis dataKey="timestamp" hide /><YAxis hide domain={['auto', 'auto']} />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff', fontSize: '12px', borderRadius: '4px' }} itemStyle={{ color: '#fff' }} labelFormatter={() => ''} formatter={(value: number) => [value.toFixed(1), widget.unit]} />
                        <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill={`url(#color-${widget.id})`} animationDuration={1000} />
                    </AreaChart>
                    </ResponsiveContainer>
                </div>
              )}
              {widget.type === 'switch' && (
                  <div className="h-6 bg-slate-900/30 border-t border-slate-700/50 flex items-center justify-center transition-colors group-hover:bg-slate-800/50"><span className={`text-[10px] uppercase tracking-widest font-bold ${isOn ? 'text-green-500' : 'text-slate-500'}`}>{isOn ? 'Attivo' : 'Spento'}</span></div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Dashboard;