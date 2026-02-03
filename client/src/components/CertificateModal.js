import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { theme } from '../theme';

const CertificateModal = ({ visible, onClose, donationId, user }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (visible && donationId) {
            fetchCertificate();
        }
    }, [visible, donationId]);

    const fetchCertificate = async () => {
        setLoading(true);
        try {
            const baseUrl = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
            const response = await fetch(`${baseUrl}/api/donations/${donationId}/certificate`);
            const json = await response.json();
            setData(json);
        } catch (error) {
            console.error('Cert Fetch Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = () => {
        if (Platform.OS === 'web') {
            window.print(); // Simplest way to "download as PDF" on web without external libs
        } else {
            alert("PDF Download coming soon for mobile!");
        }
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} animationType="slide" transparent={true}>
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    <TouchableOpacity style={styles.closeIcon} onPress={onClose}>
                        <Text style={styles.closeIconText}>✕</Text>
                    </TouchableOpacity>

                    {loading ? (
                        <ActivityIndicator size="large" color={theme.colors.primary} />
                    ) : data ? (
                        <ScrollView contentContainerStyle={styles.scrollContent}>
                            <View style={styles.certificateBody} id="printable-cert">
                                {/* Header Section */}
                                <View style={styles.header}>
                                    <Text style={styles.logoText}>NFRP INDIA</Text>
                                    <View style={styles.divider} />
                                    <Text style={styles.certTitle}>Certificate of Appreciation</Text>
                                </View>

                                {/* Body Section */}
                                <View style={styles.body}>
                                    <Text style={styles.awardTo}>This certificate is proudly presented to</Text>
                                    <Text style={styles.donorName}>{data.donor_name}</Text>

                                    <Text style={styles.thankYou}>
                                        In recognition of your generous contribution towards fighting hunger and supporting the community. Your impact has directly helped those in need.
                                    </Text>

                                    <View style={styles.infoGrid}>
                                        <View style={styles.infoItem}>
                                            <Text style={styles.infoLabel}>Donation ID</Text>
                                            <Text style={styles.infoValue}>{data.donation_id}</Text>
                                        </View>
                                        <View style={styles.infoItem}>
                                            <Text style={styles.infoLabel}>Food Type</Text>
                                            <Text style={styles.infoValue}>{data.food_type}</Text>
                                        </View>
                                        <View style={styles.infoItem}>
                                            <Text style={styles.infoLabel}>Quantity</Text>
                                            <Text style={styles.infoValue}>{data.quantity}</Text>
                                        </View>
                                        <View style={styles.infoItem}>
                                            <Text style={styles.infoLabel}>Date</Text>
                                            <Text style={styles.infoValue}>{new Date(data.donation_date).toLocaleDateString()}</Text>
                                        </View>
                                    </View>

                                    {data.volunteer_name && (
                                        <View style={styles.metaRow}>
                                            <Text style={styles.metaLabel}>Verified by Volunteer:</Text>
                                            <Text style={styles.metaValue}>{data.volunteer_name}</Text>
                                        </View>
                                    )}

                                    {data.organization_name && (
                                        <View style={styles.metaRow}>
                                            <Text style={styles.metaLabel}>Received by:</Text>
                                            <Text style={styles.metaValue}>{data.organization_name}</Text>
                                        </View>
                                    )}
                                </View>

                                {/* Footer Section with QR and Signature */}
                                <View style={styles.footer}>
                                    <View style={styles.signatureCol}>
                                        <Text style={styles.signature}>Authorized Seal</Text>
                                        <View style={styles.sigLine} />
                                        <Text style={styles.sigLabel}>Digital Signature</Text>
                                    </View>

                                    <View style={styles.qrCol}>
                                        <View style={styles.qrMock}>
                                            <Text style={{ fontSize: 8 }}>QR CODE</Text>
                                        </View>
                                        <Text style={styles.certId}>ID: {data.certificate_id}</Text>
                                    </View>
                                </View>
                            </View>

                            <TouchableOpacity style={styles.downloadButton} onPress={handleDownload}>
                                <Text style={styles.downloadButtonText}>💾 DOWNLOAD PDF / PRINT</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    ) : (
                        <Text>Failed to load certificate.</Text>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modal: {
        backgroundColor: '#fff',
        width: '100%',
        maxWidth: 700,
        height: '90%',
        borderRadius: 4,
        overflow: 'hidden',
    },
    closeIcon: {
        position: 'absolute',
        top: 20,
        right: 20,
        zIndex: 10,
        backgroundColor: '#F8F9FA',
        width: 36,
        height: 36,
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#eee',
    },
    closeIconText: {
        fontSize: 16,
        color: '#6C757D',
    },
    scrollContent: {
        padding: 40,
        alignItems: 'center',
    },
    certificateBody: {
        width: '100%',
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: theme.colors.primary,
        padding: 50,
        alignItems: 'center',
        position: 'relative',
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logoText: {
        fontSize: 20,
        fontWeight: '900',
        color: theme.colors.primary,
        letterSpacing: 2,
    },
    divider: {
        width: 150,
        height: 1,
        backgroundColor: theme.colors.accent,
        marginVertical: 15,
    },
    certTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: theme.colors.primary,
        textAlign: 'center',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    body: {
        alignItems: 'center',
        width: '100%',
    },
    awardTo: {
        fontSize: 12,
        color: '#6C757D',
        marginBottom: 12,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    donorName: {
        fontSize: 36,
        fontWeight: '900',
        color: '#1A1A1A',
        marginBottom: 25,
        textAlign: 'center',
    },
    thankYou: {
        fontSize: 14,
        color: '#495057',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 40,
    },
    infoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 30,
        marginBottom: 40,
        width: '100%',
        backgroundColor: '#F8F9FA',
        padding: 20,
        borderWidth: 1,
        borderColor: '#E9ECEF',
    },
    infoItem: {
        alignItems: 'center',
        minWidth: 120,
    },
    infoLabel: {
        fontSize: 9,
        color: '#6C757D',
        textTransform: 'uppercase',
        fontWeight: 'bold',
    },
    infoValue: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#212529',
    },
    metaRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 6,
    },
    metaLabel: {
        fontSize: 12,
        color: '#6C757D',
    },
    metaValue: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#212529',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginTop: 50,
        alignItems: 'flex-end',
    },
    signatureCol: {
        alignItems: 'center',
    },
    signature: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#212529',
        fontStyle: 'italic',
    },
    sigLine: {
        width: 140,
        height: 1,
        backgroundColor: '#CED4DA',
        marginVertical: 8,
    },
    sigLabel: {
        fontSize: 9,
        color: '#6C757D',
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    qrCol: {
        alignItems: 'center',
    },
    qrMock: {
        width: 60,
        height: 60,
        borderWidth: 1,
        borderColor: '#CED4DA',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    certId: {
        fontSize: 8,
        color: '#6C757D',
        fontWeight: 'bold',
    },
    downloadButton: {
        backgroundColor: theme.colors.secondary,
        paddingHorizontal: 40,
        paddingVertical: 18,
        borderRadius: 4,
        marginTop: 30,
        ...theme.shadows.button,
    },
    downloadButtonText: {
        color: '#fff',
        fontWeight: '900',
        letterSpacing: 1.5,
        fontSize: 14,
    }
});

export default CertificateModal;
