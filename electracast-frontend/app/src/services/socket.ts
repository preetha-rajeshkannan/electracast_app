// @ts-ignore
import { Socket } from "socket.io-client";
import io from "socket.io-client/dist/socket.io.js";
import { API_BASE_URL } from "../config/api";

class SocketService {
    private socket: Socket | null = null;

    connect() {
        if (!this.socket) {
            console.log("🔌 Initializing Socket connection to:", API_BASE_URL);
            this.socket = io(API_BASE_URL, {
                transports: ["websocket"],
                autoConnect: true,
            });

            this.socket.on("connect", () => {
                console.log("Socket connected:", this.socket?.id);
            });

            this.socket.on("disconnect", (reason) => {
                console.log("Socket disconnected:", reason);
            });

            this.socket.on("connect_error", (error) => {
                console.error("Socket connect_error:", error);
            });
        }
        return this.socket;
    }

    getSocket() {
        return this.socket || this.connect();
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    joinRoom(roomName: string) {
        if (this.socket) {
            this.socket.emit("joinRoom", roomName);
            console.log("Joined room:", roomName);
        }
    }

    leaveRoom(roomName: string) {
        if (this.socket) {
            this.socket.emit("leaveRoom", roomName);
            console.log("Left room:", roomName);
        }
    }
}

export default new SocketService();
