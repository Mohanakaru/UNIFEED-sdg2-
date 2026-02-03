import { Platform } from 'react-native';

export const theme = {
    colors: {
        primary: '#003366',      // Midnight Navy (Official)
        secondary: '#138808',    // India Green (Action)
        accent: '#FF9933',       // Saffron (Highlights)
        background: '#F0F2F5',   // Formal Grey-Blue Background
        card: '#FFFFFF',         // White Cards
        text: '#1A1A1A',         // Near Black Text
        subtext: '#4A4A4A',      // Darker Muted Text
        border: '#CED4DA',       // Solid light grey
        success: '#28A745',      // Solid Green
        error: '#DC3545',        // Solid Red
        info: '#007BFF',         // Corporate Blue
        warning: '#FD7E14',      // Solid Orange
        shadow: 'rgba(0,0,0,0.15)'
    },
    levels: {
        1: { name: 'Level I: Contributor', color: '#28A745' },
        2: { name: 'Level II: Service Leader', color: '#007BFF' },
        3: { name: 'Level III: National Guardian', color: '#6610F2' }
    },
    shadows: {
        card: {
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                },
                android: {
                    elevation: 3,
                },
                web: {
                    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.08)',
                }
            })
        },
        button: {
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.2,
                    shadowRadius: 4,
                },
                android: {
                    elevation: 2,
                },
                web: {
                    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
                }
            })
        }
    },
    borderRadius: {
        s: 4,
        m: 6,
        l: 8,
        xl: 12
    },
    spacing: {
        s: 8,
        m: 16,
        l: 24,
        xl: 32
    }
};
