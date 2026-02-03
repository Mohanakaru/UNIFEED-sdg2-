const axios = require('axios');

// In production, put this in .env
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY || 'YOUR_API_KEY';

const getRoute = async (req, res) => {
    try {
        const { origin, destination } = req.query; // Format: "lat,long"

        if (!origin || !destination) {
            return res.status(400).json({ error: 'Origin and Destination required' });
        }

        // Helper function for Mock Response
        const returnMockResponse = () => {
            console.log(`[MockMap] Calculating route from ${origin} to ${destination}`);

            const [lat1, lon1] = origin.split(',').map(Number);
            const [lat2, lon2] = destination.split(',').map(Number);

            // Calculate Distance (Haversine)
            const straightDist = getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2);
            const driveDist = (straightDist * 1.4).toFixed(1); // Aesthetics: ~40% more for roads

            // Calculate Duration (Assuming 30 km/h city speed)
            const durationMins = Math.round((driveDist / 30) * 60);

            return res.json({
                status: 'OK',
                mock: true,
                routes: [{
                    overview_polyline: {
                        points: "mock_polyline_string"
                    },
                    legs: [{
                        distance: { text: `${driveDist} km`, value: driveDist * 1000 },
                        duration: { text: `${durationMins} mins`, value: durationMins * 60 }
                    }]
                }]
            });
        };

        // 1. Check for Default/Missing Key -> Mock Mode
        if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY.startsWith('YOUR_')) {
            return returnMockResponse();
        }

        // 2. Call Google Directions API
        const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destination}&key=${GOOGLE_MAPS_API_KEY}`;

        // validateStatus: true ensures we capture 400/403/500 responses without throwing
        const response = await axios.get(url, { validateStatus: () => true });

        // 3. Check for API Errors (Invalid Key, Quota, etc) -> Fallback to Mock
        if (response.status !== 200 || (response.data && response.data.status !== 'OK')) {
            console.warn('Google Maps API Error (Falling back to Mock):', response.data.error_message || response.data.status);
            return returnMockResponse();
        }

        return res.json(response.data);

    } catch (error) {
        console.error('Map Service Error:', error.message);
        // Even on system error, try to return mock if safe
        return res.status(500).json({ error: 'Failed to fetch route' });
    }
};

// Helper: Haversine Distance
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
    var R = 6371; // Radius of the earth in km
    var dLat = deg2rad(lat2 - lat1);
    var dLon = deg2rad(lon2 - lon1);
    var a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2)
        ;
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    var d = R * c; // Distance in km
    return d;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180)
}

module.exports = { getRoute };
