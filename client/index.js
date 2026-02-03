import { AppRegistry } from 'react-native';
import App from './src/App';
import { name as appName } from './package.json';

// Ensure the app name exists in package.json or default to 'newfood'
const appNameFixed = appName || 'newfood';

AppRegistry.registerComponent(appNameFixed, () => App);
