import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import { ArrowLeft, Navigation, MapPin } from 'lucide-react-native';

export default function MapScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [loading, setLoading] = useState(true);

    const startLat = parseFloat(params.startLat as string) || 20.8651;
    const startLng = parseFloat(params.startLng as string) || 106.6838;
    const startName = (params.startName as string) || "Điểm xuất phát";

    const endLat = parseFloat(params.endLat as string) || 20.8443;
    const endLng = parseFloat(params.endLng as string) || 106.7231;
    const endName = (params.endName as string) || "Điểm đến";
    const isoCode = (params.isoCode as string) || "CONTAINER";

    // Local IP address of developer machine for OSRM docker backend access from emulator
    const localOsrmUrl = "http://10.0.2.2:8733";
    const publicOsrmUrl = "https://router.project-osrm.org";

    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
            <link rel="stylesheet" href="https://unpkg.com/leaflet@1.7.1/dist/leaflet.css" />
            <script src="https://unpkg.com/leaflet@1.7.1/dist/leaflet.js"></script>
            <style>
                body { margin: 0; padding: 0; }
                #map { height: 100vh; width: 100vw; }
                .custom-marker {
                    border-radius: 50%;
                    border: 2px solid white;
                    box-shadow: 0px 2px 6px rgba(0,0,0,0.4);
                }
            </style>
        </head>
        <body>
            <div id="map"></div>
            <script>
                const map = L.map('map', { zoomControl: false });
                
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; OpenStreetMap contributors'
                }).addTo(map);

                const startCoords = [${startLat}, ${startLng}];
                const endCoords = [${endLat}, ${endLng}];

                // Custom green marker for pickup
                const pickupIcon = L.divIcon({
                    html: '<div style="background-color: #10B981; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3)"></div>',
                    className: '',
                    iconSize: [14, 14],
                    iconAnchor: [7, 7]
                });

                // Custom red marker for delivery
                const deliveryIcon = L.divIcon({
                    html: '<div style="background-color: #EF4444; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3)"></div>',
                    className: '',
                    iconSize: [14, 14],
                    iconAnchor: [7, 7]
                });

                L.marker(startCoords, { icon: pickupIcon }).addTo(map).bindPopup("<b>Điểm đi:</b> ${startName}");
                L.marker(endCoords, { icon: deliveryIcon }).addTo(map).bindPopup("<b>Điểm đến:</b> ${endName}");

                const bounds = L.latLngBounds([startCoords, endCoords]);
                map.fitBounds(bounds, { padding: [50, 50] });

                const routeGeometryStr = '${params.routeGeometry || ""}';
                let hasDrawn = false;

                if (routeGeometryStr) {
                    try {
                        const coords = JSON.parse(routeGeometryStr); // array of [lng, lat]
                        if (coords && coords.length > 0) {
                            const path = coords.map(coord => [coord[1], coord[0]]); // swap to [lat, lng]
                            const polyline = L.polyline(path, {
                                color: '#2563EB',
                                weight: 6,
                                opacity: 0.8,
                                lineJoin: 'round'
                            }).addTo(map);

                            map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
                            hasDrawn = true;
                            
                            // Calculate total geodesic distance using Leaflet helper
                            let distMeters = 0;
                            for (let i = 0; i < path.length - 1; i++) {
                                const p1 = L.latLng(path[i]);
                                const p2 = L.latLng(path[i+1]);
                                distMeters += p1.distanceTo(p2);
                            }
                            const distKm = (distMeters / 1000).toFixed(1);
                            // Assume average driving speed inside port area/suburbs is 25km/h (approx 416 meters per minute)
                            const durationMin = Math.max(2, Math.round(distMeters / 416));
                            
                            window.ReactNativeWebView.postMessage(JSON.stringify({
                                distance: distKm,
                                duration: durationMin
                            }));
                        }
                    } catch (e) {
                        console.log("Failed to parse pre-saved routeGeometry, falling back to OSRM query...", e);
                    }
                }

                if (!hasDrawn) {
                    // Fetch driving route from OSRM as fallback
                    const coordinates = '${startLng},${startLat};${endLng},${endLat}';
                    const localUrl = '${localOsrmUrl}/route/v1/driving/' + coordinates + '?overview=full&geometries=geojson';
                    const publicUrl = '${publicOsrmUrl}/route/v1/driving/' + coordinates + '?overview=full&geometries=geojson';

                    function drawRoute(data) {
                        if (data.routes && data.routes.length > 0) {
                            const route = data.routes[0];
                            const geojson = route.geometry;
                            const path = geojson.coordinates.map(coord => [coord[1], coord[0]]);
                            
                            const polyline = L.polyline(path, {
                                color: '#2563EB',
                                weight: 6,
                                opacity: 0.8,
                                lineJoin: 'round'
                            }).addTo(map);

                            map.fitBounds(polyline.getBounds(), { padding: [40, 40] });

                            window.ReactNativeWebView.postMessage(JSON.stringify({
                                distance: (route.distance / 1000).toFixed(1),
                                duration: Math.round(route.duration / 60)
                            }));
                        }
                    }

                    fetch(localUrl)
                        .then(res => res.json())
                        .then(data => drawRoute(data))
                        .catch(err => {
                            console.log("Local OSRM offline, trying public server...", err);
                            fetch(publicUrl)
                                .then(res => res.json())
                                .then(data => drawRoute(data))
                                .catch(err2 => console.error("OSRM Routing failed entirely:", err2));
                        });
                }
            </script>
        </body>
        </html>
    `;

    const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: number } | null>(null);

    const handleMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.distance && data.duration) {
                setRouteInfo(data);
            }
        } catch (e) {
            console.error("Message parse failed:", e);
        }
    };

    return (
        <View className="flex-1 bg-slate-900">
            {/* Header */}
            <View className="flex-row items-center px-4 pt-12 pb-4 bg-slate-900 border-b border-slate-800">
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="p-2 rounded-full bg-slate-800/80 mr-3"
                >
                    <ArrowLeft size={22} color="white" />
                </TouchableOpacity>
                <View className="flex-1">
                    <Text className="text-white font-black text-lg">{isoCode}</Text>
                    <Text className="text-slate-400 text-xs mt-0.5">Bản đồ định tuyến nội bộ</Text>
                </View>
                <View className="bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full flex-row items-center">
                    <Navigation size={12} color="#3B82F6" className="mr-1.5 animate-pulse" />
                    <Text className="text-blue-400 text-[10px] font-bold uppercase tracking-wider">Live Route</Text>
                </View>
            </View>

            {/* Map Frame View */}
            <View className="flex-1 relative">
                <WebView
                    source={{ html: htmlContent }}
                    onLoadEnd={() => setLoading(false)}
                    onMessage={handleMessage}
                    style={{ flex: 1 }}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                />

                {loading && (
                    <View className="absolute inset-0 bg-slate-950/80 items-center justify-center">
                        <ActivityIndicator size="large" color="#3B82F6" />
                        <Text className="text-slate-400 text-sm font-medium mt-3">Đang vẽ bản đồ hành trình nội bộ...</Text>
                    </View>
                )}
            </View>

            {/* Navigation Drawer Card */}
            <View className="p-5 bg-slate-900 border-t border-slate-800 rounded-t-[32px] shadow-2xl">
                <View className="flex-row justify-between items-center mb-4">
                    <View className="flex-row items-center">
                        <MapPin size={18} color="#10B981" />
                        <Text className="text-slate-300 font-bold ml-2 text-sm">Hành trình chi tiết</Text>
                    </View>
                    {routeInfo && (
                        <View className="flex-row items-center bg-slate-800 px-3 py-1.5 rounded-xl">
                            <Text className="text-blue-400 font-extrabold text-sm">{routeInfo.distance} km</Text>
                            <View className="w-1 h-1 bg-slate-600 rounded-full mx-2" />
                            <Text className="text-orange-400 font-extrabold text-sm">{routeInfo.duration} phút</Text>
                        </View>
                    )}
                </View>

                <View className="space-y-3">
                    <View className="flex-row items-center bg-slate-800/40 p-3 rounded-2xl border border-slate-800">
                        <View className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-3" />
                        <View className="flex-1">
                            <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Từ (Start)</Text>
                            <Text className="text-slate-200 font-bold text-sm mt-0.5" numberOfLines={1}>{startName}</Text>
                        </View>
                    </View>

                    <View className="flex-row items-center bg-slate-800/40 p-3 rounded-2xl border border-slate-800">
                        <View className="w-2.5 h-2.5 rounded-full bg-red-500 mr-3" />
                        <View className="flex-1">
                            <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Đến (Destination)</Text>
                            <Text className="text-slate-200 font-bold text-sm mt-0.5" numberOfLines={1}>{endName}</Text>
                        </View>
                    </View>
                </View>
            </View>
        </View>
    );
}
