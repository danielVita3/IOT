export type WidgetType = 'sensor' | 'switch' | 'chart';

export interface Widget {
  id: string;
  name: string;
  type: WidgetType;
  topicSub: string; // Topic to listen to (e.g., garage/temp)
  topicPub?: string; // Topic to publish to (e.g., garage/light/set)
  payloadOn?: string;
  payloadOff?: string;
  unit?: string;
  icon?: string; // Icon name
  color?: string; // Tailwind color class
}

export interface MqttConfig {
  brokerUrl: string; // ws://broker.hivemq.com:8000/mqtt
  username?: string;
  password?: string;
  clientId: string;
}

export interface DataPoint {
  timestamp: number;
  value: number;
}

export interface HistoryData {
  [topic: string]: DataPoint[];
}

export interface RealtimeData {
  [topic: string]: string;
}
// --- Aggiungi questo in coda a types.ts ---

export interface AutomationRule {
  id: string;
  name: string;
  triggerTopic: string;
  condition: '>' | '<' | '==' | '>=' | '<=';
  threshold: number;
  actionTopic: string;
  actionPayload: string;
  enabled: boolean;
}
