import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, ActivityIndicator } from 'react-native';

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            // Mock Auth Header
            const headers = { 'Authorization': 'Bearer admin_token' };

            const [statsRes, logsRes] = await Promise.all([
                fetch('http://localhost:3000/api/admin/stats', { headers }),
                fetch('http://localhost:3000/api/admin/logs', { headers })
            ]);

            const statsData = await statsRes.json();
            const logsData = await logsRes.json();

            setStats(statsData);
            setLogs(logsData);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const renderStatCard = (title, value, color) => (
        <View style={[styles.card, { borderLeftColor: color, borderLeftWidth: 5 }]}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={[styles.cardValue, { color }]}>{value}</Text>
        </View>
    );

    const renderLogItem = ({ item }) => (
        <View style={styles.logItem}>
            <Text style={styles.logAction}>{item.action}</Text>
            <Text style={styles.logDetails}>{item.user} • {new Date(item.time).toLocaleTimeString()}</Text>
        </View>
    );

    if (loading) {
        return <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />;
    }

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.header}>Admin Dashboard</Text>

            {/* Overview Cards */}
            <View style={styles.statsContainer}>
                {renderStatCard('Total Users', stats?.total_users, '#4e73df')}
                {renderStatCard('Food Saved (kg)', stats?.food_saved_kg, '#1cc88a')}
                {renderStatCard('Active Donations', stats?.active_donations, '#f6c23e')}
                {renderStatCard('Deliveries', stats?.completed_deliveries, '#36b9cc')}
            </View>

            {/* Activity Logs */}
            <Text style={styles.sectionTitle}>Recent Activity Logs</Text>
            <View style={styles.logsContainer}>
                <FlatList
                    data={logs}
                    renderItem={renderLogItem}
                    keyExtractor={item => item.id.toString()}
                    scrollEnabled={false} // Since inside ScrollView
                />
            </View>

            {/* Charts Placeholder */}
            <Text style={styles.sectionTitle}>Analytics</Text>
            <View style={styles.chartPlaceholder}>
                <Text style={{ color: '#888' }}>[ Bar Chart Placeholder ]</Text>
                <Text style={{ color: '#888', fontSize: 12 }}>Monthly activity visualization</Text>
            </View>

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f4f6f9',
        padding: 20,
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
    },
    header: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#333',
    },
    statsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    card: {
        width: '48%',
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 8,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    cardTitle: {
        fontSize: 14,
        color: '#858796',
        fontWeight: 'bold',
        textTransform: 'uppercase',
        marginBottom: 5,
    },
    cardValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#5a5c69',
    },
    logsContainer: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 10,
        marginBottom: 20,
    },
    logItem: {
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eaecf4',
    },
    logAction: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#4e73df',
    },
    logDetails: {
        fontSize: 12,
        color: '#858796',
    },
    chartPlaceholder: {
        height: 200,
        backgroundColor: '#fff',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30
    }
});

export default AdminDashboard;
