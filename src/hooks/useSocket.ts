import { useEffect, useState } from "react";
import socketService from "@/services/SocketService";

/**
 * Custom hook to handle real-time synchronization for a specific screen.
 * @param screenName The name of the screen/feature to join (e.g., "JobOrder")
 * @returns An object containing the last update received.
 */
export const useScreenSocket = (screenName: string) => {
  const [lastUpdate, setLastUpdate] = useState<any>(null);

  useEffect(() => {
    const eventName = `${screenName}Updated`;

    const initSocket = async () => {
      await socketService.connect();
      await socketService.joinScreen(screenName);
    };

    initSocket();

    // Listen for updates related to this screen
    socketService.on(eventName, (data: any) => {
      console.log(`[Socket] ${eventName} received:`, data);
      setLastUpdate(data);
    });

    return () => {
      socketService.leaveScreen(screenName);
      socketService.off(eventName);
    };
  }, [screenName]);

  return { lastUpdate };
};
