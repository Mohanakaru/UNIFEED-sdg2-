import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, ScrollView, Alert, Platform, TouchableOpacity } from 'react-native';
import { theme } from '../theme';
import LocationPicker from './LocationPicker';
// Helper for web compatibility
const showAlert = (title, message) => {
    if (Platform.OS === 'web') {
        window.alert(`${title}: ${message}`);
    } else {
        Alert.alert(title, message);
    }
};
// import DateTimePicker from '@react-native-community/datetimepicker'; // Needs installation

const FoodSubmissionForm = ({ user, onBack, preSelectedCategory }) => {
    const [banner, setBanner] = useState(null); // { type: 'success'|'error', msg: '' }
    const [formData, setFormData] = useState({
        donor_id: user.id,
        food_type: '',
        quantity: '',
        category: preSelectedCategory || 'Home',
        cooked_time: new Date().toISOString(),
        pickup_address: '',
        latitude: 12.9716,
        longitude: 77.5946,
        city: '',
        pincode: '',
        description: '',
        food_condition: 'FRESH',
        time_mode: 'NOW', // 'NOW', 'OFFSET', 'CUSTOM'
    });

    React.useEffect(() => {
        if (preSelectedCategory) {
            setFormData(prev => ({ ...prev, category: preSelectedCategory }));
        }
    }, [preSelectedCategory]);

    const [loading, setLoading] = useState(false);

    const handleLocationSelect = (loc) => {
        setFormData(prev => ({
            ...prev,
            pickup_address: loc.address,
            latitude: loc.latitude,
            longitude: loc.longitude,
            city: loc.city,
            pincode: loc.pincode
        }));
    };

    const handleSubmit = async () => {
        if (!formData.food_type || !formData.quantity || !formData.pickup_address || !formData.category) {
            setBanner({ type: 'error', msg: 'Please fill in all required fields.' });
            return;
        }

        setLoading(true);
        setBanner(null);
        try {
            const baseUrl = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const API_URL = `${baseUrl}/api/donations`;

            const { time_mode, ...payload } = formData;

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (response.ok) {
                setBanner({ type: 'success', msg: 'Donation Acknowledgement: Entry recorded successfully. ⭐' });
                setFormData({
                    donor_id: user.id,
                    food_type: '',
                    quantity: '',
                    category: 'Home',
                    cooked_time: new Date().toISOString(),
                    pickup_address: '',
                    latitude: 12.9716,
                    longitude: 77.5946,
                    city: '',
                    pincode: '',
                    description: '',
                    food_condition: 'FRESH',
                });
                // Auto hide after 5s
                setTimeout(() => setBanner(null), 5000);
            } else {
                setBanner({ type: 'error', msg: result.error || 'Submission failed' });
            }
        } catch (error) {
            setBanner({ type: 'error', msg: 'Connection failed. Is the server running?' });
        } finally {
            setLoading(false);
        }
    };

    const getSafetyBadge = () => {
        const cooked = new Date(formData.cooked_time);
        const now = new Date();
        const diffHours = (now - cooked) / (1000 * 60 * 60);

        if (isNaN(cooked.getTime())) return { label: 'INVALID TIME', color: '#666' };
        if (diffHours < 0) return { label: 'SAFE (FUTURE ENTRY)', color: theme.colors.primary };
        if (diffHours <= 2) return { label: '✅ SAFE', color: '#138808' };
        if (diffHours <= 4) return { label: '⚠ CONSUME SOON', color: '#DD6B20' };
        if (diffHours <= 6) return { label: '❗ RISKY (SHORTER RANGE)', color: '#E53E3E' };
        return { label: '❌ NOT SAFE (EXPIRED)', color: '#C53030' };
    };

    const safety = getSafetyBadge();



    // ... (keep logic/imports same until styles)

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.card}>
                {onBack && (
                    <TouchableOpacity onPress={onBack} style={styles.backButtonInline}>
                        <Text style={styles.backButtonText}>‹ BACK TO DASHBOARD</Text>
                    </TouchableOpacity>
                )}
                <Text style={styles.header}>NATIONAL DONATION PORTAL</Text>
                <Text style={styles.subtext}>Authorized submission form for food redistribution services.</Text>

                {banner && (
                    <View style={[styles.banner, banner.type === 'error' ? styles.bannerError : styles.bannerSuccess]}>
                        <Text style={styles.bannerText}>{banner.msg}</Text>
                    </View>
                )}

                <Text style={styles.label}>Donation Category *</Text>
                <View style={styles.conditionContainer}>
                    {['Wedding', 'Restaurant', 'Hotel', 'Home', 'Other'].map((cat) => {
                        const isSelected = formData.category === cat;
                        return (
                            <TouchableOpacity
                                key={cat}
                                style={[
                                    styles.chip,
                                    isSelected && styles.chipActive
                                ]}
                                onPress={() => setFormData({ ...formData, category: cat })}
                            >
                                <Text style={[
                                    styles.chipText,
                                    isSelected && styles.chipTextActive
                                ]}>
                                    {cat}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <Text style={styles.label}>Food Type *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., Rice & Curry"
                    placeholderTextColor="#999"
                    value={formData.food_type}
                    onChangeText={(text) => setFormData({ ...formData, food_type: text })}
                />

                <Text style={styles.label}>Quantity *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., 5kg or 10 servings"
                    placeholderTextColor="#999"
                    value={formData.quantity}
                    onChangeText={(text) => setFormData({ ...formData, quantity: text })}
                />

                <View style={styles.labelRow}>
                    <Text style={styles.label}>When was it cooked? *</Text>
                    <View style={[styles.safetySmallBadge, { backgroundColor: safety.color }]}>
                        <Text style={styles.safetySmallText}>{safety.label}</Text>
                    </View>
                </View>

                <View style={styles.presetContainer}>
                    {[
                        { label: 'Just Now', value: 'NOW', offset: 0 },
                        { label: '1h ago', value: 'OFFSET', offset: 1 },
                        { label: '2h ago', value: 'OFFSET', offset: 2 },
                        { label: '3h ago', value: 'OFFSET', offset: 3 },
                        { label: 'Custom', value: 'CUSTOM', offset: null }
                    ].map((p) => {
                        let active = false;
                        if (p.value === 'NOW' && formData.time_mode === 'NOW') active = true;
                        else if (p.value === 'CUSTOM' && formData.time_mode === 'CUSTOM') active = true;
                        else if (p.value === 'OFFSET' && formData.time_mode === 'OFFSET') {
                            const diff = (new Date() - new Date(formData.cooked_time)) / 3600000;
                            if (Math.abs(diff - p.offset) < 0.1) active = true;
                        }

                        return (
                            <TouchableOpacity
                                key={p.label}
                                style={[styles.presetChip, active && styles.presetChipActive]}
                                onPress={() => {
                                    if (p.value === 'NOW') {
                                        setFormData({ ...formData, time_mode: 'NOW', cooked_time: new Date().toISOString() });
                                    } else if (p.value === 'OFFSET') {
                                        const date = new Date();
                                        date.setHours(date.getHours() - p.offset);
                                        setFormData({ ...formData, time_mode: 'OFFSET', cooked_time: date.toISOString() });
                                    } else {
                                        setFormData({ ...formData, time_mode: 'CUSTOM' });
                                    }
                                }}
                            >
                                <Text style={[styles.presetText, active && styles.presetTextActive]}>{p.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {formData.time_mode === 'CUSTOM' && (
                    <View style={styles.customTimeBox}>
                        <Text style={styles.customTimeLabel}>Precise Cooked Time</Text>
                        {Platform.OS === 'web' ? (
                            <input
                                type="datetime-local"
                                style={{
                                    padding: 10,
                                    borderRadius: 4,
                                    border: '1px solid #ddd',
                                    width: '100%',
                                    marginBottom: 10,
                                    fontFamily: 'inherit'
                                }}
                                value={formData.cooked_time.substring(0, 16)}
                                onChange={(e) => setFormData({ ...formData, cooked_time: new Date(e.target.value).toISOString() })}
                            />
                        ) : (
                            <View>
                                <Text style={styles.sliderValueText}>
                                    {(new Date() - new Date(formData.cooked_time)) / 3600000 > 0
                                        ? `${Math.round((new Date() - new Date(formData.cooked_time)) / 3600000)} hours ago`
                                        : 'Just Now'}
                                </Text>
                                <View style={styles.sliderMockContainer}>
                                    {[0, 1, 2, 3, 4, 5, 6, 8, 10, 12].map((h) => (
                                        <TouchableOpacity
                                            key={h}
                                            style={[
                                                styles.hourDot,
                                                Math.round((new Date() - new Date(formData.cooked_time)) / 3600000) === h && styles.hourDotActive
                                            ]}
                                            onPress={() => {
                                                const date = new Date();
                                                date.setHours(date.getHours() - h);
                                                setFormData({ ...formData, cooked_time: date.toISOString() });
                                            }}
                                        >
                                            <Text style={[
                                                styles.hourDotText,
                                                Math.round((new Date() - new Date(formData.cooked_time)) / 3600000) === h && styles.hourDotTextActive
                                            ]}>{h}h</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}
                        <Text style={styles.timeAbsolute}>Absolute: {new Date(formData.cooked_time).toLocaleString()}</Text>
                    </View>
                )}
                <Text style={styles.helperText}>Ensuring food safety via time tracking.</Text>

                <Text style={styles.label}>Pickup Location *</Text>
                <LocationPicker onLocationSelect={handleLocationSelect} />

                <Text style={styles.label}>Food Condition</Text>
                <View style={styles.conditionContainer}>
                    {['FRESH', 'PACKAGED', 'LEFTOVER'].map((condition) => {
                        const isSelected = formData.food_condition === condition;
                        return (
                            <TouchableOpacity
                                key={condition}
                                style={[
                                    styles.chip,
                                    isSelected && styles.chipActive
                                ]}
                                onPress={() => setFormData({ ...formData, food_condition: condition })}
                            >
                                <Text style={[
                                    styles.chipText,
                                    isSelected && styles.chipTextActive
                                ]}>
                                    {condition}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <Text style={styles.label}>Description</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Any additional details..."
                    placeholderTextColor="#999"
                    multiline
                    numberOfLines={4}
                    value={formData.description}
                    onChangeText={(text) => setFormData({ ...formData, description: text })}
                />

                <TouchableOpacity
                    style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    <Text style={styles.submitButtonText}>
                        {loading ? "SUBMITTING..." : "SUBMIT DONATION"}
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
    subtext: {
        fontSize: 12,
        color: theme.colors.subtext,
        textAlign: 'center',
        marginBottom: 25,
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
    presetContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    presetChip: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: '#F8F9FA',
        borderRadius: 4,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    presetChipActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    presetText: {
        fontSize: 10,
        fontWeight: '900',
        color: theme.colors.subtext,
    },
    presetTextActive: {
        color: '#fff',
    },
    customTimeBox: {
        backgroundColor: '#F1F3F5',
        padding: 15,
        borderRadius: 8,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#dee2e6',
    },
    customTimeLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: theme.colors.primary,
        marginBottom: 10,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    sliderValueText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.text,
        textAlign: 'center',
        marginBottom: 15,
    },
    sliderMockContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 10,
        marginBottom: 10,
    },
    hourDot: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#ddd',
        justifyContent: 'center',
        alignItems: 'center',
    },
    hourDotActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    hourDotText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#666',
    },
    hourDotTextActive: {
        color: '#fff',
    },
    timeAbsolute: {
        fontSize: 11,
        color: theme.colors.subtext,
        textAlign: 'center',
        marginTop: 10,
        fontStyle: 'italic',
    },
    helperText: {
        fontSize: 10,
        color: theme.colors.subtext,
        fontStyle: 'italic',
        marginBottom: 16,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    conditionContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 20,
        gap: 8,
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: '#F8F9FA',
        borderRadius: 4,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    chipActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    chipText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: theme.colors.subtext,
    },
    chipTextActive: {
        color: '#fff',
    },
    submitButton: {
        backgroundColor: theme.colors.secondary,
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
    backButtonInline: {
        marginBottom: 15,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    backButtonText: {
        color: theme.colors.primary,
        fontSize: 11,
        fontWeight: 'bold',
        letterSpacing: 1,
    }
});

export default FoodSubmissionForm;
