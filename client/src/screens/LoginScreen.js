import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, KeyboardAvoidingView } from 'react-native';
import { theme } from '../theme';

const LoginScreen = ({ onLogin }) => {
    const [isRegister, setIsRegister] = useState(false);
    const [role, setRole] = useState('DONOR');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAuth = async () => {
        if (!username || !password || (isRegister && !name)) {
            setError('Please fill in all fields');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const apiBase = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';

            let finalRole = role;
            if (role === 'VOLUNTEER') {
                finalRole = volType === 'BULK' ? 'BULK_VOLUNTEER' : 'MICRO_VOLUNTEER';
            }

            const response = await fetch(`${apiBase}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, role: finalRole, name })
            });

            const data = await response.json();

            if (response.ok) {
                onLogin(data);
            } else {
                setError(data.error || 'Authentication failed');
            }
        } catch (err) {
            setError('Could not connect to server');
        } finally {
            setLoading(false);
        }
    };

    const roles = [
        { id: 'DONOR', label: 'DONOR', icon: '🎁' },
        { id: 'VOLUNTEER', label: 'VOLUNTEER', icon: '🙌' },
        { id: 'RECEIVER', label: 'RECEIVER', icon: '🏠' },
        { id: 'ADMIN', label: 'ADMINISTRATOR', icon: '🛡️' },
    ];

    const [volType, setVolType] = useState('BULK'); // BULK or MICRO

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <View style={styles.card}>
                <View style={styles.headerBar}>
                    <Text style={styles.headerTitle}>NFRP INDIA</Text>
                    <Text style={styles.headerSubtitle}>OFFICIAL RESOURCE PORTAL</Text>
                </View>

                <Text style={styles.formTitle}>{isRegister ? 'New Account Registration' : 'Secure Portal Login'}</Text>
                <Text style={styles.formSub}>Government Authorized Food Redistribution System</Text>

                {error ? (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>⚠️ {error}</Text>
                    </View>
                ) : null}

                {isRegister && (
                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Full Legal Name</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. John Doe / Organization Name"
                            value={name}
                            onChangeText={setName}
                        />
                    </View>
                )}

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Username ID</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Enter your username"
                        autoCapitalize="none"
                        value={username}
                        onChangeText={setUsername}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Password</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="••••••••••••"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />
                </View>

                {isRegister && (
                    <View style={styles.roleSection}>
                        <Text style={styles.inputLabel}>Select Account Role</Text>
                        <View style={styles.roleGrid}>
                            {roles.map((r) => (
                                <TouchableOpacity
                                    key={r.id}
                                    style={[styles.roleCard, role === r.id && styles.roleCardActive]}
                                    onPress={() => setRole(r.id)}
                                >
                                    <Text style={styles.roleIcon}>{r.icon}</Text>
                                    <Text style={[styles.roleText, role === r.id && styles.roleTextActive]}>{r.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {isRegister && role === 'VOLUNTEER' && (
                    <View style={styles.subRoleSection}>
                        <Text style={styles.inputLabel}>Preferred Service Type</Text>
                        <View style={styles.toggleContainer}>
                            <TouchableOpacity
                                style={[styles.toggleOption, volType === 'BULK' && styles.toggleOptionActive]}
                                onPress={() => setVolType('BULK')}
                            >
                                <Text style={[styles.toggleOptionText, volType === 'BULK' && styles.activeText]}>📦 BULK (Logistics)</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleOption, volType === 'MICRO' && styles.toggleOptionActive]}
                                onPress={() => setVolType('MICRO')}
                            >
                                <Text style={[styles.toggleOptionText, volType === 'MICRO' && styles.activeText]}>🏃 MICRO (Quick Share)</Text>
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.helperText}>
                            {volType === 'BULK'
                                ? 'Handle large donations (>=10 meals). Ideal for vehicle logistics.'
                                : 'Handle small, nearby pickups (<10 meals). Ideal for quick walkers/bikers.'}
                        </Text>
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.submitButton, loading && { opacity: 0.8 }]}
                    onPress={handleAuth}
                    disabled={loading}
                >
                    <Text style={styles.submitButtonText}>{loading ? 'PROCESSING...' : (isRegister ? 'COMPLETE REGISTRATION' : 'ACCESS PORTAL')}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setIsRegister(!isRegister)} style={styles.toggleBtn}>
                    <Text style={styles.toggleText}>
                        {isRegister ? 'Already have an official ID? ' : 'New to the platform? '}
                        <Text style={styles.linkText}>{isRegister ? 'Login Here' : 'Register Now'}</Text>
                    </Text>
                </TouchableOpacity>
            </View>

            <Text style={styles.footerText}>© 2026 National Food Redistribution Portal • Ministry of Social Justice</Text>
        </KeyboardAvoidingView >
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F0F2F5',
        padding: 20,
    },
    card: {
        width: '100%',
        maxWidth: 450,
        backgroundColor: '#fff',
        borderRadius: 8,
        overflow: 'hidden',
        ...theme.shadows.card,
        borderWidth: 1,
        borderColor: '#E1E4E8',
    },
    headerBar: {
        backgroundColor: theme.colors.primary,
        padding: 20,
        alignItems: 'center',
        borderBottomWidth: 4,
        borderBottomColor: theme.colors.accent,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 24,
        fontWeight: '900',
        letterSpacing: 2,
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1,
        marginTop: 4,
        textTransform: 'uppercase',
    },
    formTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1A1A1A',
        textAlign: 'center',
        marginTop: 25,
    },
    formSub: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginBottom: 25,
        fontWeight: '500',
    },
    errorContainer: {
        backgroundColor: '#FEF2F2',
        borderLeftWidth: 4,
        borderLeftColor: '#EF4444',
        padding: 12,
        marginHorizontal: 30,
        marginBottom: 20,
    },
    errorText: {
        color: '#B91C1C',
        fontSize: 12,
        fontWeight: '600',
    },
    inputGroup: {
        marginBottom: 16,
        paddingHorizontal: 30,
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#4B5563',
        marginBottom: 6,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    input: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#D1D5DB',
        borderRadius: 6,
        padding: 12,
        fontSize: 14,
        color: '#111827',
    },
    roleSection: {
        marginTop: 10,
        paddingHorizontal: 30,
    },
    roleGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 5,
    },
    roleCard: {
        width: '48%',
        backgroundColor: '#F3F4F6',
        padding: 12,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        alignItems: 'center',
        flexDirection: 'row',
        gap: 8,
    },
    roleCardActive: {
        backgroundColor: '#EFF6FF',
        borderColor: theme.colors.primary,
        borderWidth: 1.5,
    },
    roleIcon: {
        fontSize: 16,
    },
    roleText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#4B5563',
        flex: 1,
    },
    roleTextActive: {
        color: theme.colors.primary,
    },
    submitButton: {
        backgroundColor: theme.colors.secondary,
        marginHorizontal: 30,
        marginTop: 30,
        padding: 16,
        borderRadius: 6,
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '900',
        letterSpacing: 1.5,
    },
    toggleBtn: {
        padding: 20,
        alignItems: 'center',
    },
    toggleText: {
        color: '#6B7280',
        fontSize: 13,
    },
    linkText: {
        color: theme.colors.primary,
        fontWeight: 'bold',
    },
    footerText: {
        marginTop: 20,
        fontSize: 11,
        color: '#9CA3AF',
        fontWeight: '500',
    },
    subRoleSection: {
        marginTop: 15,
        paddingHorizontal: 30,
        backgroundColor: '#F9FAFB',
        paddingVertical: 10,
        borderRadius: 6,
        marginHorizontal: 30,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    toggleContainer: {
        flexDirection: 'row',
        backgroundColor: '#E5E7EB',
        borderRadius: 6,
        padding: 2,
        marginTop: 5,
    },
    toggleOption: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 4,
    },
    toggleOptionActive: {
        backgroundColor: '#fff',
        ...theme.shadows.button,
    },
    toggleOptionText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#6B7280',
    },
    activeText: {
        color: theme.colors.primary,
    },
    helperText: {
        fontSize: 10,
        color: '#6B7280',
        marginTop: 8,
        fontStyle: 'italic',
        textAlign: 'center',
    }
});

export default LoginScreen;
