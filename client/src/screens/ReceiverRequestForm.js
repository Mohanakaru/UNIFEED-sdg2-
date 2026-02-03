import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, TouchableOpacity, Platform } from 'react-native';
import { theme } from '../theme';
import LocationPicker from '../components/LocationPicker';

const ReceiverRequestForm = ({ user }) => {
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
                    organization_name: '',
                    people_count: '',
                    urgency: 'MEDIUM',
                    location_address: '',
                    contact_phone: ''
                });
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

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.card}>
                <Text style={styles.header}>RESOURCE SUPPORT REQUEST</Text>
                <Text style={styles.subtext}>Authorized portal for organizations requiring food subsidy and distribution support.</Text>

                {banner && (
                    <View style={[styles.banner, banner.type === 'error' ? styles.bannerError : styles.bannerSuccess]}>
                        <Text style={styles.bannerText}>{banner.msg}</Text>
                    </View>
                )}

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
    }
});

export default ReceiverRequestForm;
