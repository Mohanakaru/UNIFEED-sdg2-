// Centralized In-Memory Database for Demo
// This persists data as long as the server is running.

const users = {
    'donor_1': {
        id: 'donor_1',
        role: 'DONOR',
        name: 'John Doe',
        credits: 0,
        badges: [],
        history: [],
        total_donations: 0
    },
    'volunteer_1': {
        id: 'volunteer_1',
        role: 'VOLUNTEER',
        name: 'Jane Smith',
        credits: 0,
        badges: [],
        history: [],
        total_deliveries: 0,
        total_pickups: 0
    },
    'receiver_1': {
        id: 'receiver_1',
        role: 'RECEIVER',
        name: 'Sunshine Home',
        credits: 0,
        badges: [],
        history: [],
        total_requests: 0
    }
};

const donations = [];

const requests = [];

module.exports = {
    users,
    donations,
    requests
};
