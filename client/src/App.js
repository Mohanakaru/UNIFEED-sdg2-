import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, View, Text, TouchableOpacity, ScrollView, StatusBar, Platform } from 'react-native';
import FoodSubmissionForm from './components/DonationForm';
import DonorDashboard from './screens/DonorDashboard';
import VolunteerDashboard from './screens/VolunteerDashboard';
import ReceiverRequestForm from './screens/ReceiverRequestForm';
import AdminDashboard from './screens/AdminDashboard';
import LoginScreen from './screens/LoginScreen';
import { theme } from './theme';

const App = () => {
    const [currentUser, setCurrentUser] = useState(null);
    const [activeTab, setActiveTab] = useState('HOME'); // For Donor: HOME, HISTORY, CREDITS, PROFILE
    const [stats, setStats] = useState({ credits: 0, levelName: 'Hungry Helper', level: 1, history: [] });
    const [showImpactModal, setShowImpactModal] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(null);

    useEffect(() => {
        if (!currentUser) return;

        const fetchStats = async () => {
            try {
                const apiBase = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
                const response = await fetch(`${apiBase}/api/gamification/stats/${currentUser.id}`);
                const data = await response.json();
                if (data && data.credits !== undefined) {
                    setStats(data);
                }
            } catch (error) {
                console.log('Error fetching stats:', error);
            }
        };

        fetchStats();
        const interval = setInterval(fetchStats, 5000);
        return () => clearInterval(interval);
    }, [currentUser]);

    const renderScreen = () => {
        if (!currentUser) return null;

        const props = { user: currentUser };
        switch (currentUser.role) {
            case 'DONOR':
                if (activeTab === 'HOME' || activeTab === 'CREDITS' || activeTab === 'PROFILE') {
                    return <DonorDashboard {...props} stats={stats} activeView={activeTab} onDonatePress={(cat) => {
                        setSelectedCategory(cat);
                        setActiveTab('DONATE');
                    }} onLogout={() => setCurrentUser(null)} onProfileUpdate={(updatedUser) => setCurrentUser(updatedUser)} />;
                }
                if (activeTab === 'HISTORY') return <DonorDashboard {...props} stats={stats} activeView="HISTORY" />;
                if (activeTab === 'DONATE') return <FoodSubmissionForm {...props} preSelectedCategory={selectedCategory} onBack={() => {
                    setSelectedCategory(null);
                    setActiveTab('HOME');
                }} />;
                return <FoodSubmissionForm {...props} />;
            case 'VOLUNTEER':
            case 'MICRO_VOLUNTEER':
            case 'BULK_VOLUNTEER':
                return <VolunteerDashboard {...props} stats={stats} activeView={activeTab} onLogout={() => setCurrentUser(null)} onProfileUpdate={(updatedUser) => setCurrentUser(updatedUser)} />;
            case 'RECEIVER':
                return <ReceiverRequestForm {...props} activeView={activeTab} onLogout={() => setCurrentUser(null)} onProfileUpdate={(updatedUser) => setCurrentUser(updatedUser)} />;
            case 'ADMIN':
                return <AdminDashboard {...props} onLogout={() => setCurrentUser(null)} />;
            default: return <FoodSubmissionForm {...props} />;
        }
    };

    if (!currentUser) {
        return <LoginScreen onLogin={(data) => setCurrentUser(data.user)} />;
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#002244" />

            {/* Official National Portal Banner */}
            <View style={styles.govBanner}>
                <Text style={styles.govBannerText}>GOVERNMENT OF INDIA • NATIONAL FOOD REDISTRIBUTION PORTAL</Text>
            </View>

            <View style={styles.header}>
                <View>
                    <Text style={styles.appTitle}>NFRP INDIA</Text>
                    <Text style={styles.subTitle}>Authorized User: {currentUser.name}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {currentUser.role !== 'RECEIVER' && (
                        <TouchableOpacity
                            style={styles.impactBadge}
                            onPress={() => setShowImpactModal(true)}
                        >
                            <Text style={styles.impactText}>{stats.credits} PTS</Text>
                            <Text style={styles.levelText}>{stats.levelName}</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={styles.logoutHeaderButton}
                        onPress={() => setCurrentUser(null)}
                    >
                        <Text style={styles.logoutHeaderText}>LOGOUT</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.content}>
                {renderScreen()}
            </View>

            {(currentUser.role === 'DONOR' || currentUser.role === 'VOLUNTEER' || currentUser.role === 'MICRO_VOLUNTEER' || currentUser.role === 'BULK_VOLUNTEER' || currentUser.role === 'RECEIVER') && (
                <View style={styles.tabContainer}>
                    <View style={styles.tabBar}>
                        {[
                            { id: 'HOME', label: 'Home', icon: '🏠' },
                            { id: 'HISTORY', label: 'History', icon: '📜' },
                            { id: 'CREDITS', label: 'Credits', icon: '🏅' },
                            { id: 'PROFILE', label: 'Profile', icon: '👤' }
                        ].map((tab) => (
                            <TouchableOpacity
                                key={tab.id}
                                style={[styles.tab, activeTab === tab.id && styles.activeTab]}
                                onPress={() => setActiveTab(tab.id)}
                            >
                                <Text style={styles.tabIcon}>{tab.icon}</Text>
                                <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
                                    {tab.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            )}

            {/* Impact Dashboard Modal */}
            {showImpactModal && (
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Your Impact Dashboard</Text>
                        <Text style={styles.modalSub}>{stats.levelName} (Level {stats.level})</Text>

                        <View style={styles.statLarge}>
                            <Text style={styles.statLargeValue}>⭐ {stats.credits}</Text>
                            <Text style={styles.statLargeLabel}>Total Impact Points</Text>
                        </View>

                        <Text style={styles.historyTitle}>Recent Activity</Text>
                        {stats.history.map((item, idx) => (
                            <View key={idx} style={styles.historyItem}>
                                <Text style={styles.historyReason}>{item.reason}</Text>
                                <Text style={styles.historyAmount}>{item.amount}</Text>
                            </View>
                        ))}

                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity
                                style={[styles.closeButton, { backgroundColor: theme.colors.primary }]}
                                onPress={() => setCurrentUser(null)}
                            >
                                <Text style={styles.closeButtonText}>LOGOUT</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={() => setShowImpactModal(false)}
                            >
                                <Text style={styles.closeButtonText}>CLOSE</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
};


const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    govBanner: {
        backgroundColor: '#002244',
        paddingVertical: 6,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.accent,
    },
    govBannerText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1.5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 15,
        paddingBottom: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
        ...theme.shadows.card,
    },
    appTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: theme.colors.primary,
        letterSpacing: 1,
    },
    subTitle: {
        fontSize: 11,
        color: theme.colors.subtext,
        fontWeight: '600',
        marginTop: 2,
    },
    impactBadge: {
        backgroundColor: '#F8F9FA',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: theme.colors.border,
        alignItems: 'center',
    },
    impactText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    levelText: {
        fontSize: 9,
        color: theme.colors.secondary,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    logoutHeaderButton: {
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: theme.colors.error,
    },
    logoutHeaderText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: theme.colors.error,
        letterSpacing: 1,
    },
    modalOverlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    modalContent: {
        backgroundColor: '#fff',
        width: '90%',
        padding: 30,
        borderRadius: 8,
        borderTopWidth: 5,
        borderTopColor: theme.colors.primary,
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 5,
    },
    modalSub: {
        fontSize: 14,
        color: theme.colors.subtext,
        marginBottom: 25,
    },
    statLarge: {
        backgroundColor: '#F1F3F5',
        padding: 25,
        borderRadius: 4,
        alignItems: 'center',
        width: '100%',
        marginBottom: 25,
        borderLeftWidth: 4,
        borderLeftColor: theme.colors.secondary,
    },
    statLargeValue: {
        fontSize: 36,
        fontWeight: 'bold',
        color: theme.colors.text,
    },
    statLargeLabel: {
        fontSize: 12,
        color: theme.colors.subtext,
        fontWeight: '600',
    },
    historyTitle: {
        alignSelf: 'flex-start',
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 15,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.accent,
        paddingBottom: 4,
    },
    historyItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#E9ECEF',
    },
    historyReason: {
        fontSize: 14,
        color: theme.colors.text,
    },
    historyAmount: {
        fontSize: 14,
        fontWeight: 'bold',
        color: theme.colors.secondary,
    },
    closeButton: {
        marginTop: 30,
        backgroundColor: theme.colors.primary,
        paddingVertical: 14,
        paddingHorizontal: 40,
        borderRadius: 4,
    },
    closeButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    content: {
        flex: 1,
        paddingBottom: 70,
    },
    tabContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: theme.colors.border,
    },
    tabBar: {
        flexDirection: 'row',
        padding: 8,
        justifyContent: 'space-around',
    },
    tab: {
        paddingVertical: 6,
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabIcon: {
        fontSize: 18,
        marginBottom: 2,
    },
    activeTab: {
        borderTopWidth: 3,
        borderTopColor: theme.colors.primary,
    },
    tabText: {
        fontWeight: 'bold',
        fontSize: 10,
        color: theme.colors.subtext,
    },
    activeTabText: {
        color: theme.colors.primary,
    },
});

export default App;
