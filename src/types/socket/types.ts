export interface ClientToServerEvents {
  join: (data: { userId: string }) => void;
  joinRoom: (data: { roomId: string }) => void;
  leaveRoom: (roomId: string) => void;
  sendMessage: (data: { roomId: string; message: string }) => void;
}

export interface ServerToClientEvents {
  notification: (data: { type: string; message: string }) => void;
  messageReceived: (data: {
    userId: string;
    username: string;
    message: string;
    timestamp: string;
  }) => void;
  userJoined: (data: { userId: string; username: string }) => void;
  userLeft: (data: { userId: string; username: string }) => void;
}

export interface SocketData {
  userId: string;
  email: string;
  username: string;
}
