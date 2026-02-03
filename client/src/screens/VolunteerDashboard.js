import React, { useState, useEffect, useRef } from 'react';

import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Platform, ScrollView, ActivityIndicator, Image, TextInput } from 'react-native';
import { theme } from '../theme';
// Helper for web compatibility
const showAlert = (title, message) => {
    if (Platform.OS === 'web') {
        window.alert(`${title}: ${message}`);
    } else {
        Alert.alert(title, message);
    }
};
// URL Helper
const getBaseUrl = () => Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
// IMPROVEMENT: Import these when 'react-native-maps' is installed
// import MapView, { Marker, Polyline } from 'react-native-maps';

const VolunteerDashboard = ({ user, stats, activeView, onLogout, onProfileUpdate }) => {
    const [requests, setRequests] = useState([]);
    const [urgentNeeds, setUrgentNeeds] = useState([]);
    const [allNeeds, setAllNeeds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeRoute, setActiveRoute] = useState(null);
    const [banner, setBanner] = useState(null);
    const [userLocation, setUserLocation] = useState({ latitude: 12.9716, longitude: 77.5946 });
    const scrollViewRef = useRef(null);
    const [history, setHistory] = useState([]);

    // Profile Edit States
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(user.name);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        // Initialize with real location if available
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const newLoc = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
                    setUserLocation(newLoc);
                    fetchRequests(newLoc);
                },
                (err) => {
                    console.warn("Geolocation permission denied, using default");
                    fetchRequests(userLocation);
                }
            );
        } else {
            fetchRequests(userLocation);
        }
        fetchCommunityNeeds();
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const baseUrl = getBaseUrl();
            const response = await fetch(`${baseUrl}/api/donations`);
            const data = await response.json();
            // Filter and sort history for this volunteer
            const volunteerHistory = data.filter(item => item.volunteer_id === user.id);
            setHistory(volunteerHistory.sort((a, b) => b.created_at.localeCompare(a.created_at)));
        } catch (error) {
            console.error('History Fetch Error:', error);
        }
    };

    const handleProfileSave = async () => {
        if (!editName.trim()) {
            showAlert('Error', 'Name cannot be empty');
            return;
        }

        setSaving(true);
        try {
            const apiBase = getBaseUrl();
            const response = await fetch(`${apiBase}/api/auth/update-profile`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: user.id, name: editName }),
            });

            if (response.ok) {
                const data = await response.json();
                onProfileUpdate({ ...user, name: data.name });
                setIsEditing(false);
                setBanner({ type: 'success', msg: 'Profile updated successfully!' });
                setTimeout(() => setBanner(null), 3000);
            } else {
                const error = await response.json();
                showAlert('Error', error.error || 'Failed to update profile');
            }
        } catch (error) {
            console.error('Profile Update Error:', error);
            showAlert('Error', 'Connection failed');
        } finally {
            setSaving(false);
        }
    };

    const fetchCommunityNeeds = async () => {
        try {
            const baseUrl = getBaseUrl();
            const response = await fetch(`${baseUrl}/api/receivers/requests`);
            const data = await response.json();

            // Filter urgent (HIGH/CRITICAL)
            const priorityNeeds = data.filter(n => n.urgency === 'HIGH' || n.priority_tag === 'CRITICAL');
            setUrgentNeeds(priorityNeeds);

            // Set all for the exhaustive list (excluding what's already in urgent if necessary, or just show all sorted)
            const sortedByUrgency = [...data].sort((a, b) => {
                const priority = { 'CRITICAL': 0, 'HIGH': 1, 'MEDIUM': 2, 'LOW': 3 };
                const pA = priority[a.priority_tag] ?? priority[a.urgency] ?? 4;
                const pB = priority[b.priority_tag] ?? priority[b.urgency] ?? 4;
                return pA - pB;
            });
            setAllNeeds(sortedByUrgency);
        } catch (error) {
            console.error('Failed to fetch community needs');
        }
    };

    const renderNeed = ({ item, compact = true }) => {
        const isCritical = item.priority_tag === 'CRITICAL';
        const urgency = item.priority_tag || item.urgency;

        let tagColor = '#718096'; // Default Low
        let bgColor = '#F7FAFC';

        if (urgency === 'HIGH' || urgency === 'CRITICAL') {
            tagColor = '#E53E3E'; bgColor = '#FFF5F5';
        } else if (urgency === 'MEDIUM') {
            tagColor = '#DD6B20'; bgColor = '#FFFAF0';
        }

        return (
            <View style={[
                compact ? styles.needCard : styles.fullNeedCard,
                isCritical && styles.criticalCard,
                !compact && { backgroundColor: bgColor, borderColor: tagColor + '30' }
            ]}>
                <View style={styles.needHeader}>
                    <Text style={[styles.urgencyLabel, { color: tagColor }]}>
                        {isCritical ? '🚨' : '📍'} {urgency} PRIORITY
                    </Text>
                    <Text style={styles.peopleCount}>👥 {item.people_count} People</Text>
                </View>
                <Text style={styles.orgName}>{item.organization_name}</Text>
                <Text style={styles.needAddress} numberOfLines={compact ? 1 : 2}>
                    📍 {item.location_address}{item.city ? `, ${item.city}` : ''}{item.pincode ? ` - ${item.pincode}` : ''}
                </Text>
                <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: tagColor }]}
                    onPress={() => {
                        handleRespondToRequest(item);
                        setActiveRoute({
                            latitude: Number(item.latitude),
                            longitude: Number(item.longitude),
                            title: item.organization_name
                        });
                        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
                    }}
                >
                    <Text style={styles.actionButtonText}>RESPOND NOW</Text>
                </TouchableOpacity>
            </View>
        );
    };

    const handleRespondToRequest = async (item) => {
        try {
            const baseUrl = getBaseUrl();
            const response = await fetch(`${baseUrl}/api/receivers/requests/${item.id}/respond`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ volunteer_id: user.id })
            });

            if (response.ok) {
                const data = await response.json();
                setBanner({ type: 'success', msg: `Receiver notified! You are helping ${item.organization_name} ⭐` });
                // We keep it in the list but maybe mark it as active? 
                // For now just starting the route is enough as it was already doing.
            } else {
                setBanner({ type: 'error', msg: 'Could not notify receiver' });
            }
        } catch (error) {
            console.error('Response Error:', error);
        }
    };

    const fetchRequests = async (loc = userLocation) => {
        try {
            const baseUrl = getBaseUrl();
            const response = await fetch(`${baseUrl}/api/donations?status=PENDING&lat=${loc.latitude}&long=${loc.longitude}`);
            const data = await response.json();
            setRequests(data);
        } catch (error) {
            setBanner({ type: 'error', msg: 'Failed to fetch donations' });
        } finally {
            setLoading(false);
        }
    };

    const handleAccept = async (item) => {
        try {
            const baseUrl = getBaseUrl();
            const response = await fetch(`${baseUrl}/api/donations/${item.id}/accept`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ volunteer_id: user.id })
            });

            if (response.ok) {
                setBanner({ type: 'success', msg: 'Donation Accepted! Route displayed! ⭐' });
                setRequests(prev => prev.filter(req => req.id !== item.id));
                // Set active route to donor location
                setActiveRoute({
                    latitude: Number(item.latitude),
                    longitude: Number(item.longitude),
                    title: item.food_type
                });
                scrollViewRef.current?.scrollTo({ y: 0, animated: true });
                fetchHistory(); // Refresh history list
                setTimeout(() => setBanner(null), 5000);
            } else {
                setBanner({ type: 'error', msg: 'Could not accept donation' });
            }
        } catch (error) {
            setBanner({ type: 'error', msg: 'Network error' });
        }
    };

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return (R * c).toFixed(1);
    };

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Text style={styles.title}>{item.food_type}</Text>
                        <View style={[styles.categoryBadge, { backgroundColor: theme.colors.primary + '20' }]}>
                            <Text style={[styles.categoryText, { color: theme.colors.primary }]}>{item.category || 'Food'}</Text>
                        </View>
                        {item.safety_status && (
                            <View style={[styles.safetyBadge, { backgroundColor: getSafetyColor(item.safety_status) }]}>
                                <Text style={styles.safetyText}>{item.safety_status}</Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.subtext}>Qty: {item.quantity}</Text>
                </View>
                <View style={styles.distanceBadge}>
                    <Text style={styles.distanceText}>
                        {calculateDistance(userLocation.latitude, userLocation.longitude, item.latitude, item.longitude)} km
                    </Text>
                </View>
            </View>

            <View style={styles.detailsContainer}>
                <Text style={styles.detailLabel}>Pickup From:</Text>
                <Text style={styles.detail}>
                    {item.pickup_address}{item.city ? `, ${item.city}` : ''}{item.pincode ? ` - ${item.pincode}` : ''}
                </Text>
            </View>

            <TouchableOpacity style={styles.button} onPress={() => handleAccept(item)}>
                <Text style={styles.buttonText}>ACCEPT • GET ROUTE</Text>
            </TouchableOpacity>
        </View>
    );

    const getSafetyColor = (status) => {
        switch (status) {
            case 'SAFE': return '#138808';
            case 'CONSUME SOON': return '#DD6B20';
            case 'RISKY': return '#E53E3E';
            default: return '#666';
        }
    };

    // Map URL Logic - zoomed in more for accuracy (0.0015 instead of 0.002)
    const currentView = activeRoute || { ...userLocation, title: 'Your Location' };
    const nLat = Number(currentView.latitude);
    const nLng = Number(currentView.longitude);
    const mapPadding = 0.0015;
    const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${nLng - mapPadding},${nLat - mapPadding},${nLng + mapPadding},${nLat + mapPadding}&layer=mapnik&marker=${nLat},${nLng}`;

    const renderHome = () => (
        <View style={{ flex: 1 }}>
            <View style={styles.mapContainer}>
                {Platform.OS === 'web' ? (
                    <View style={{ flex: 1 }}>
                        <iframe
                            src={mapUrl}
                            width="100%"
                            height="100%"
                            frameBorder="0"
                            style={{ border: 0, borderRadius: 20 }}
                        />
                        {activeRoute && (
                            <View style={styles.mapOverlay}>
                                <Text style={styles.mapOverlayText}>📍 Destination: {activeRoute.title}</Text>
                                <TouchableOpacity
                                    style={styles.backToListButton}
                                    onPress={() => setActiveRoute(null)}
                                >
                                    <Text style={styles.backToListText}>CLOSE ROUTE • BACK TO LIST</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                ) : (
                    <View style={{ alignItems: 'center' }}>
                        <Text style={styles.mapTitle}>Live Map View</Text>
                        <Text style={styles.mapSubtitle}>Interactive map available on Web</Text>
                    </View>
                )}
            </View>

            <ScrollView
                ref={scrollViewRef}
                style={styles.listContainer}
                showsVerticalScrollIndicator={false}
            >
                {urgentNeeds.length > 0 && (
                    <View style={styles.urgentSection}>
                        <Text style={styles.urgentTitle}>🔥 EMERGENCY FOCUS</Text>
                        <FlatList
                            horizontal
                            data={urgentNeeds}
                            renderItem={renderNeed}
                            keyExtractor={item => item.id}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.urgentList}
                        />
                    </View>
                )}

                <Text style={styles.sectionTitle}>Available Resource Collections</Text>
                <View style={{ paddingHorizontal: theme.spacing.l }}>
                    {loading ? (
                        <ActivityIndicator color={theme.colors.primary} />
                    ) : requests.length > 0 ? (
                        requests.map(item => (
                            <View key={item.id}>
                                {renderItem({ item })}
                            </View>
                        ))
                    ) : (
                        <Text style={styles.loadingText}>No donations available right now.</Text>
                    )}
                </View>

                {allNeeds.length > 0 && (
                    <View style={{ marginTop: 30, marginBottom: 50 }}>
                        <Text style={styles.sectionTitle}>National Community Resource Requests</Text>
                        <View style={{ paddingHorizontal: theme.spacing.l }}>
                            {allNeeds.map(item => (
                                <View key={item.id}>
                                    {renderNeed({ item, compact: false })}
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>
        </View>
    );

    const renderHistory = () => (
        <ScrollView style={styles.viewContainer}>
            <Text style={styles.viewHeader}>My Service Records</Text>
            {loading ? (
                <ActivityIndicator color={theme.colors.primary} />
            ) : history.length > 0 ? (
                history.map((item) => (
                    <View key={item.id} style={styles.historyCardModern}>
                        <View style={styles.historyMain}>
                            <View>
                                <Text style={styles.historyType}>{item.food_type}</Text>
                                <Text style={styles.historyDateSmall}>{new Date(item.created_at).toLocaleDateString()}</Text>
                                <Text style={styles.historyDonor}>From: {item.donor_id}</Text>
                            </View>
                            <View style={[styles.statusTag, { backgroundColor: item.status === 'DELIVERED' ? '#DEF7EC' : '#FEF3C7' }]}>
                                <Text style={[styles.statusText, { color: item.status === 'DELIVERED' ? '#03543F' : '#92400E' }]}>
                                    {item.status}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.historyCredBox}>
                            <Text style={styles.credLabel}>SERVICE CREDITS EARNED</Text>
                            <Text style={styles.credValue}>+10 PTS</Text>
                        </View>
                    </View>
                ))
            ) : (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No service records found. Start helping today! 🤝</Text>
                </View>
            )}
        </ScrollView>
    );

    const renderProfile = () => (
        <ScrollView style={styles.viewContainer}>
            <View style={styles.profileHeader}>
                <View style={styles.profileAvatar}>
                    <Text style={styles.avatarText}>{user.name[0]}</Text>
                </View>
                {isEditing ? (
                    <View style={styles.editForm}>
                        <TextInput
                            style={styles.editInput}
                            value={editName}
                            onChangeText={setEditName}
                            placeholder="Enter your name"
                            autoFocus
                        />
                        <View style={styles.editActions}>
                            <TouchableOpacity
                                style={[styles.saveButton, saving && { opacity: 0.7 }]}
                                onPress={handleProfileSave}
                                disabled={saving}
                            >
                                <Text style={styles.saveButtonText}>{saving ? '...' : 'SAVE'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.cancelButton} onPress={() => setIsEditing(false)}>
                                <Text style={styles.cancelButtonText}>CANCEL</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : (
                    <>
                        <Text style={styles.profileName}>{user.name}</Text>
                        <Text style={styles.profileRole}>Registered Volunteer • Level {stats?.level || 1}</Text>
                    </>
                )}
            </View>

            <View style={styles.settingsGroup}>
                <TouchableOpacity style={styles.settingsItem} onPress={() => { setIsEditing(true); setEditName(user.name); }}>
                    <Text style={styles.settingsIcon}>👤</Text>
                    <Text style={styles.settingsLabel}>Edit Profile</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.settingsItem}>
                    <Text style={styles.settingsIcon}>📊</Text>
                    <Text style={styles.settingsLabel}>Impact Statistics</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.settingsItem, { borderBottomWidth: 0 }]} onPress={onLogout}>
                    <Text style={styles.settingsIcon}>🚪</Text>
                    <Text style={[styles.settingsLabel, { color: theme.colors.error }]}>Log Out</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );

    return (
        <View style={styles.container}>
            {banner && (
                <View style={[styles.topBanner, banner.type === 'error' ? styles.bannerError : styles.bannerSuccess]}>
                    <Text style={styles.bannerText}>{banner.msg}</Text>
                </View>
            )}

            {activeView === 'HOME' && renderHome()}
            {activeView === 'HISTORY' && renderHistory()}
            {activeView === 'PROFILE' && renderProfile()}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    mapContainer: {
        height: 250,
        backgroundColor: '#fff',
        justifyContent: 'center',
        padding: 5,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.primary,
        ...theme.shadows.card,
        zIndex: 1,
    },
    topBanner: {
        position: 'absolute',
        top: 0, left: 0, right: 0,
        padding: 10,
        zIndex: 10,
        alignItems: 'center',
    },
    bannerSuccess: {
        backgroundColor: '#D4EDDA',
        borderBottomWidth: 1,
        borderColor: '#C3E6CB',
    },
    bannerError: {
        backgroundColor: '#F8D7DA',
        borderBottomWidth: 1,
        borderColor: '#F5C6CB',
    },
    bannerText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#155724',
    },
    listContainer: {
        flex: 1,
        marginTop: 10,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginLeft: theme.spacing.l,
        marginBottom: 10,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    urgentSection: {
        marginBottom: 25,
        backgroundColor: '#fff',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    urgentTitle: {
        fontSize: 12,
        fontWeight: '900',
        color: '#C53030',
        marginLeft: theme.spacing.l,
        marginBottom: 12,
        letterSpacing: 1.5,
    },
    urgentList: {
        paddingHorizontal: theme.spacing.l,
        gap: 12,
    },
    needCard: {
        backgroundColor: '#fff',
        width: 260,
        padding: 16,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#eee',
        borderLeftWidth: 4,
        borderLeftColor: '#C53030',
        ...theme.shadows.card,
    },
    fullNeedCard: {
        backgroundColor: '#fff',
        width: '100%',
        padding: 18,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#eee',
        marginBottom: 12,
        borderLeftWidth: 5,
        ...theme.shadows.card,
    },
    criticalCard: {
        backgroundColor: '#FFF5F5',
        borderColor: '#C53030',
    },
    needHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    urgencyLabel: {
        fontSize: 9,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
    peopleCount: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#495057',
    },
    orgName: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#212529',
        marginBottom: 4,
    },
    needAddress: {
        fontSize: 12,
        color: '#6C757D',
        marginBottom: 14,
    },
    actionButton: {
        paddingVertical: 8,
        borderRadius: 4,
        alignItems: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 4,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#eee',
        borderLeftWidth: 4,
        borderLeftColor: theme.colors.secondary,
        ...theme.shadows.card,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#212529',
    },
    subtext: {
        fontSize: 13,
        color: '#6C757D',
    },
    distanceBadge: {
        backgroundColor: '#E9ECEF',
        paddingVertical: 3,
        paddingHorizontal: 6,
        borderRadius: 4,
    },
    distanceText: {
        color: '#495057',
        fontWeight: 'bold',
        fontSize: 11,
    },
    categoryBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    categoryText: {
        fontSize: 9,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    safetyBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    safetyText: {
        fontSize: 9,
        fontWeight: '900',
        color: '#fff',
        textTransform: 'uppercase',
    },
    mapOverlay: {
        position: 'absolute',
        bottom: 15,
        left: 15,
        right: 15,
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: theme.colors.border,
        alignItems: 'center',
    },
    mapOverlayText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 6,
    },
    backToListButton: {
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 4,
    },
    backToListText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: 'bold',
    },
    detailsContainer: {
        backgroundColor: '#F8F9FA',
        padding: 10,
        borderRadius: 4,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E9ECEF',
    },
    detailLabel: {
        fontSize: 9,
        color: '#6C757D',
        textTransform: 'uppercase',
        fontWeight: '700',
    },
    detail: {
        fontSize: 12,
        color: '#212529',
        fontWeight: '500',
    },
    button: {
        backgroundColor: theme.colors.secondary,
        paddingVertical: 10,
        borderRadius: 4,
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
        letterSpacing: 1,
    },
    loadingText: {
        textAlign: 'center',
        marginTop: 20,
        color: '#6C757D',
        fontSize: 12,
    },
    viewContainer: {
        padding: 20,
    },
    viewHeader: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1A1A1A',
        marginBottom: 20,
    },
    historyCardModern: {
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        marginBottom: 12,
    },
    historyMain: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    historyType: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    historyDateSmall: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
    },
    historyDonor: {
        fontSize: 11,
        color: theme.colors.primary,
        marginTop: 4,
        fontWeight: '500',
    },
    statusTag: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 10,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    historyCredBox: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    credLabel: {
        fontSize: 9,
        color: '#666',
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    credValue: {
        fontSize: 12,
        fontWeight: 'bold',
        color: theme.colors.secondary,
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
    },
    emptyStateText: {
        color: '#999',
        fontSize: 14,
        textAlign: 'center',
    },
    profileHeader: {
        alignItems: 'center',
        marginVertical: 30,
    },
    profileAvatar: {
        width: 80,
        height: 80,
        backgroundColor: theme.colors.primary,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff',
    },
    profileName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    profileRole: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    editForm: {
        width: '100%',
        alignItems: 'center',
    },
    editInput: {
        width: '80%',
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#1A1A1A',
        marginBottom: 15,
    },
    editActions: {
        flexDirection: 'row',
        gap: 10,
    },
    saveButton: {
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 6,
    },
    saveButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
    },
    cancelButton: {
        backgroundColor: '#E5E7EB',
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 6,
    },
    cancelButtonText: {
        color: '#4B5563',
        fontWeight: 'bold',
        fontSize: 12,
    },
    settingsGroup: {
        backgroundColor: '#fff',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        overflow: 'hidden',
    },
    settingsItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    settingsIcon: {
        fontSize: 18,
        width: 30,
    },
    settingsLabel: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1A1A1A',
    },
});

export default VolunteerDashboard;
