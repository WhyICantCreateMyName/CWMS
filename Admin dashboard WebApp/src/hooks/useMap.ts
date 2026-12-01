import { MapApi } from "@/services";
import useSWR from "swr";

export const useRoute = (
  startLat?: number,
  startLng?: number,
  endLat?: number,
  endLng?: number
) => {
  return useSWR(
    startLat && startLng && endLat && endLng
      ? ["route", startLat, startLng, endLat, endLng]
      : null,
    async () => {
      const coordinates = `${startLng},${startLat};${endLng},${endLat}`;
      const res = await MapApi.getRoute(coordinates);
      if (res.status === 200 && res.data?.routes?.[0]) {
        const route = res.data.routes[0];
        return {
          coords: (route.geometry?.coordinates ?? []) as number[][],
          distanceM: (route.distance as number) ?? 0,
        };
      }
      return null;
    },
    {
      dedupingInterval: 10000,
      revalidateOnFocus: false,
    }
  );
};
