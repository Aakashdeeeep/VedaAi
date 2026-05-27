import { WebSocket, WebSocketServer } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { IncomingMessage } from 'http';

interface WsClient {
  id: string;
  ws: WebSocket;
  subscriptions: Set<string>;
}

interface WsMessage {
  type: string;
  assignmentId?: string;
  jobId?: string;
  status?: string;
  progress?: number;
  message?: string;
  paperId?: string;
  error?: string;
  clientId?: string;
}

class WebSocketManager {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, WsClient> = new Map();

  init(server: any) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      const clientId = uuidv4();
      const client: WsClient = { id: clientId, ws, subscriptions: new Set() };
      this.clients.set(clientId, client);

      this.send(ws, { type: 'connected', clientId });

      ws.on('message', (data: Buffer) => {
        try {
          const msg = JSON.parse(data.toString()) as WsMessage;
          if (msg.type === 'subscribe' && msg.assignmentId) {
            client.subscriptions.add(msg.assignmentId);
          } else if (msg.type === 'unsubscribe' && msg.assignmentId) {
            client.subscriptions.delete(msg.assignmentId);
          }
        } catch {
          // ignore invalid messages
        }
      });

      ws.on('close', () => {
        this.clients.delete(clientId);
      });

      ws.on('error', (err) => {
        console.error(`WS client ${clientId} error:`, err);
        this.clients.delete(clientId);
      });
    });

    console.log('WebSocket server initialized at /ws');
  }

  private send(ws: WebSocket, data: WsMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  broadcast(assignmentId: string, data: WsMessage) {
    this.clients.forEach((client) => {
      if (client.subscriptions.has(assignmentId)) {
        this.send(client.ws, data);
      }
    });
  }

  broadcastAll(data: WsMessage) {
    this.clients.forEach((client) => {
      this.send(client.ws, data);
    });
  }
}

export const wsManager = new WebSocketManager();
export default wsManager;
