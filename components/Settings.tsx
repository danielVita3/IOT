import React, { useState } from 'react';
import { MqttConfig, Widget, WidgetType } from '../types';
import { Save, Trash2, Plus, Wifi, Server, Activity, Info } from 'lucide-react';

interface SettingsProps {
  config: MqttConfig;
  widgets: Widget[];
  onSaveConfig: (cfg: MqttConfig) => void;
  onAddWidget: (w: Widget) => void;
  onRemoveWidget: (id: string) => void;
}

const Settings: React.FC<SettingsProps> = ({ config, widgets, onSaveConfig, onAddWidget, onRemoveWidget }) => {
  const [localConfig, setLocalConfig] = useState<MqttConfig>(config);
  
  // Form state for new widget
  const [newWidget, setNewWidget] = useState<Partial<Widget>>({
    type: 'sensor',
    topicSub: 'garage/',
    color: 'blue'
  });

  const handleConfigChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalConfig({ ...localConfig, [e.target.name]: e.target.value });
  };

  const saveConnection = () => {
    onSaveConfig(localConfig);
  };

  const handleAddWidget = () => {
    if (!newWidget.name || !newWidget.topicSub) return;
    
    const widget: Widget = {
      id: Date.now().toString(),
      name: newWidget.name,
      type: newWidget.type as WidgetType,
      topicSub: newWidget.topicSub,
      topicPub: newWidget.topicPub || '',
      payloadOn: newWidget.payloadOn || 'ON',
      payloadOff: newWidget.payloadOff || 'OFF',
      unit: newWidget.unit || '',
      icon: newWidget.icon || 'circle',
      color: newWidget.color || 'blue'
    };
    
    onAddWidget(widget);
    setNewWidget({ type: 'sensor', topicSub: 'garage/', color: 'blue', name: '' }); // Reset
  };

  return (
    <div className="space-y-8 p-6 max-w-4xl mx-auto pb-24">
      
      {/* MQTT Connection Section */}
      <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <Server className="text-primary w-6 h-6" />
          <h2 className="text-xl font-bold text-white">Configurazione MQTT Broker</h2>
        </div>
        
        <div className="bg-blue-900/20 border border-blue-800 p-4 rounded-lg mb-6 flex gap-3">
            <Info className="text-blue-400 shrink-0" size={20} />
            <div className="text-sm text-blue-200">
                <p className="font-bold mb-1">Nota sulle porte:</p>
                <p>
                    Questa interfaccia web usa <strong>WebSockets</strong>. 
                    Se il tuo broker Mosquitto locale usa la porta standard <strong>1883</strong> (TCP) per l'ESP32, 
                    devi abilitare anche una porta WebSocket (es. <strong>9001</strong>) nel file <code>mosquitto.conf</code> per far funzionare questo sito.
                </p>
                <code className="block mt-2 bg-black/30 p-2 rounded text-xs font-mono">
                    listener 1883<br/>
                    protocol mqtt<br/>
                    <br/>
                    listener 9001<br/>
                    protocol websockets
                </code>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Broker URL (Websocket)</label>
            <input
              type="text"
              name="brokerUrl"
              value={localConfig.brokerUrl}
              onChange={handleConfigChange}
              placeholder="ws://localhost:1883"
              className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:ring-2 focus:ring-primary outline-none"
            />
            <p className="text-xs text-slate-500 mt-1">Es. ws://localhost:9001 (Websocket) o ws://localhost:1883</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Client ID</label>
            <input
              type="text"
              name="clientId"
              value={localConfig.clientId}
              onChange={handleConfigChange}
              className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Username (Opzionale)</label>
            <input
              type="text"
              name="username"
              value={localConfig.username || ''}
              onChange={handleConfigChange}
              className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Password (Opzionale)</label>
            <input
              type="password"
              name="password"
              value={localConfig.password || ''}
              onChange={handleConfigChange}
              className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
        </div>

        <button 
          onClick={saveConnection}
          className="mt-6 flex items-center gap-2 bg-primary hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Save size={18} />
          Salva e Connetti
        </button>
      </div>

      {/* Widget Management Section */}
      <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <Activity className="text-accent w-6 h-6" />
          <h2 className="text-xl font-bold text-white">Gestione Dispositivi</h2>
        </div>

        {/* Add Widget Form */}
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700 mb-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wide">Aggiungi Nuovo Dispositivo</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
             <input
              placeholder="Nome (es. Luce Garage)"
              value={newWidget.name || ''}
              onChange={e => setNewWidget({...newWidget, name: e.target.value})}
              className="bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white"
            />
             <select
              value={newWidget.type}
              onChange={e => setNewWidget({...newWidget, type: e.target.value as WidgetType})}
              className="bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white"
            >
              <option value="sensor">Sensore (Lettura)</option>
              <option value="switch">Interruttore (On/Off)</option>
            </select>
            <input
              placeholder="Topic Subscribe (es. garage/temp)"
              value={newWidget.topicSub || ''}
              onChange={e => setNewWidget({...newWidget, topicSub: e.target.value})}
              className="bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white"
            />
          </div>
          
          {newWidget.type === 'switch' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
              <input
                placeholder="Topic Publish (es. garage/light/set)"
                value={newWidget.topicPub || ''}
                onChange={e => setNewWidget({...newWidget, topicPub: e.target.value})}
                className="bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white"
              />
               <input
                placeholder="Payload ON (default: ON)"
                value={newWidget.payloadOn || ''}
                onChange={e => setNewWidget({...newWidget, payloadOn: e.target.value})}
                className="bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white"
              />
               <input
                placeholder="Payload OFF (default: OFF)"
                value={newWidget.payloadOff || ''}
                onChange={e => setNewWidget({...newWidget, payloadOff: e.target.value})}
                className="bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white"
              />
            </div>
          )}

          {newWidget.type === 'sensor' && (
             <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                <input
                placeholder="Unità di misura (es. °C, %)"
                value={newWidget.unit || ''}
                onChange={e => setNewWidget({...newWidget, unit: e.target.value})}
                className="bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white"
              />
             </div>
          )}

          <button 
            onClick={handleAddWidget}
            className="w-full flex justify-center items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium"
          >
            <Plus size={16} />
            Aggiungi Dispositivo
          </button>
        </div>

        {/* Existing Widgets List */}
        <div className="space-y-2">
          {widgets.map(w => (
            <div key={w.id} className="flex justify-between items-center bg-slate-900 p-3 rounded border border-slate-800">
              <div className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full ${w.type === 'switch' ? 'bg-accent' : w.type === 'chart' ? 'bg-purple-500' : 'bg-primary'}`}></span>
                <div>
                  <p className="font-medium text-white">{w.name}</p>
                  <p className="text-xs text-slate-500 font-mono">{w.topicSub}</p>
                </div>
              </div>
              <button 
                onClick={() => onRemoveWidget(w.id)}
                className="text-red-400 hover:text-red-300 p-2 hover:bg-slate-800 rounded transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {widgets.length === 0 && (
            <p className="text-slate-500 text-center py-4">Nessun dispositivo configurato.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;