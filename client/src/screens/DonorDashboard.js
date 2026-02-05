import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Platform, ActivityIndicator, Image, TextInput } from 'react-native';
import { theme } from '../theme';
import CertificateModal from '../components/CertificateModal';
import AchievementCertificateModal from '../components/AchievementCertificateModal';

// Category Images
const CATEGORY_IMAGES = {
    Wedding: require('../assets/categories/wedding.png'),
    Catering: require('../assets/categories/catering.png'),
    Restaurant: require('../assets/categories/restaurant.png'),
    Events: require('../assets/categories/events.png'),
};

const DonorDashboard = ({ user, stats, activeView, onDonatePress, onLogout, onProfileUpdate }) => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDonation, setSelectedDonation] = useState(null);
    const [showCertificate, setShowCertificate] = useState(false);
    const [showAchievementCert, setShowAchievementCert] = useState(false);

    // Profile Edit States
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(user.name);
    const [saving, setSaving] = useState(false);
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        fetchHistory();
        const timer = setInterval(() => setNow(Date.now()), 60000);
        return () => clearInterval(timer);
    }, []);

    const isOtpExpired = (generatedAt) => {
        if (!generatedAt) return false;
        const diff = now - new Date(generatedAt).getTime();
        return diff > 5 * 60 * 1000;
    };

    const fetchHistory = async () => {
        try {
            const apiBase = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${apiBase}/api/donations`);
            const data = await response.json();
            const donorHistory = data.filter(item => item.donor_id === user.id);
            setHistory(donorHistory.sort((a, b) => b.created_at.localeCompare(a.created_at)));
        } catch (error) {
            console.error('History Fetch Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleProfileSave = async () => {
        if (!editName.trim()) {
            alert('Name cannot be empty');
            return;
        }

        setSaving(true);
        try {
            const apiBase = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${apiBase}/api/auth/update-profile`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: user.id, name: editName }),
            });

            if (response.ok) {
                const data = await response.json();
                onProfileUpdate({ ...user, name: data.name });
                setIsEditing(false);
            } else {
                const error = await response.json();
                alert(error.error || 'Failed to update profile');
            }
        } catch (error) {
            console.error('Profile Update Error:', error);
            alert('Connection failed');
        } finally {
            setSaving(false);
        }
    };

    const handleViewCertificate = (donation) => {
        setSelectedDonation(donation);
        setShowCertificate(true);
    };

    const renderHome = () => (
        <View style={styles.viewContainer}>
            <View style={styles.headerRow}>
                <View>
                    <Text style={styles.welcomeText}>Hello, {user.name.split(' ')[0]}!</Text>
                    <Text style={styles.welcomeSub}>Ready to make a difference?</Text>
                </View>
                <TouchableOpacity style={styles.notifButton}>
                    <Text style={{ fontSize: 20 }}>🔔</Text>
                    <View style={styles.notifDot} />
                </TouchableOpacity>
            </View>

            {/* Stats Row */}
            <View style={styles.statsRow}>
                <View style={styles.statBox}>
                    <Text style={styles.statIcon}>🧡</Text>
                    <Text style={styles.statValue}>{history.length}</Text>
                    <Text style={styles.statLabel}>Total Donations</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statIcon}>🍳</Text>
                    <Text style={styles.statValue}>{history.reduce((acc, h) => acc + (parseInt(h.quantity) || 0), 0) * 10 || history.length * 50}</Text>
                    <Text style={styles.statLabel}>Meals Served</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statIcon}>🏅</Text>
                    <Text style={styles.statValue}>{stats.credits}</Text>
                    <Text style={styles.statLabel}>Credits Earned</Text>
                </View>
            </View>

            {/* Pickup Notifications */}
            {history.filter(h => h.status === 'ASSIGNED').map(pickup => {
                const isMicro = pickup.donation_type === 'MICRO';
                return (
                    <View key={`pickup-${pickup.id}`} style={[styles.notificationCard, isMicro && styles.microNotifCard]}>
                        <View style={styles.notifIconBox}>
                            <Text style={{ fontSize: 24 }}>{isMicro ? '🏃' : '🚚'}</Text>
                        </View>
                        <View style={styles.notifContent}>
                            <View style={styles.notifHeader}>
                                <Text style={styles.notifStatus}>{isMicro ? 'RAPID PICKUP' : 'LOGISTICS ASSIGNED'}</Text>
                                <View style={[styles.typeBadge, isMicro ? styles.microBadge : styles.bulkBadge]}>
                                    <Text style={styles.typeBadgeText}>{isMicro ? 'MICRO' : 'BULK'}</Text>
                                </View>
                            </View>
                            <Text style={styles.notifMessage}>
                                <Text style={{ fontWeight: 'bold' }}>{pickup.volunteer_name || 'Volunteer'}</Text> is {isMicro ? 'walking over' : 'en route'} for your "{pickup.food_type}".
                            </Text>
                            <View style={styles.notifFooter}>
                                <View style={styles.otpBox}>
                                    <Text style={styles.otpLabel}>SECURE OTP</Text>
                                    <Text style={[styles.otpValue, isOtpExpired(pickup.otp_generated_at) && { color: theme.colors.error, fontSize: 14 }]}>
                                        {isOtpExpired(pickup.otp_generated_at) ? 'EXPIRED' : pickup.pickup_otp}
                                    </Text>
                                </View>
                                <Text style={styles.arrivalText}>ETA: {isMicro ? '5-15 mins' : '20-30 mins'}</Text>
                            </View>
                        </View>
                    </View>
                );
            })}

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitleMain}>Donate Food</Text>
                <Text style={styles.trendIcon}>📈</Text>
            </View>

            {/* Donation Grid */}
            <View style={styles.donationGrid}>
                {[
                    { id: 'Wedding', color: '#FFF5F5' },
                    { id: 'Catering', color: '#FFFBEB' },
                    { id: 'Restaurant', color: '#F0FFF4' },
                    { id: 'Events', color: '#EBF8FF' }
                ].map((item) => (
                    <TouchableOpacity
                        key={item.id}
                        style={[styles.donateCard, { backgroundColor: item.color }]}
                        onPress={() => onDonatePress(item.id)}
                    >
                        <View style={styles.cardImageContainer}>
                            <Image
                                source={CATEGORY_IMAGES[item.id]}
                                style={styles.categoryImage}
                                resizeMode="cover"
                            />
                        </View>
                        <Text style={styles.cardTitle}>{item.id}</Text>
                        <Text style={styles.cardLink}>Donate now ›</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );

    const renderCredits = () => (
        <View style={styles.viewContainer}>
            <Text style={styles.viewHeader}>Credits & Rewards</Text>

            <Text style={styles.subSectionTitle}>Badges Earned</Text>
            <View style={styles.badgesGrid}>
                {[
                    { id: 'first', label: 'First Donation', icon: '🎉', earned: true },
                    { id: 'hero', label: 'Food Hero', icon: '🦸', earned: true },
                    { id: 'star', label: 'Community Star', icon: '⭐', earned: true },
                    { id: 'super', label: 'Super Donor', icon: '💎', earned: true },
                    { id: 'fighter', label: 'Hunger Fighter', icon: '🎖️', earned: false },
                    { id: 'legend', label: 'Legend', icon: '👑', earned: false }
                ].map((badge) => (
                    <View key={badge.id} style={[styles.badgeCard, !badge.earned && styles.badgeLocked]}>
                        <Text style={[styles.badgeIconLarge, !badge.earned && { opacity: 0.3 }]}>{badge.icon}</Text>
                        <Text style={[styles.badgeLabelShort, !badge.earned && { color: '#999' }]}>{badge.label}</Text>
                        {badge.earned ? (
                            <View style={styles.earnedTag}>
                                <Text style={styles.earnedText}>Earned</Text>
                            </View>
                        ) : null}
                    </View>
                ))}
            </View>

            <View style={styles.taxCard}>
                <View style={styles.taxHeader}>
                    <View style={styles.taxIconBox}>
                        <Text style={{ fontSize: 20 }}>📈</Text>
                    </View>
                    <View>
                        <Text style={styles.taxTitle}>Tax Benefits</Text>
                        <Text style={styles.taxSub}>Estimated savings this year</Text>
                    </View>
                </View>

                <View style={styles.taxDetails}>
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>Total Donations Value</Text>
                        <Text style={styles.taxValue}>₹{history.length * 2000}</Text>
                    </View>
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>Tax Deduction (30%)</Text>
                        <Text style={[styles.taxValue, { color: theme.colors.secondary }]}>₹{history.length * 600}</Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.taxDownloadButton}>
                    <Text style={styles.taxDownloadText}>📄 Download Tax Report</Text>
                </TouchableOpacity>
            </View>

            {/* Achievement Milestone Section */}
            <View style={styles.milestoneCard}>
                <View style={styles.milestoneHeader}>
                    <Text style={styles.milestoneIcon}>🏅</Text>
                    <View>
                        <Text style={styles.milestoneTitle}>Achievement Milestone</Text>
                        <Text style={styles.milestoneSub}>Unlock your Official Certificate of Appreciation</Text>
                    </View>
                </View>

                {stats.credits >= 500 ? (
                    <View style={styles.unlockedBox}>
                        <View style={styles.successBadge}>
                            <Text style={styles.successBadgeText}>CERTIFICATE UNLOCKED</Text>
                        </View>
                        <Text style={styles.unlockedText}>Congratulations! You have surpassed 500 impact points.</Text>
                        <TouchableOpacity
                            style={styles.unlockButtonPrimary}
                            onPress={() => setShowAchievementCert(true)}
                        >
                            <Text style={styles.unlockButtonText}>📋 DOWNLOAD ACHIEVEMENT CERTIFICATE</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.lockedBox}>
                        <View style={styles.progressHeader}>
                            <Text style={styles.progressLabel}>Level Progress</Text>
                            <Text style={styles.progressValue}>{stats.credits} / 500 PTS</Text>
                        </View>
                        <View style={styles.progressBarBg}>
                            <View style={[styles.progressBarFill, { width: `${Math.min(100, (stats.credits / 500) * 100)}%` }]} />
                        </View>
                        <Text style={styles.lockedText}>
                            Earn {500 - stats.credits} more points to unlock your personalized official appreciation certificate.
                        </Text>
                        <TouchableOpacity style={styles.unlockButtonDisabled} disabled>
                            <Text style={styles.unlockButtonTextDisabled}>🔒 DOWNLOAD CERTIFICATE</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </View>
    );

    const renderHistory = () => (
        <View style={styles.viewContainer}>
            <Text style={styles.viewHeader}>My Impact History</Text>
            {loading ? (
                <ActivityIndicator color={theme.colors.primary} />
            ) : history.length > 0 ? (
                history.map((item) => (
                    <View key={item.id} style={styles.historyCardModern}>
                        <View style={styles.historyMain}>
                            <View>
                                <Text style={styles.historyType}>{item.food_type}</Text>
                                <Text style={styles.historyDateSmall}>{new Date(item.created_at).toLocaleDateString()}</Text>
                            </View>
                            <View style={[styles.statusTag, { backgroundColor: item.status === 'DELIVERED' ? '#DEF7EC' : '#FEF3C7' }]}>
                                <Text style={[styles.statusText, { color: item.status === 'DELIVERED' ? '#03543F' : '#92400E' }]}>
                                    {item.status}
                                </Text>
                            </View>
                        </View>
                        {item.status === 'ASSIGNED' && (
                            <View style={styles.historyAssignedBox}>
                                <Text style={styles.assignedText}>
                                    Assigned to: <Text style={{ fontWeight: 'bold', color: theme.colors.primary }}>{item.volunteer_name || 'Volunteer'}</Text>
                                </Text>
                                <View style={styles.miniOtpBox}>
                                    <Text style={styles.miniOtpLabel}>OTP: </Text>
                                    <Text style={[styles.miniOtpValue, isOtpExpired(item.otp_generated_at) && { color: theme.colors.error }]}>
                                        {isOtpExpired(item.otp_generated_at) ? 'EXPIRED' : item.pickup_otp}
                                    </Text>
                                </View>
                            </View>
                        )}
                        {item.status === 'DELIVERED' && (
                            <TouchableOpacity style={styles.certLink} onPress={() => handleViewCertificate(item)}>
                                <Text style={styles.certLinkText}>View Official Citation ›</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                ))
            ) : (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No donations found. Start your journey today! 🧡</Text>
                </View>
            )}
        </View>
    );

    const renderProfile = () => (
        <View style={styles.viewContainer}>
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
                        <Text style={styles.profileRole}>Authorized Contributor</Text>
                    </>
                )}
            </View>

            <View style={styles.settingsGroup}>
                <TouchableOpacity style={styles.settingsItem} onPress={() => { setIsEditing(true); setEditName(user.name); }}>
                    <Text style={styles.settingsIcon}>👤</Text>
                    <Text style={styles.settingsLabel}>Edit Profile</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.settingsItem}>
                    <Text style={styles.settingsIcon}>🔔</Text>
                    <Text style={styles.settingsLabel}>Notifications</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.settingsItem}>
                    <Text style={styles.settingsIcon}>🛡️</Text>
                    <Text style={styles.settingsLabel}>Privacy & Security</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.settingsItem, { borderBottomWidth: 0 }]} onPress={onLogout}>
                    <Text style={styles.settingsIcon}>🚪</Text>
                    <Text style={[styles.settingsLabel, { color: theme.colors.error }]}>Log Out</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <ScrollView style={styles.mainContainer} showsVerticalScrollIndicator={false}>
            {activeView === 'HOME' && renderHome()}
            {activeView === 'CREDITS' && renderCredits()}
            {activeView === 'HISTORY' && renderHistory()}
            {activeView === 'PROFILE' && renderProfile()}

            <View style={{ height: 40 }} />

            {selectedDonation && (
                <CertificateModal
                    visible={showCertificate}
                    onClose={() => setShowCertificate(false)}
                    donationId={selectedDonation.id}
                    user={user}
                />
            )}

            <AchievementCertificateModal
                visible={showAchievementCert}
                onClose={() => setShowAchievementCert(false)}
                user={user}
            />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#fff',
    },
    viewContainer: {
        padding: 20,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 25,
    },
    welcomeText: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    welcomeSub: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    notifButton: {
        width: 44,
        height: 44,
        backgroundColor: '#F3F4F6',
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    notifDot: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 8,
        height: 8,
        backgroundColor: '#10B981',
        borderRadius: 4,
        borderWidth: 1.5,
        borderColor: '#fff',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 30,
    },
    statBox: {
        width: '31%',
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F3F4F6',
        ...Platform.select({
            web: { boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' },
            android: { elevation: 2 }
        })
    },
    statIcon: {
        fontSize: 18,
        marginBottom: 8,
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    statLabel: {
        fontSize: 9,
        color: '#666',
        marginTop: 2,
        textAlign: 'center',
        fontWeight: 'bold',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    sectionTitleMain: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    trendIcon: {
        fontSize: 16,
        color: '#10B981',
    },
    donationGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 15,
    },
    donateCard: {
        width: '47%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 5,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    cardImageContainer: {
        width: '100%',
        height: 100,
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 10,
        backgroundColor: '#eee',
    },
    categoryImage: {
        width: '100%',
        height: '100%',
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#1A1A1A',
        marginBottom: 4,
    },
    cardLink: {
        fontSize: 13,
        color: '#666',
        fontWeight: '500',
    },
    viewHeader: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1A1A1A',
        marginBottom: 20,
    },
    subSectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1A1A1A',
        marginBottom: 15,
    },
    badgesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 10,
        marginBottom: 30,
    },
    badgeCard: {
        width: '31%',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    badgeLocked: {
        backgroundColor: '#FCFCFC',
    },
    badgeIconLarge: {
        fontSize: 32,
        marginBottom: 8,
    },
    badgeLabelShort: {
        fontSize: 10,
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#1A1A1A',
        marginBottom: 6,
    },
    earnedTag: {
        backgroundColor: '#D1FAE5',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
    },
    earnedText: {
        fontSize: 8,
        fontWeight: 'bold',
        color: '#065F46',
        textTransform: 'uppercase',
    },
    taxCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        padding: 20,
        ...Platform.select({
            web: { boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }
        })
    },
    taxHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 20,
    },
    taxIconBox: {
        width: 48,
        height: 48,
        backgroundColor: '#F0FFF4',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    taxTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    taxSub: {
        fontSize: 12,
        color: '#666',
    },
    taxDetails: {
        backgroundColor: '#F9FAFB',
        padding: 15,
        borderRadius: 8,
        marginBottom: 15,
    },
    taxRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: 4,
    },
    taxLabel: {
        fontSize: 13,
        color: '#666',
    },
    taxValue: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#1A1A1A',
    },
    taxDownloadButton: {
        borderWidth: 1.5,
        borderColor: theme.colors.primary,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    taxDownloadText: {
        color: theme.colors.primary,
        fontWeight: 'bold',
        fontSize: 13,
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
    certLink: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    certLinkText: {
        fontSize: 12,
        color: theme.colors.secondary,
        fontWeight: 'bold',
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
    emptyState: {
        padding: 40,
        alignItems: 'center',
    },
    emptyStateText: {
        color: '#999',
        fontSize: 14,
        textAlign: 'center',
    },
    notificationCard: {
        backgroundColor: '#EFF6FF',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        marginBottom: 25,
        borderWidth: 1,
        borderColor: '#BFDBFE',
    },
    microNotifCard: {
        backgroundColor: '#FFFBEB',
        borderColor: '#FDE68A',
    },
    notifHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    typeBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    microBadge: {
        backgroundColor: '#F59E0B',
    },
    bulkBadge: {
        backgroundColor: '#3B82F6',
    },
    typeBadgeText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: 'bold',
    },
    notifIconBox: {
        width: 48,
        height: 48,
        backgroundColor: '#fff',
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        ...Platform.select({
            web: { boxShadow: '0 2px 4px rgba(30, 64, 175, 0.1)' }
        })
    },
    notifContent: {
        flex: 1,
    },
    notifStatus: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#1E40AF',
        letterSpacing: 1.2,
        marginBottom: 4,
    },
    notifMessage: {
        fontSize: 13,
        color: '#1E3A8A',
        lineHeight: 18,
        marginBottom: 12,
    },
    notifFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    otpBox: {
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    otpLabel: {
        fontSize: 9,
        fontWeight: 'bold',
        color: '#666',
    },
    otpValue: {
        fontSize: 14,
        fontWeight: '900',
        color: theme.colors.primary,
        letterSpacing: 1,
    },
    arrivalText: {
        fontSize: 11,
        color: '#60A5FA',
        fontWeight: 'bold',
    },
    historyAssignedBox: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    assignedText: {
        fontSize: 12,
        color: '#666',
    },
    miniOtpBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    miniOtpLabel: {
        fontSize: 9,
        color: '#666',
        fontWeight: 'bold',
    },
    miniOtpValue: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#333',
    },
    milestoneCard: {
        marginTop: 30,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderTopWidth: 5,
        borderTopColor: theme.colors.accent,
    },
    milestoneHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
        marginBottom: 20,
    },
    milestoneIcon: {
        fontSize: 32,
    },
    milestoneTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    milestoneSub: {
        fontSize: 12,
        color: '#666',
    },
    unlockedBox: {
        alignItems: 'center',
        backgroundColor: '#F0FFF4',
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#C6F6D5',
    },
    successBadge: {
        backgroundColor: theme.colors.secondary,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
        marginBottom: 10,
    },
    successBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    unlockedText: {
        fontSize: 14,
        color: '#2F855A',
        textAlign: 'center',
        marginBottom: 20,
        fontWeight: '500',
    },
    unlockButtonPrimary: {
        backgroundColor: theme.colors.primary,
        width: '100%',
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
        ...theme.shadows.button,
    },
    unlockButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 13,
        letterSpacing: 0.5,
    },
    lockedBox: {
        backgroundColor: '#f8f9fa',
        padding: 20,
        borderRadius: 12,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    progressLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#666',
    },
    progressValue: {
        fontSize: 12,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    progressBarBg: {
        height: 10,
        backgroundColor: '#E2E8F0',
        borderRadius: 5,
        overflow: 'hidden',
        marginBottom: 15,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: theme.colors.accent,
    },
    lockedText: {
        fontSize: 12,
        color: '#718096',
        textAlign: 'center',
        marginBottom: 15,
        lineHeight: 18,
    },
    unlockButtonDisabled: {
        backgroundColor: '#CBD5E0',
        width: '100%',
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    unlockButtonTextDisabled: {
        color: '#718096',
        fontWeight: 'bold',
        fontSize: 13,
    },
});

export default DonorDashboard;
