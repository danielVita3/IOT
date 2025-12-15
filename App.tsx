import React, { useState, useEffect, useRef } from 'react';
import { MqttClient } from 'mqtt';
import { LayoutDashboard, Settings as SettingsIcon, AlertTriangle, X, LineChart } from 'lucide-react';

// Assicurati che AutomationRule sia esportato anche da ./types
import { Widget, MqttConfig, RealtimeData, HistoryData, AutomationRule } from './types';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import Statistics from './components/Statistics';
import { connectToBroker, validateBrokerUrl } from './services/mqttService';
import { saveReading, pruneOldData } from './services/db';

// Default Config
const DEFAULT_CONFIG: MqttConfig = {
  brokerUrl: 'ws://localhost:1883', 
  clientId: `smartgarage_${Math.random().toString(16).slice(2, 8)}`,
  username: '',
  password: ''
};

// Sample Initial Widgets
const DEFAULT_WIDGETS: Widget[] = [
  { id: '1', name: 'Stato Porta Garage', type: 'switch', topicSub: 'garage/door', topicPub: 'garage/door', payloadOn: 'OPEN', payloadOff: 'CLOSED', icon: 'door' },
  { id: '2', name: 'Ponte Sollevatore', type: 'switch', topicSub: 'garage/lift', topicPub: 'garage/lift', payloadOn: 'UP', payloadOff: 'DOWN', icon: 'activity' },
  { id: '3', name: 'Temperatura Officina', type: 'sensor', topicSub: 'garage/temp', unit: '°C' },
  { id: '4', name: 'Luce Principale', type: 'switch', topicSub: 'garage/light', topicPub: 'garage/light/set', payloadOn: 'ON', payloadOff: 'OFF' }
];

