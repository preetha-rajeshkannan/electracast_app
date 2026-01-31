import { Platform } from 'react-native';

/**
 * 💡 FINDING YOUR LAN IP (For Physical Device Testing):
 * 1. Windows: Run 'ipconfig' in CMD. Look for 'IPv4 Address' (e.g., 192.168.1.5).
 * 2. Mac/Linux: Run 'ifconfig'. Look for 'inet' in 'en0' or 'wlan0'.
 * 
 * Replace 'https://electraconnect.app' below with 'http://YOUR_IP:5000' during active development.
 */
const API_BASE_URL = Platform.OS === 'android'
    ? 'https://electraconnect.app'
    : 'http://localhost:5000';

export { API_BASE_URL };