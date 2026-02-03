import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Platform, TextInput } from 'react-native';
import { theme } from '../theme';

const AchievementCertificateModal = ({ visible, onClose, user }) => {
    const [certName, setCertName] = useState(user.name);
    const today = new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    const handleDownload = () => {
        if (Platform.OS === 'web') {
            window.print();
        } else {
            alert("Digital certificate saved to your gallery!");
        }
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} animationType="fade" transparent={true}>
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    <TouchableOpacity style={styles.closeIcon} onPress={onClose}>
                        <Text style={styles.closeIconText}>✕</Text>
                    </TouchableOpacity>

                    <ScrollView contentContainerStyle={styles.scrollContent}>
                        {/* Customization Area */}
                        <View style={styles.customArea}>
                            <Text style={styles.customLabel}>Customize the name on your certificate:</Text>
                            <TextInput
                                style={styles.nameInput}
                                value={certName}
                                onChangeText={setCertName}
                                placeholder="Enter Name for Certificate"
                            />
                        </View>

                        {/* Certificate Preview */}
                        <View style={styles.certWrapper} id="printable-achievement">
                            <View style={styles.certBorder}>
                                <View style={styles.certInnerBorder}>
                                    {/* Ornamental Corners */}
                                    <View style={[styles.corner, styles.topLeft]}><Text style={styles.ornament}>❧</Text></View>
                                    <View style={[styles.corner, styles.topRight]}><Text style={styles.ornament}>❧</Text></View>
                                    <View style={[styles.corner, styles.bottomLeft]}><Text style={styles.ornament}>❧</Text></View>
                                    <View style={[styles.corner, styles.bottomRight]}><Text style={styles.ornament}>❧</Text></View>

                                    {/* Logo Section */}
                                    <View style={styles.logoBox}>
                                        <View style={styles.logoCircle}>
                                            <Text style={{ fontSize: 40 }}>🤲</Text>
                                            <View style={styles.bowlIcon}>
                                                <Text style={{ fontSize: 20 }}>🍲</Text>
                                            </View>
                                        </View>
                                        <Text style={styles.logoTitle}>Unified Meals</Text>
                                        <Text style={styles.logoSubtext}>Food, when it's needed most.</Text>
                                    </View>

                                    {/* Main Content */}
                                    <View style={styles.header}>
                                        <Text style={styles.certMainTitle}>CERTIFICATE OF APPRECIATION</Text>
                                        <View style={styles.ornamentalLine}>
                                            <View style={styles.linePart} />
                                            <Text style={styles.certSubtitle}>This is to proudly certify that</Text>
                                            <View style={styles.linePart} />
                                        </View>
                                    </View>

                                    <View style={styles.recipientNameBox}>
                                        <Text style={styles.recipientName}>{certName}</Text>
                                        <View style={styles.nameLine} />
                                    </View>

                                    <View style={styles.bodyContent}>
                                        <Text style={styles.recognitionText}>
                                            has been awarded this certificate in recognition of their valuable contribution, dedication, and support towards the mission of Unified Meals in reducing food waste and ensuring food reaches those in need.
                                        </Text>
                                        <Text style={styles.impactMessage}>
                                            Your efforts have made a meaningful impact and helped bring nourishment, care, and hope to the community.
                                        </Text>
                                    </View>

                                    {/* Signatures & Date */}
                                    <View style={styles.footerRow}>
                                        <View style={styles.footerCol}>
                                            <Text style={styles.footerData}>{today}</Text>
                                            <View style={styles.footerLine} />
                                            <Text style={styles.footerLabel}>Awarded on:</Text>
                                        </View>

                                        <View style={styles.footerCol}>
                                            <Text style={styles.signatureText}>NFRP Official</Text>
                                            <View style={styles.footerLine} />
                                            <Text style={styles.footerLabel}>Authorized Signature</Text>
                                        </View>

                                        <View style={styles.footerCol}>
                                            <Text style={styles.signatureText}>Unified Meals Team</Text>
                                            <View style={styles.footerLine} />
                                            <Text style={styles.footerLabel}>Program Coordinator</Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        </View>

                        <TouchableOpacity style={styles.downloadButton} onPress={handleDownload}>
                            <Text style={styles.downloadButtonText}>💾 DOWNLOAD CERTIFICATE</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modal: {
        backgroundColor: '#fff',
        width: '100%',
        maxWidth: 850,
        height: '95%',
        borderRadius: 8,
        overflow: 'hidden',
    },
    closeIcon: {
        position: 'absolute',
        top: 20,
        right: 20,
        zIndex: 10,
        backgroundColor: '#f1f1f1',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeIconText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    scrollContent: {
        paddingVertical: 40,
        paddingHorizontal: 20,
        alignItems: 'center',
    },
    customArea: {
        width: '100%',
        maxWidth: 500,
        marginBottom: 30,
        backgroundColor: '#F8F9FA',
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#eee',
    },
    customLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#444',
        marginBottom: 10,
        textAlign: 'center',
    },
    nameInput: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 15,
        paddingVertical: 10,
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
        color: theme.colors.primary,
    },
    certWrapper: {
        width: '100%',
        backgroundColor: '#fff',
        padding: 10,
        ...Platform.select({
            web: { boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }
        })
    },
    certBorder: {
        borderWidth: 2,
        borderColor: '#BC9450',
        padding: 6,
    },
    certInnerBorder: {
        borderWidth: 1,
        borderColor: '#BC9450',
        padding: 60,
        backgroundColor: '#FCFAF7',
        alignItems: 'center',
        minHeight: 800,
    },
    corner: {
        position: 'absolute',
        width: 40,
        height: 40,
    },
    topLeft: { top: 10, left: 10 },
    topRight: { top: 10, right: 10, transform: [{ rotate: '90deg' }] },
    bottomLeft: { bottom: 10, left: 10, transform: [{ rotate: '270deg' }] },
    bottomRight: { bottom: 10, right: 10, transform: [{ rotate: '180deg' }] },
    ornament: {
        fontSize: 24,
        color: '#BC9450',
    },
    logoBox: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logoCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#fff',
        borderWidth: 4,
        borderColor: '#3B82F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        position: 'relative',
    },
    bowlIcon: {
        position: 'absolute',
        top: '45%',
        alignItems: 'center',
    },
    logoTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#2C5282',
        letterSpacing: 1,
    },
    logoSubtext: {
        fontSize: 14,
        color: '#666',
        fontStyle: 'italic',
        marginTop: 4,
    },
    header: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 40,
    },
    certMainTitle: {
        fontSize: 34,
        fontWeight: 'bold',
        color: '#2A4365',
        textAlign: 'center',
        letterSpacing: 2,
    },
    ornamentalLine: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginVertical: 15,
        gap: 15,
    },
    linePart: {
        flex: 1,
        height: 1,
        backgroundColor: '#BC9450',
    },
    certSubtitle: {
        fontSize: 16,
        color: '#555',
        fontStyle: 'italic',
    },
    recipientNameBox: {
        width: '100%',
        alignItems: 'center',
        marginVertical: 30,
    },
    recipientName: {
        fontSize: 48,
        fontWeight: 'bold',
        fontFamily: Platform.OS === 'web' ? 'Georgia, serif' : 'serif',
        color: '#1A202C',
        textAlign: 'center',
    },
    nameLine: {
        width: '80%',
        height: 1,
        backgroundColor: '#BC9450',
        marginTop: 10,
    },
    bodyContent: {
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    recognitionText: {
        fontSize: 16,
        color: '#444',
        textAlign: 'center',
        lineHeight: 28,
        marginBottom: 20,
    },
    impactMessage: {
        fontSize: 15,
        color: '#2D3748',
        fontStyle: 'italic',
        textAlign: 'center',
        lineHeight: 24,
    },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginTop: 80,
    },
    footerCol: {
        alignItems: 'center',
        width: '30%',
    },
    footerData: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
    },
    signatureText: {
        fontSize: 18,
        fontFamily: Platform.OS === 'web' ? 'cursive' : 'serif',
        color: '#2C5282',
        marginBottom: 5,
    },
    footerLine: {
        width: '100%',
        height: 1,
        backgroundColor: '#BC9450',
        marginBottom: 8,
    },
    footerLabel: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#888',
        textTransform: 'uppercase',
    },
    downloadButton: {
        backgroundColor: theme.colors.secondary,
        paddingHorizontal: 40,
        paddingVertical: 18,
        borderRadius: 8,
        marginTop: 50,
        ...theme.shadows.button,
    },
    downloadButtonText: {
        color: '#fff',
        fontWeight: '900',
        fontSize: 16,
        letterSpacing: 2,
    }
});

export default AchievementCertificateModal;