function App() {
  const [view, setView] = useState<'dashboard' | 'settings' | 'statistics'>('dashboard');
  
  // --- STATE PERSISTENTE ---
  const [config, setConfig] = useState<MqttConfig>(() => {
    const saved = localStorage.getItem('mqttConfig');
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });
  
  const [widgets, setWidgets] = useState<Widget[]>(() => {
    const saved = localStorage.getItem('mqttWidgets');
    return saved ? JSON.parse(saved) : DEFAULT_WIDGETS;
  });

  // NUOVO: Stato per le Regole di Automazione
  const [rules, setRules] = useState<AutomationRule[]>(() => {
    const saved = localStorage.getItem('mqttRules');
    return saved ? JSON.parse(saved) : [];
  });

  // --- STATE RUNTIME ---
  const [client, setClient] = useState<MqttClient | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'connecting'>('disconnected');
  const [lastError, setLastError] = useState<string | null>(null);
  const [data, setData] = useState<RealtimeData>({});
  const [history, setHistory] = useState<HistoryData>({});

  // Ref per evitare loop infiniti nelle automazioni
  const lastActionRef = useRef<{[ruleId: string]: number}>({});

  // Refs for callbacks to avoid stale closures in MQTT listeners
  const widgetsRef = useRef(widgets);
  const rulesRef = useRef(rules); // Ref per le regole
  useEffect(() => { widgetsRef.current = widgets; }, [widgets]);
  useEffect(() => { rulesRef.current = rules; }, [rules]);

  // --- PERSISTENZA ---
  useEffect(() => {
    localStorage.setItem('mqttConfig', JSON.stringify(config));
    localStorage.setItem('mqttWidgets', JSON.stringify(widgets));
    localStorage.setItem('mqttRules', JSON.stringify(rules)); // Salvataggio regole
  }, [config, widgets, rules]);

  // --- CONNESSIONE MQTT ---
  useEffect(() => {
    if (!validateBrokerUrl(config.brokerUrl)) {
        setLastError("URL del broker non valido. Deve iniziare con ws:// o wss://");
        return;
    }

    setConnectionStatus('connecting');
    setLastError(null);
    const mqttClient = connectToBroker(config);

    pruneOldData();

    mqttClient.on('connect', () => {
      console.log('MQTT Connected');
      setConnectionStatus('connected');
      setLastError(null);
      
      // Iscrizione ai topic dei widget
      widgetsRef.current.forEach(w => {
        if (w.topicSub) mqttClient.subscribe(w.topicSub);
      });
      // Iscrizione ai topic trigger delle regole (se non già coperti dai widget)
      rulesRef.current.forEach(r => {
        if (r.triggerTopic) mqttClient.subscribe(r.triggerTopic);
      });
    });

    mqttClient.on('error', (err) => {
      console.error('MQTT Error:', err);
      setConnectionStatus('disconnected');
      setLastError(err.message);
    });

    mqttClient.on('offline', () => { setConnectionStatus('disconnected'); });
    
    mqttClient.on('close', () => {
        if (config.brokerUrl.includes(':1883')) {
             setLastError("Connessione chiusa. Stai usando la porta 1883? I browser richiedono WebSockets (es. porta 9001), non TCP diretto.");
        } else {
             setConnectionStatus('disconnected');
        }
    });

    mqttClient.on('message', (topic, message) => {
      const msgStr = message.toString();
      const timestamp = Date.now();
      
      setData(prev => ({ ...prev, [topic]: msgStr }));

      const numVal = parseFloat(msgStr);
      if (!isNaN(numVal)) {
        setHistory(prev => {
          const currentHistory = prev[topic] || [];
          const newHistory = [...currentHistory, { timestamp, value: numVal }];
          if (newHistory.length > 50) newHistory.shift();
          return { ...prev, [topic]: newHistory };
        });
        saveReading(topic, numVal);
      }
    });

    setClient(mqttClient);

    return () => { mqttClient.end(); };
  }, [config.brokerUrl, config.username, config.password, config.clientId]); 

  // --- GESTIONE ISCRIZIONI DINAMICHE ---
  useEffect(() => {
    if (client && client.connected) {
      // Iscriviti ai widget
      widgets.forEach(w => client.subscribe(w.topicSub));
      // Iscriviti anche ai sensori delle regole (potrebbero non avere un widget visibile)
      rules.forEach(r => client.subscribe(r.triggerTopic));
    }
  }, [widgets, rules, client]);

  // --- MOTORE AUTOMAZIONI (ENGINE) ---
  // Questo useEffect gira ogni volta che arrivano nuovi dati.
  // Essendo in App.tsx, funziona indipendentemente dalla pagina visualizzata.
  useEffect(() => {
    rules.forEach(rule => {
      if (!rule.enabled) return;

      const currentValueRaw = data[rule.triggerTopic];
      if (currentValueRaw === undefined) return;
      const currentValue = parseFloat(currentValueRaw);
      if (isNaN(currentValue)) return;

      let conditionMet = false;
      switch (rule.condition) {
        case '>': conditionMet = currentValue > rule.threshold; break;
        case '<': conditionMet = currentValue < rule.threshold; break;
        case '>=': conditionMet = currentValue >= rule.threshold; break;
        case '<=': conditionMet = currentValue <= rule.threshold; break;
        case '==': conditionMet = currentValue === rule.threshold; break;
      }

      if (conditionMet) {
        const now = Date.now();
        const lastRun = lastActionRef.current[rule.id] || 0;
        const timeElapsed = now - lastRun;
        
        // Anti-spam: esegui max una volta ogni 2 secondi
        if (timeElapsed > 2000) {
           console.log(`[APP ENGINE] Rule "${rule.name}" triggered: ${currentValue} -> ${rule.actionPayload}`);
           handlePublish(rule.actionTopic, rule.actionPayload);
           lastActionRef.current[rule.id] = now;
        }
      }
    });
  }, [data, rules]); // Dipende dai dati e dalle regole

  // --- PUBLISH HANDLER ---
  const handlePublish = (topic: string, payload: string) => {
    setData(prev => ({ ...prev, [topic]: payload })); // Optimistic UI
    if (client && client.connected) {
      client.publish(topic, payload);
    } else {
        console.warn("MQTT non connesso, comando simulato localmente.");
    }
  };

  // --- WIDGET & RULE MANAGERS ---
  const handleAddWidget = (w: Widget) => setWidgets([...widgets, w]);
  const handleRemoveWidget = (id: string) => setWidgets(widgets.filter(w => w.id !== id));

  // Funzioni per gestire le regole (passate alla Dashboard)
  const addRule = (r: AutomationRule) => setRules([...rules, r]);
  const deleteRule = (id: string) => setRules(rules.filter(r => r.id !== id));
  const toggleRule = (id: string) => setRules(rules.map(r => r.id === id ? {...r, enabled: !r.enabled} : r));

  return (
    <div className="min-h-screen bg-background text-slate-200 font-sans selection:bg-primary selection:text-white flex flex-col">
      {/* Error Banner */}
      {lastError && connectionStatus === 'disconnected' && (
        <div className="bg-red-900/80 border-b border-red-700 p-4 sticky top-0 z-[60] backdrop-blur">
          <div className="max-w-7xl mx-auto flex items-start gap-3">
            <AlertTriangle className="text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
                <h3 className="font-bold text-white text-sm">Errore di Connessione</h3>
                <p className="text-red-200 text-sm mt-1">{lastError}</p>
                {config.brokerUrl.includes(':1883') && (
                    <div className="mt-2 bg-black/20 p-2 rounded text-xs text-red-100 font-mono">
                        SUGGERIMENTO: Hai attivato i WebSockets nel tuo `mosquitto.conf`?
                        <br/>
                        Aggiungi: <br/>
                        <span className="text-yellow-300">listener 9001</span><br/>
                        <span className="text-yellow-300">protocol websockets</span>
                    </div>
                )}
            </div>
            <button onClick={() => setLastError(null)} className="text-red-300 hover:text-white"><X size={20}/></button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:flex-row">
          {/* Navigation Bar */}
          <nav className="fixed bottom-0 left-0 right-0 md:relative md:w-20 bg-surface border-t md:border-t-0 md:border-r border-slate-700 z-50 flex md:flex-col justify-around md:justify-start items-center p-2 md:py-6 gap-6 md:min-h-screen">
            <div className="hidden md:block mb-6">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 font-bold text-white text-xl">
                S
              </div>
            </div>
            
            <button onClick={() => setView('dashboard')} className={`p-3 rounded-xl transition-all ${view === 'dashboard' ? 'bg-primary text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`} title="Dashboard">
              <LayoutDashboard size={24} />
            </button>
            <button onClick={() => setView('statistics')} className={`p-3 rounded-xl transition-all ${view === 'statistics' ? 'bg-primary text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`} title="Statistiche">
              <LineChart size={24} />
            </button>
            <button onClick={() => setView('settings')} className={`p-3 rounded-xl transition-all ${view === 'settings' ? 'bg-primary text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`} title="Impostazioni">
              <SettingsIcon size={24} />
            </button>
          </nav>

          <main className="flex-1 min-h-screen transition-all w-full pb-20 md:pb-0">
            {view === 'dashboard' && (
              <Dashboard 
                widgets={widgets} 
                data={data} 
                history={history}
                onPublish={handlePublish}
                connectionStatus={connectionStatus}
                // Props per le Automazioni
                rules={rules}
                onAddRule={addRule}
                onDeleteRule={deleteRule}
                onToggleRule={toggleRule}
              />
            )}
            
            {view === 'statistics' && (
                <Statistics widgets={widgets} />
            )}

            {view === 'settings' && (
              <Settings 
                config={config} 
                widgets={widgets} 
                onSaveConfig={setConfig}
                onAddWidget={handleAddWidget}
                onRemoveWidget={handleRemoveWidget}
              />
            )}
          </main>
      </div>
    </div>
  );
}

export default App;