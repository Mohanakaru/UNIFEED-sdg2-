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

            const response = await fetch(`${apiBase}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, role, name })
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

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <View style={styles.card}>
                <Text style={styles.title}>NFRP INDIA</Text>
                <Text style={styles.subtitle}>{isRegister ? 'Authorized Resource Registration' : 'National Portal Secure Login'}</Text>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                {isRegister && (
                    <TextInput
                        style={styles.input}
                        placeholder="Full Name"
                        value={name}
                        onChangeText={setName}
                    />
                )}

                <TextInput
                    style={styles.input}
                    placeholder="Username"
                    autoCapitalize="none"
                    value={username}
                    onChangeText={setUsername}
                />

                <TextInput
                    style={styles.input}
                    placeholder="Password"
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                />

                {isRegister && (
                    <View style={styles.roleContainer}>
                        {['DONOR', 'VOLUNTEER', 'RECEIVER'].map((r) => (
                            <TouchableOpacity
                                key={r}
                                style={[styles.roleButton, role === r && styles.roleButtonActive]}
                                onPress={() => setRole(r)}
                            >
                                <Text style={[styles.roleText, role === r && styles.roleTextActive]}>{r}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.button, loading && { opacity: 0.7 }]}
                    onPress={handleAuth}
                    disabled={loading}
                >
                    <Text style={styles.buttonText}>{loading ? '...' : (isRegister ? 'REGISTER' : 'LOGIN')}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setIsRegister(!isRegister)}>
                    <Text style={styles.toggleText}>
                        {isRegister ? 'Already have an account? Login' : 'New here? Create an account'}
                    </Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: theme.colors.background,
        padding: 20,
    },
    card: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: '#fff',
        padding: 40,
        borderRadius: 4,
        alignItems: 'center',
        borderTopWidth: 5,
        borderTopColor: theme.colors.primary,
        ...theme.shadows.card,
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        color: theme.colors.primary,
        letterSpacing: 2,
    },
    subtitle: {
        fontSize: 12,
        color: theme.colors.subtext,
        marginBottom: 35,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        textAlign: 'center',
    },
    input: {
        width: '100%',
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: 14,
        borderRadius: 4,
        marginBottom: 15,
        fontSize: 14,
    },
    roleContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 20,
        gap: 5,
    },
    roleButton: {
        flex: 1,
        padding: 10,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: 4,
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
    },
    roleButtonActive: {
        borderColor: theme.colors.primary,
        backgroundColor: theme.colors.primary + '10',
    },
    roleText: {
        fontSize: 9,
        color: theme.colors.subtext,
        fontWeight: '900',
    },
    roleTextActive: {
        color: theme.colors.primary,
    },
    button: {
        width: '100%',
        backgroundColor: theme.colors.secondary,
        padding: 16,
        borderRadius: 4,
        alignItems: 'center',
        marginVertical: 15,
        ...theme.shadows.button,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '900',
        letterSpacing: 2,
        fontSize: 14,
    },
    toggleText: {
        color: theme.colors.primary,
        fontSize: 12,
        fontWeight: 'bold',
        textDecorationLine: 'underline',
    },
    errorText: {
        color: theme.colors.error,
        marginBottom: 15,
        fontSize: 12,
        fontWeight: 'bold',
        backgroundColor: '#FFF5F5',
        width: '100%',
        textAlign: 'center',
        padding: 8,
        borderRadius: 4,
    }
});

export default LoginScreen;
