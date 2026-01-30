import { Platform } from 'react-native';

const API_BASE_URL = Platform.OS === 'android'
    ? 'http://192.168.1.9:5000' // LAN IP for Physical Device
    : 'http://localhost:5000';

export { API_BASE_URL };