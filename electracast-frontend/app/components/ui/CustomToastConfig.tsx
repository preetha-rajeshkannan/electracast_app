import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BaseToast, ErrorToast, ToastConfig } from 'react-native-toast-message';

const styles = StyleSheet.create({
    container: {
        height: 60,
        width: '90%',
        backgroundColor: '#121212',
        borderLeftWidth: 5,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        marginVertical: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 8,
    },
    content: {
        paddingHorizontal: 12,
    },
    text1: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
        fontFamily: 'Outfit-Bold',
    },
    text2: {
        color: '#AAAAAA',
        fontSize: 12,
        fontWeight: '500',
        marginTop: 2,
        fontFamily: 'Outfit-Regular',
    },
});

export const toastConfig: ToastConfig = {
    success: (props) => (
        <BaseToast
            {...props}
            style={[styles.container, { borderLeftColor: '#dded61' }]}
            contentContainerStyle={styles.content}
            text1Style={styles.text1}
            text2Style={styles.text2}
        />
    ),
    error: (props) => (
        <ErrorToast
            {...props}
            style={[styles.container, { borderLeftColor: '#FF4D4D' }]}
            contentContainerStyle={styles.content}
            text1Style={styles.text1}
            text2Style={styles.text2}
        />
    ),
    info: (props) => (
        <BaseToast
            {...props}
            style={[styles.container, { borderLeftColor: '#00E5FF' }]}
            contentContainerStyle={styles.content}
            text1Style={styles.text1}
            text2Style={styles.text2}
        />
    ),
};
