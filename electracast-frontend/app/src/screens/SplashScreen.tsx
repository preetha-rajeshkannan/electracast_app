import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { Dimensions, Image, StyleSheet, View } from 'react-native';
import { RootStackParamList } from '../../App';

const { width, height } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

const SplashScreen = () => {
    const navigation = useNavigation<NavigationProp>();

    useEffect(() => {
        // Navigate to Login after 2 seconds
        const timer = setTimeout(() => {
            navigation.replace('Login');
        }, 2000);

        return () => clearTimeout(timer);
    }, [navigation]);

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#0f0f0f', '#1a1a0a', '#2b2b00']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
            />

            {/* Centered Logo */}
            <View style={styles.logoContainer}>
                <Image
                    source={require('../../../assets/images/electracast-logo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
            </View>

            {/* Wave effect at bottom */}
            <Image
                source={require('../../../assets/images/Group.png')}
                style={styles.waveImage}
                resizeMode="contain"
            />
        </View>
    );
};

export default SplashScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f0f0f',
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    logo: {
        width: width * 0.5,
        height: width * 0.5,
    },
    waveImage: {
        position: 'absolute',
        bottom: 20,
        left: 0,
        right: 0,
        height: 150,
        width: '100%',
    },
});
