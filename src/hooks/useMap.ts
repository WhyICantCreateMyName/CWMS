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
      if (res.status === 200 && res.data?.routes?.[0]?.geometry?.coordinates) {
        return res.data.routes[0].geometry.coordinates as number[][];
      }
      return null;
    },
    {
      dedupingInterval: 10000,
      revalidateOnFocus: false,
    }
  );
};
