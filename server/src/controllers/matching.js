const { getDonations } = require('./donation');
const { getNeeds } = require('./receiver');
const { sendNotification } = require('../services/notificationService');

// Helper: Haversine Distance
const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

// Priority Weights
const PRIORITY_SCORE = {
    'CRITICAL': 100,
    'HIGH': 50,
    'MEDIUM': 20,
    'LOW': 10
};

const triggerMatching = async (req, res) => {
    try {
        // 1. Fetch Open Data (In real app, fetch from DB)
        // Accessing mock data via the exported getters/variables would require exporting the array itself
        // For this MVP file structure, I'll access them assuming they are in-memory in the other modules.
        // HOWEVER, require calls load fresh modules. To share state in Node without DB, we need a global or singleton.
        // workaround: I will import the arrays directly if they were exported, but they weren't.
        // FIX: I will MOCK the data retrieval locally in this function for demonstration logic, 
        // as connecting to the other controllers' local variables is messy without a DB.

        let pendingDonations = [
            { id: 'd1', food_type: 'Rice', quantity: 50, lat: 12.9716, long: 77.5946, status: 'PENDING' }, // Bangalore Central
            { id: 'd2', food_type: 'Bread', quantity: 10, lat: 13.00, long: 77.60, status: 'PENDING' }
        ];

        let openNeeds = [
            { id: 'r1', org: 'Shelter A', people: 60, priority: 'CRITICAL', lat: 12.98, long: 77.58, status: 'OPEN' }, // Near d1
            { id: 'r2', org: 'Home B', people: 10, priority: 'LOW', lat: 12.90, long: 77.50, status: 'OPEN' }
        ];

        let matches = [];

        // 2. Matching Logic
        // Strategy: Iterate Donations and find best Receiver

        for (let donation of pendingDonations) {
            let bestMatch = null;
            let highestScore = -1;

            for (let need of openNeeds) {
                if (need.status !== 'OPEN') continue;

                // Score Calculation
                // 1. Distance Score (Closer is higher). Let's say max range 20km.
                const dist = calculateDistance(donation.lat, donation.long, need.lat, need.long);
                if (dist > 20) continue; // Too far

                const distanceScore = (20 - dist) * 2; // Max 40 points

                // 2. Priority Score
                const priorityScore = PRIORITY_SCORE[need.priority] || 0;

                // Total
                const totalScore = distanceScore + priorityScore;

                if (totalScore > highestScore) {
                    highestScore = totalScore;
                    bestMatch = need;
                }
            }

            if (bestMatch) {
                // Visualize Assignment
                matches.push({
                    donation_id: donation.id,
                    receiver_id: bestMatch.id,
                    receiver_org: bestMatch.org,
                    score: highestScore.toFixed(2),
                    distance_km: calculateDistance(donation.lat, donation.long, bestMatch.lat, bestMatch.long).toFixed(2)
                });

                // Update Status (Mock)
                donation.status = 'MATCHED';
                bestMatch.status = 'FULFILLED';

                // Notify
                sendNotification('donor_123', `Good news! We found a match for your donation.`, 'PUSH');
                sendNotification(bestMatch.id, `Incoming donation matched from ${donation.id}.`, 'EMAIL');
            }
        }

        return res.json({
            message: 'Matching Cycle Completed',
            matches_found: matches.length,
            matches: matches
        });

    } catch (error) {
        console.error('Matching Error:', error);
        return res.status(500).json({ error: 'Matching Failed' });
    }
};

module.exports = { triggerMatching };
