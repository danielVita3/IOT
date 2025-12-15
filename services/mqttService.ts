import mqtt, { MqttClient } from 'mqtt';
import { MqttConfig } from '../types';

// Helper to validate WS URL
export const validateBrokerUrl = (url: string): boolean => {
  return url.startsWith('ws://') || url.startsWith('wss://');
};

export const connectToBroker = (config: MqttConfig): MqttClient => {
  console.log(`Connessione al broker: ${config.brokerUrl}`);
  
  const client = mqtt.connect(config.brokerUrl, {
    clientId: config.clientId,
    username: config.username,
    password: config.password,
    clean: true,
    reconnectPeriod: 5000,
    connectTimeout: 30 * 1000,
  });

  return client;
};
