import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { theme } from '../theme';
import LocationPicker from '../components/LocationPicker';

const ReceiverRequestForm = ({ user, activeView, onLogout, onProfileUpdate }) => {
    const [history, setHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Profile Edit States
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(user.name);
    const [saving, setSaving] = useState(false);

    const [banner, setBanner] = useState(null);
    const [formData, setFormData] = useState({
        requester_id: user.id,
        organization_name: user.name,
        people_count: '',
        urgency: 'MEDIUM',
        location_address: '',
        latitude: 12.9716,
        longitude: 77.5946,
        city: '',
        pincode: '',
        contact_phone: ''
    });

    const [loading, setLoading] = useState(false);

    React.useEffect(() => {
        if (activeView === 'HISTORY') {
            fetchHistory();
        }
    }, [activeView]);

    const fetchHistory = async () => {
        setHistoryLoading(true);
        try {
            const baseUrl = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${baseUrl}/api/receivers/requests?requester_id=${user.id}`);
            const data = await response.json();
            setHistory(data.sort((a, b) => b.created_at?.localeCompare(a.created_at)));
        } catch (error) {
            console.error('Fetch History Error:', error);
        } finally {
            setHistoryLoading(false);
        }
    };

    const handleProfileSave = async () => {
        if (!editName.trim()) {
            Alert.alert('Error', 'Name cannot be empty');
            return;
        }

        setSaving(true);
        try {
            const baseUrl = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${baseUrl}/api/auth/update-profile`, {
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
                Alert.alert('Error', error.error || 'Failed to update profile');
            }
        } catch (error) {
            console.error('Profile Update Error:', error);
            Alert.alert('Error', 'Connection failed');
        } finally {
            setSaving(false);
        }
    };

    const handleLocationSelect = (loc) => {
        setFormData(prev => ({
            ...prev,
            location_address: loc.address,
            latitude: loc.latitude,
            longitude: loc.longitude,
            city: loc.city,
            pincode: loc.pincode
        }));
    };

    const handleSubmit = async () => {
        if (!formData.organization_name || !formData.people_count || !formData.location_address) {
            setBanner({ type: 'error', msg: 'Please fill in required fields.' });
            return;
        }

        setLoading(true);
        setBanner(null);
        try {
            const baseUrl = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const API_URL = `${baseUrl}/api/receivers/requests`;

            const payload = {
                ...formData,
                people_count: parseInt(formData.people_count),
            };

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (response.ok) {
                setBanner({ type: 'success', msg: `Request Acknowledged: Your requirement has been registered. ⭐` });
                setFormData({
                    contact_phone: ''
                });
                fetchHistory(); // Update history in background
                setTimeout(() => setBanner(null), 5000);
            } else {
                setBanner({ type: 'error', msg: result.error || 'Submission failed' });
            }
        } catch (error) {
            setBanner({ type: 'error', msg: 'Network error. Is the server running?' });
        } finally {
            setLoading(false);
        }
    };



    // ... (keep logic/imports same until styles)

    const renderHome = () => (
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.card}>
                <Text style={styles.header}>RESOURCE SUPPORT REQUEST</Text>
                <Text style={styles.subtext}>Authorized portal for organizations requiring food subsidy and distribution support.</Text>

                <Text style={styles.label}>Organization Name *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., Sunshine Orphanage"
                    placeholderTextColor="#999"
                    value={formData.organization_name}
                    onChangeText={(text) => setFormData({ ...formData, organization_name: text })}
                />

                <Text style={styles.label}>Number of People *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., 50"
                    placeholderTextColor="#999"
                    keyboardType="numeric"
                    value={formData.people_count}
                    onChangeText={(text) => setFormData({ ...formData, people_count: text })}
                />

                <Text style={styles.label}>Urgency Level *</Text>
                <View style={styles.urgencyContainer}>
                    {['LOW', 'MEDIUM', 'HIGH'].map((level) => {
                        const isActive = formData.urgency === level;
                        return (
                            <TouchableOpacity
                                key={level}
                                style={[
                                    styles.urgencyButton,
                                    isActive && styles.urgencyButtonActive,
                                    level === 'HIGH' && isActive && { backgroundColor: '#FFEBEB', borderColor: theme.colors.error }
                                ]}
                                onPress={() => setFormData({ ...formData, urgency: level })}
                            >
                                <Text style={[
                                    styles.urgencyText,
                                    isActive && styles.urgencyTextActive,
                                    level === 'HIGH' && isActive && { color: theme.colors.error }
                                ]}>{level}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <Text style={styles.label}>Delivery Location *</Text>
                <LocationPicker onLocationSelect={handleLocationSelect} />

                <Text style={styles.label}>Contact Phone *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="+91..."
                    placeholderTextColor="#999"
                    keyboardType="phone-pad"
                    value={formData.contact_phone}
                    onChangeText={(text) => setFormData({ ...formData, contact_phone: text })}
                />

                <TouchableOpacity
                    style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    <Text style={styles.submitButtonText}>
                        {loading ? "SUBMITTING..." : "SUBMIT REQUEST"}
                    </Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );

    const renderHistory = () => (
        <ScrollView style={styles.viewContainer}>
            <Text style={styles.viewHeader}>Fulfillment Records</Text>
            {historyLoading ? (
                <ActivityIndicator color={theme.colors.primary} />
            ) : history.length > 0 ? (
                history.map((item) => (
                    <View key={item.id} style={styles.historyCardModern}>
                        <View style={styles.historyMain}>
                            <View>
                                <Text style={styles.histTitle}>{item.people_count} People Support</Text>
                                <Text style={styles.histSubtitle}>{new Date(item.created_at).toLocaleDateString()} • {item.urgency} Priority</Text>
                            </View>
                            <View style={[styles.statusTag, { backgroundColor: item.status === 'ASSIGNED' ? '#DEF7EC' : '#F3F4F6' }]}>
                                <Text style={[styles.statusText, { color: item.status === 'ASSIGNED' ? '#03543F' : '#4B5563' }]}>
                                    {item.status}
                                </Text>
                            </View>
                        </View>
                        {item.volunteer_id && (
                            <View style={styles.volunteerAlert}>
                                <Text style={styles.volAlertText}>🤝 Volunteer Assigned: {item.volunteer_name || 'Helping Hand'}</Text>
                            </View>
                        )}
                        <Text style={styles.histAddress} numberOfLines={1}>📍 {item.location_address}</Text>
                    </View>
                ))
            ) : (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No previous requests found. 🏢</Text>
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
                            placeholder="Org Name"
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
                        <Text style={styles.profileRole}>Authorized Organization Portal</Text>
                    </>
                )}
            </View>

            <View style={styles.settingsGroup}>
                <TouchableOpacity style={styles.settingsItem} onPress={() => { setIsEditing(true); setEditName(user.name); }}>
                    <Text style={styles.settingsIcon}>🏢</Text>
                    <Text style={styles.settingsLabel}>Update Organization Name</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.settingsItem, { borderBottomWidth: 0 }]} onPress={onLogout}>
                    <Text style={styles.settingsIcon}>🚪</Text>
                    <Text style={[styles.settingsLabel, { color: theme.colors.error }]}>Log Out</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );

    return (
        <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
            {banner && (
                <View style={[styles.banner, banner.type === 'error' ? styles.bannerError : styles.bannerSuccess, { position: 'absolute', top: 10, left: 20, right: 20, zIndex: 10, marginBottom: 0 }]}>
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
        padding: 20,
        backgroundColor: theme.colors.background,
        flexGrow: 1,
    },
    card: {
        backgroundColor: theme.colors.card,
        borderRadius: theme.borderRadius.m,
        padding: theme.spacing.l,
        ...theme.shadows.card,
        marginBottom: 80,
        borderTopWidth: 4,
        borderTopColor: theme.colors.primary,
    },
    header: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.primary,
        textAlign: 'center',
        marginBottom: 5,
        letterSpacing: 1,
    },
    subtext: {
        fontSize: 12,
        color: theme.colors.subtext,
        textAlign: 'center',
        marginBottom: 25,
    },
    banner: {
        padding: 12,
        borderRadius: 4,
        marginBottom: 20,
        alignItems: 'center',
    },
    bannerSuccess: {
        backgroundColor: '#D4EDDA',
        borderWidth: 1,
        borderColor: '#C3E6CB',
    },
    bannerError: {
        backgroundColor: '#F8D7DA',
        borderWidth: 1,
        borderColor: '#F5C6CB',
    },
    bannerText: {
        fontSize: 13,
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#155724',
    },
    label: {
        fontSize: 13,
        color: theme.colors.text,
        fontWeight: 'bold',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    input: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: 4,
        padding: 12,
        marginBottom: 16,
        fontSize: 14,
        color: theme.colors.text,
    },
    urgencyContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
        gap: 8,
    },
    urgencyButton: {
        flex: 1,
        padding: 12,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: 4,
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
    },
    urgencyButtonActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    urgencyText: {
        color: theme.colors.subtext,
        fontWeight: 'bold',
        fontSize: 11,
    },
    urgencyTextActive: {
        color: '#fff',
    },
    submitButton: {
        backgroundColor: theme.colors.primary,
        paddingVertical: 16,
        borderRadius: 4,
        alignItems: 'center',
        marginTop: 10,
        ...theme.shadows.button,
    },
    submitButtonDisabled: {
        opacity: 0.7,
    },
    submitButtonText: {
        color: '#fff',
        fontWeight: '900',
        fontSize: 14,
        letterSpacing: 2,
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
        ...theme.shadows.card,
    },
    historyMain: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    histTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    histSubtitle: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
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
    volunteerAlert: {
        backgroundColor: '#F0F9FF',
        padding: 10,
        borderRadius: 8,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#BAE6FD',
    },
    volAlertText: {
        fontSize: 12,
        color: '#0369A1',
        fontWeight: '600',
    },
    histAddress: {
        fontSize: 12,
        color: '#666',
        marginTop: 5,
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
    },
    emptyStateText: {
        color: '#999',
        fontSize: 14,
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
});

export default ReceiverRequestForm;
