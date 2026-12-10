import { useCallback, useEffect, useRef, useState } from "react";
import { getWsBaseUrl } from "@/services/apiClient";

export function useWebSocket(endpointPath = "/transcription/stream") {
  const [connectionState, setConnectionState] = useState("disconnected"); // disconnected | connecting | connected | error
  const [messages, setMessages] = useState([]);
  const [lastError, setLastError] = useState(null);
  const wsRef = useRef(null);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectionState("disconnected");
  }, []);

  const connect = useCallback(
    (queryParams = "") => {
      disconnect();
      setLastError(null);
      setConnectionState("connecting");

      try {
        const base = getWsBaseUrl();
        const url = `${base}${endpointPath}${queryParams}`;
        const socket = new WebSocket(url);
        wsRef.current = socket;

        socket.onopen = () => {
          setConnectionState("connected");
        };

        socket.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            setMessages((prev) => [...prev, parsed]);
          } catch {
            setMessages((prev) => [...prev, { text: event.data, timestamp: new Date().toLocaleTimeString() }]);
          }
        };

        socket.onerror = () => {
          setConnectionState("error");
          setLastError(`WebSocket connection failed (${url}). Ensure FastAPI WebSocket server is running.`);
        };

        socket.onclose = () => {
          setConnectionState((prev) => (prev === "error" ? "error" : "disconnected"));
        };
      } catch (err) {
        setConnectionState("error");
        setLastError(err.message || "Unable to open WebSocket connection.");
      }
    },
    [disconnect, endpointPath]
  );

  const sendPayload = useCallback((payload) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return false;
    }
    wsRef.current.send(typeof payload === "string" || payload instanceof Blob || payload instanceof ArrayBuffer ? payload : JSON.stringify(payload));
    return true;
  }, []);

  const clearMessages = useCallback(() => setMessages([]), []);

  useEffect(() => {
    return () => disconnect();
  }, [disconnect]);

  return {
    connectionState,
    messages,
    lastError,
    connect,
    disconnect,
    sendPayload,
    clearMessages,
  };
}
