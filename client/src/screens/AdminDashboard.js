import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Dimensions } from 'react-native';
import { theme } from '../theme';

const AdminDashboard = ({ user, onLogout }) => {
    const [stats, setStats] = useState(null);
    const [upcycleQueue, setUpcycleQueue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = async () => {
        try {
            const apiBase = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${apiBase}/api/admin/stats`);
            const data = await response.json();
            setStats(data);
        } catch (error) {
            console.error('Error fetching admin stats:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const fetchQueue = async () => {
        try {
            const apiBase = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${apiBase}/api/admin/upcycle/queue`);
            const data = await response.json();
            setUpcycleQueue(data);
        } catch (error) {
            console.error('Error fetching upcycle queue:', error);
        }
    };

    const handleProcessUpcycle = async (id, type) => {
        try {
            const apiBase = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${apiBase}/api/admin/upcycle/process/${id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ upcycle_type: type })
            });
            if (response.ok) {
                fetchStats();
                fetchQueue();
            }
        } catch (error) {
            console.error('Process upcycle error:', error);
        }
    };

    useEffect(() => {
        fetchStats();
        fetchQueue();
        const interval = setInterval(() => {
            fetchStats();
            fetchQueue();
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    const StatCard = ({ title, value, color, icon }) => (
        <View style={[styles.statCard, { borderLeftColor: color }]}>
            <View style={styles.statInfo}>
                <Text style={styles.statValue}>{value}</Text>
                <Text style={styles.statTitle}>{title}</Text>
            </View>
            <Text style={styles.statIcon}>{icon}</Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>Initializing Oversight Command...</Text>
            </View>
        );
    }

    const totalUsers = stats?.users.reduce((acc, curr) => acc + curr.count, 0) || 0;
    const totalDonations = stats?.donations.reduce((acc, curr) => acc + curr.count, 0) || 0;
    const totalRequests = stats?.requests.reduce((acc, curr) => acc + curr.count, 0) || 0;

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <View style={styles.welcomeSection}>
                <Text style={styles.welcomeText}>Admin Command Center</Text>
                <Text style={styles.subText}>Real-time Platform Oversight & Impact Metrics</Text>
            </View>

            <View style={styles.statsGrid}>
                <StatCard title="Carbon Saved (kg)" value={stats?.impact?.carbon || '0.00'} color="#4CAF50" icon="🍃" />
                <StatCard title="Energy Gen (kWh)" value={stats?.impact?.energy || '0.00'} icon="⚡" color="#FF9800" />
                <StatCard title="Total Citizens" value={totalUsers} color="#4A90E2" icon="👥" />
                <StatCard title="Total Meals Saved" value={stats?.totalMealsSaved || 0} icon="🍱" color="#50E3C2" />
            </View>

            <View style={styles.statsGrid}>
                <StatCard title="Bulk Collections" value={stats?.dual?.find(d => d.donation_type === 'BULK')?.count || 0} color="#673AB7" icon="📦" />
                <StatCard title="Micro Shares" value={stats?.dual?.find(d => d.donation_type === 'MICRO')?.count || 0} icon="🍎" color="#F44336" />
                <StatCard title="Expired to Upcycle" value={stats?.expiredToUpcycle || 0} icon="♻️" color="#795548" />
                <StatCard title="Resource Impact" value={stats?.totalCredits || 0} icon="⭐" color="#F8E71C" />
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>♻️ Sustainability Control Center</Text>
                <Text style={styles.subTextSmall}>Manage unsafe food redirection</Text>
                <View style={styles.upcycleList}>
                    {upcycleQueue.length > 0 ? (
                        upcycleQueue.map((item) => (
                            <View key={item.id} style={styles.upcycleItem}>
                                <View style={styles.upcycleMain}>
                                    <Text style={styles.upcycleFood}>{item.food_type}</Text>
                                    <Text style={styles.upcycleInfo}>{item.quantity} • From {item.donor_name}</Text>
                                </View>
                                <View style={styles.upcycleActions}>
                                    <TouchableOpacity style={[styles.miniBtn, { backgroundColor: '#2E7D32' }]} onPress={() => handleProcessUpcycle(item.id, 'BIOGAS')}>
                                        <Text style={styles.miniBtnText}>Gas</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.miniBtn, { backgroundColor: '#EF6C00' }]} onPress={() => handleProcessUpcycle(item.id, 'COMPOST')}>
                                        <Text style={styles.miniBtnText}>Soil</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.miniBtn, { backgroundColor: '#1565C0' }]} onPress={() => handleProcessUpcycle(item.id, 'ENERGY')}>
                                        <Text style={styles.miniBtnText}>Watt</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))
                    ) : (
                        <View style={styles.emptyGreen}>
                            <Text style={styles.emptyGreenText}>✅ No unsafe food awaiting redirection.</Text>
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Activity Log</Text>
                <View style={styles.activityList}>
                    {stats?.recentActivity.length > 0 ? (
                        stats.recentActivity.map((item, idx) => (
                            <View key={idx} style={styles.activityItem}>
                                <View style={styles.activityPoint} />
                                <View style={styles.activityContent}>
                                    <Text style={styles.activityDesc}>
                                        <Text style={styles.bold}>{item.user_name}</Text> ({item.role}) - {item.reason}
                                    </Text>
                                    <Text style={styles.activityTime}>{new Date(item.timestamp).toLocaleString()}</Text>
                                </View>
                                <Text style={styles.activityAmount}>{item.amount}</Text>
                            </View>
                        ))
                    ) : (
                        <Text style={styles.noData}>No recent activity recorded.</Text>
                    )}
                </View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    loadingText: {
        marginTop: 15,
        color: theme.colors.primary,
        fontWeight: 'bold',
        fontSize: 14,
        letterSpacing: 1,
    },
    welcomeSection: {
        marginBottom: 25,
    },
    welcomeText: {
        fontSize: 24,
        fontWeight: '900',
        color: theme.colors.primary,
        letterSpacing: 0.5,
    },
    subText: {
        fontSize: 13,
        color: theme.colors.subtext,
        marginTop: 4,
        fontWeight: '600',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 30,
    },
    statCard: {
        width: '48%',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 8,
        marginBottom: 15,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderLeftWidth: 4,
        ...theme.shadows.card,
    },
    statValue: {
        fontSize: 22,
        fontWeight: 'bold',
        color: theme.colors.text,
    },
    statTitle: {
        fontSize: 10,
        color: theme.colors.subtext,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        marginTop: 2,
    },
    statIcon: {
        fontSize: 24,
    },
    section: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 20,
        marginBottom: 25,
        ...theme.shadows.card,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 20,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.accent,
        paddingBottom: 5,
        alignSelf: 'flex-start',
    },
    roleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    roleName: {
        width: 100,
        fontSize: 11,
        fontWeight: 'bold',
        color: theme.colors.text,
    },
    barContainer: {
        flex: 1,
        height: 8,
        backgroundColor: '#F1F3F5',
        borderRadius: 4,
        marginHorizontal: 15,
        overflow: 'hidden',
    },
    bar: {
        height: '100%',
        borderRadius: 4,
    },
    roleCount: {
        width: 30,
        textAlign: 'right',
        fontSize: 12,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    activityList: {
        marginTop: 5,
    },
    activityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F3F5',
    },
    activityPoint: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.colors.secondary,
        marginRight: 15,
    },
    activityContent: {
        flex: 1,
    },
    activityDesc: {
        fontSize: 13,
        color: theme.colors.text,
        lineHeight: 18,
    },
    activityTime: {
        fontSize: 10,
        color: theme.colors.subtext,
        marginTop: 3,
    },
    activityAmount: {
        fontSize: 12,
        fontWeight: 'bold',
        color: theme.colors.secondary,
    },
    bold: {
        fontWeight: 'bold',
    },
    noData: {
        textAlign: 'center',
        color: '#999',
        paddingVertical: 20,
        fontStyle: 'italic',
    },
    upcycleList: {
        marginTop: 10,
    },
    upcycleItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F3F5',
    },
    upcycleMain: {
        flex: 1,
    },
    upcycleFood: {
        fontSize: 15,
        fontWeight: 'bold',
        color: theme.colors.text,
    },
    upcycleInfo: {
        fontSize: 12,
        color: theme.colors.subtext,
        marginTop: 2,
    },
    upcycleActions: {
        flexDirection: 'row',
        gap: 8,
    },
    miniBtn: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 4,
    },
    miniBtnText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '900',
        textTransform: 'uppercase',
    },
    subTextSmall: {
        fontSize: 12,
        color: theme.colors.subtext,
        marginBottom: 10,
        fontWeight: '500',
    },
    emptyGreen: {
        backgroundColor: '#E8F5E9',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
    },
    emptyGreenText: {
        color: '#2E7D32',
        fontWeight: 'bold',
        fontSize: 13,
    }
});

export default AdminDashboard;
