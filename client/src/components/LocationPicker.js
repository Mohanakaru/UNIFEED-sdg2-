import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { theme } from '../theme';

// PRESERVING USER'S API KEY
const GOOGLE_MAPS_API_KEY = 'AIzaSyD1izxumEt_jK9oEIbwRoOVZanj8wSb9nI';

const LocationPicker = ({ onLocationSelect, initialLocation }) => {
    const [address, setAddress] = useState('');
    const [loading, setLoading] = useState(false);
    const [apiKeyError, setApiKeyError] = useState(false);
    const mapRef = useRef(null);
    const markerRef = useRef(null);
    const [mapLoaded, setMapLoaded] = useState(false);

    useEffect(() => {
        if (Platform.OS === 'web') {
            window.gm_authFailure = () => {
                console.error("Google Maps API Key error.");
                setApiKeyError(true);
            };
            loadGoogleMapsScript();
        }
    }, []);

    const loadGoogleMapsScript = () => {
        if (window.google) {
            initGoogleFeatures();
            return;
        }

        if (document.querySelector('script[src*="maps.googleapis.com"]')) return;

        const script = document.createElement('script');
        // REPLACED v=beta with weekly (stable) as per user request
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&v=weekly&callback=initGoogleMaps&libraries=places,marker`;
        script.async = true;
        script.defer = true;

        window.initGoogleMaps = () => {
            initGoogleFeatures();
        };

        script.onerror = () => setApiKeyError(true);
        document.head.appendChild(script);
    };

    const initGoogleFeatures = async () => {
        try {
            // Using modern importLibrary pattern but with stable version
            const { Map } = await window.google.maps.importLibrary("maps");
            const { AdvancedMarkerElement } = await window.google.maps.importLibrary("marker");
            const { Autocomplete } = await window.google.maps.importLibrary("places");

            initAutocomplete(Autocomplete);
            initMap(Map, AdvancedMarkerElement);
        } catch (err) {
            console.error("Error loading Google Maps libraries:", err);
            setApiKeyError(true);
        }
    };

    const initAutocomplete = (Autocomplete) => {
        const input = document.getElementById('pac-input');
        if (!input) return;

        const options = {
            componentRestrictions: { country: 'in' },
            fields: ['address_components', 'geometry', 'formatted_address'],
            strictBounds: false,
        };

        // Reverting to the standard Autocomplete widget
        const autocomplete = new Autocomplete(input, options);

        autocomplete.addListener('place_changed', () => {
            const place = autocomplete.getPlace();
            if (!place.geometry) return;

            const lat = place.geometry.location.lat();
            const lng = place.geometry.location.lng();

            updateLocationInfo(place);
            updateMap(lat, lng);
        });
    };

    const initMap = async (Map, AdvancedMarkerElement) => {
        const center = initialLocation || { lat: 12.9716, lng: 77.5946 };
        const mapDiv = document.getElementById('google-map');
        if (!mapDiv) return;

        const map = new Map(mapDiv, {
            center,
            zoom: 15,
            mapId: 'DEMO_MAP_ID',
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
        });

        const marker = new AdvancedMarkerElement({
            position: center,
            map: map,
            gmpDraggable: true,
            title: "Drag to pin location",
        });

        mapRef.current = map;
        markerRef.current = marker;
        setMapLoaded(true);

        marker.addListener('dragend', () => {
            const pos = marker.position;
            // Handle both legacy and modern position objects
            const lat = typeof pos.lat === 'function' ? pos.lat() : pos.lat;
            const lng = typeof pos.lng === 'function' ? pos.lng() : pos.lng;
            reverseGeocode(lat, lng);
        });
    };

    const updateMap = (lat, lng) => {
        if (mapRef.current && markerRef.current) {
            mapRef.current.setCenter({ lat, lng });
            mapRef.current.setZoom(17);
            markerRef.current.position = { lat, lng };
        }
    };

    const reverseGeocode = async (lat, lng) => {
        try {
            const { Geocoder } = await window.google.maps.importLibrary("geocoding");
            setLoading(true);
            const geocoder = new Geocoder();
            geocoder.geocode({ location: { lat, lng } }, (results, status) => {
                if (status === 'OK' && results[0]) {
                    const place = results[0];
                    updateLocationInfo(place);
                }
                setLoading(false);
            });
        } catch (e) {
            console.error("Geocoding failed:", e);
            setLoading(false);
        }
    };

    const updateLocationInfo = (place) => {
        let city = '';
        let pincode = '';

        place.address_components?.forEach(comp => {
            if (comp.types.includes('locality')) city = comp.long_name;
            if (comp.types.includes('postal_code')) pincode = comp.long_name;
        });

        const locationData = {
            address: place.formatted_address,
            latitude: place.geometry ? place.geometry.location.lat() : place.latitude,
            longitude: place.geometry ? place.geometry.location.lng() : place.longitude,
            city,
            pincode
        };

        setAddress(place.formatted_address || '');
        onLocationSelect(locationData);
    };

    const handleCurrentLocation = () => {
        if (navigator.geolocation) {
            setLoading(true);
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    updateMap(latitude, longitude);
                    reverseGeocode(latitude, longitude);
                    setLoading(false);
                },
                (error) => {
                    console.error("Geolocation Error:", error);
                    setLoading(false);
                    alert("Could not get current location. Please check browser permissions.");
                }
            );
        }
    };

    if (apiKeyError) {
        return (
            <View style={[styles.container, styles.errorBox]}>
                <Text style={styles.errorText}>⚠️ API Activation Required</Text>
                <Text style={styles.errorSubtext}>Your browser blocked the address search. This usually means the **Places API (New)** needs to be enabled in your Google Console.</Text>

                <TouchableOpacity style={styles.geoButtonSmall} onPress={handleCurrentLocation}>
                    <Text style={styles.geoButtonTextSmall}>📍 Use My Current Location</Text>
                </TouchableOpacity>

                <TextInput
                    style={[styles.input, { marginTop: 10 }]}
                    placeholder="Or type address manually here..."
                    value={address}
                    onChangeText={(text) => {
                        setAddress(text);
                        onLocationSelect({ address: text, latitude: 12.9716, longitude: 77.5946 });
                    }}
                />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.inputWrapper}>
                <View style={styles.webInputContainer}>
                    <TextInput
                        id="pac-input"
                        style={[styles.input, { flex: 1, borderWidth: 0 }]}
                        placeholder="Search for area/apartment..."
                        value={address}
                        onChangeText={setAddress}
                    />
                    <TouchableOpacity style={styles.geoButton} onPress={handleCurrentLocation}>
                        <Text style={styles.geoButtonText}>📍 Use Current</Text>
                    </TouchableOpacity>
                </View>
                {loading && <ActivityIndicator style={styles.loader} color={theme.colors.primary} />}
            </View>

            <View style={styles.mapContainer}>
                {Platform.OS === 'web' ? (
                    <div id="google-map" style={{ width: '100%', height: '200px', borderRadius: '12px' }}></div>
                ) : (
                    <View style={styles.placeholderMap}>
                        <Text style={styles.placeholderText}>Map View (Web Only)</Text>
                    </View>
                )}
                {!mapLoaded && <ActivityIndicator style={styles.mapLoader} />}
                <View style={styles.pinLabel}>
                    <Text style={styles.pinText}>📍 Drag pin to fine-tune</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 20,
    },
    errorBox: {
        backgroundColor: '#FFF5F5',
        padding: 15,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#FEB2B2',
    },
    errorText: {
        color: '#C53030',
        fontWeight: 'bold',
        fontSize: 13,
    },
    errorSubtext: {
        color: '#742A2A',
        fontSize: 11,
        marginTop: 5,
        marginBottom: 10,
    },
    inputWrapper: {
        position: 'relative',
        zIndex: 10,
    },
    webInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 4,
        borderWidth: 1,
        borderColor: theme.colors.border,
        overflow: 'hidden',
        paddingRight: 5,
        ...theme.shadows.card,
    },
    geoButton: {
        backgroundColor: theme.colors.secondary,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 4,
        marginLeft: 5,
    },
    geoButtonText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#fff',
        letterSpacing: 0.5,
    },
    geoButtonSmall: {
        backgroundColor: '#fff',
        padding: 8,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: theme.colors.primary,
        alignItems: 'center',
    },
    geoButtonTextSmall: {
        fontSize: 11,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    input: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: 4,
        padding: 12,
        fontSize: 13,
        color: theme.colors.text,
    },
    loader: {
        position: 'absolute',
        right: 12,
        top: 12,
    },
    mapContainer: {
        height: 180,
        backgroundColor: '#f8f9fa',
        borderRadius: 4,
        marginTop: 10,
        overflow: 'hidden',
        position: 'relative',
        borderWidth: 1,
        borderColor: '#eee',
    },
    placeholderMap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholderText: {
        color: '#adb5bd',
        fontSize: 11,
    },
    mapLoader: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        marginLeft: -10,
        marginTop: -10,
    },
    pinLabel: {
        position: 'absolute',
        bottom: 8,
        left: 8,
        backgroundColor: 'rgba(255,255,255,0.95)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    pinText: {
        fontSize: 9,
        fontWeight: 'bold',
        color: theme.colors.primary,
        textTransform: 'uppercase',
    }
});

export default LocationPicker;
