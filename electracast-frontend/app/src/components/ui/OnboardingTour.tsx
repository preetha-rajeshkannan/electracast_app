import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
    Dimensions,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

const { width, height } = Dimensions.get('window');

export type TourStep = {
    targetId: string;
    title: string;
    description: string;
    position: {
        top?: number;
        bottom?: number;
        left?: number;
        right?: number;
        centerX?: boolean;
        centerY?: boolean;
    };
    highlightSize?: {
        width: number;
        height: number;
        borderRadius: number;
    };
};

interface OnboardingTourProps {
    visible: boolean;
    steps: TourStep[];
    onComplete: () => void;
    onSkip: () => void;
}

const OnboardingTour: React.FC<OnboardingTourProps> = ({
    visible,
    steps,
    onComplete,
    onSkip,
}) => {
    const [currentStep, setCurrentStep] = useState(0);

    if (!visible || steps.length === 0) return null;

    const step = steps[currentStep];

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            onComplete();
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>
                {/* Spotlight effect placeholder (using absolute positioning for now) */}
                <View
                    style={[
                        styles.highlight,
                        {
                            width: step.highlightSize?.width || 50,
                            height: step.highlightSize?.height || 50,
                            borderRadius: step.highlightSize?.borderRadius || 25,
                            top: step.position.top,
                            bottom: step.position.bottom,
                            left: step.position.left,
                            right: step.position.right,
                            // Center overrides if provided
                            ...(step.position.centerX ? { left: (width - (step.highlightSize?.width || 50)) / 2 } : {}),
                            ...(step.position.centerY ? { top: (height - (step.highlightSize?.height || 50)) / 2 } : {}),
                        }
                    ]}
                />

                {/* Info Card */}
                <View style={[
                    styles.card,
                    step.position.bottom ? { bottom: (step.position.bottom as number) + 80 } : { top: (step.position.top as number) + 60 }
                ]}>
                    <Text style={styles.title}>{step.title}</Text>
                    <Text style={styles.description}>{step.description}</Text>

                    <View style={styles.buttonRow}>
                        <TouchableOpacity onPress={onSkip} style={styles.skipBtn}>
                            <Text style={styles.skipText}>Skip</Text>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={handleNext}>
                            <LinearGradient
                                colors={['#E6F14A', '#FACC15']}
                                style={styles.nextBtn}
                            >
                                <Text style={styles.nextText}>
                                    {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
                                </Text>
                                <Ionicons name="arrow-forward" size={16} color="#000" style={{ marginLeft: 5 }} />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>

                    {/* Step Indicator */}
                    <View style={styles.indicatorContainer}>
                        {steps.map((_, i) => (
                            <View
                                key={i}
                                style={[styles.indicator, i === currentStep && styles.activeIndicator]}
                            />
                        ))}
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
    },
    highlight: {
        position: 'absolute',
        borderWidth: 2,
        borderColor: '#E6F14A',
        backgroundColor: 'transparent',
        shadowColor: '#E6F14A',
        shadowOpacity: 0.8,
        shadowRadius: 15,
        elevation: 10,
    },
    card: {
        position: 'absolute',
        left: 20,
        right: 20,
        backgroundColor: '#1E1E1E',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    title: {
        color: '#E6F14A',
        fontSize: 20,
        fontWeight: '900',
        marginBottom: 8,
    },
    description: {
        color: '#ccc',
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 20,
    },
    buttonRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    skipBtn: {
        padding: 10,
    },
    skipText: {
        color: '#666',
        fontSize: 14,
        fontWeight: '600',
    },
    nextBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 25,
    },
    nextText: {
        color: '#000',
        fontSize: 14,
        fontWeight: '800',
    },
    indicatorContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 20,
    },
    indicator: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#333',
        marginHorizontal: 4,
    },
    activeIndicator: {
        backgroundColor: '#E6F14A',
        width: 15,
    }
});

export default OnboardingTour;
