import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as NavigationBar from "expo-navigation-bar";
import * as SplashScreenNative from "expo-splash-screen";
import React, { useEffect } from "react";
import { Platform, StatusBar, View } from "react-native";
import 'react-native-gesture-handler';
import Toast from 'react-native-toast-message';
import { toastConfig } from './components/ui/CustomToastConfig';
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AudioProvider } from "./src/context/AudioPlayerContext";
import { NotificationProvider } from "./src/contexts/NotificationContext";
import { UnreadProvider } from "./src/contexts/UnreadContext";
import AccountPrivacyScreen from "./src/screens/AccountPrivacyScreen";
import AIContentGeneratorScreen from "./src/screens/AIContentGeneratorScreen";
import AllNewPodcasts from "./src/screens/AllNewPodcasts";
import AllPodcasters from "./src/screens/AllPodcasters";
import AudiogramCreatorScreen from "./src/screens/AudiogramCreatorScreen";
import AudiogramEditorScreen from "./src/screens/AudiogramEditorScreen";
import AudiogramShareScreen from "./src/screens/AudiogramShareScreen";
import ChatDetailScreen from "./src/screens/ChatDetailScreen";
import CommunityChatScreen from "./src/screens/CommunityChatScreen";
import ConversationsScreen from "./src/screens/ConversationsScreen";
import CreateCommunityScreen from "./src/screens/CreateCommunityScreen";
import CreatePodcastPostScreen from "./src/screens/CreatePodcastPostScreen";
import CreatePostScreen from "./src/screens/CreatePostScreen";
import CreateScreen from "./src/screens/CreateScreen";
import CategoryResultsScreen from "./src/screens/CategoryResultsScreen";
import DiscoverScreen from "./src/screens/DiscoverScreen";
import FollowedPodcastersScreen from "./src/screens/FollowedPodcastersScreen";
import ForgotPasswordScreen from "./src/screens/ForgotPasswordScreen";
import ForgotPasswordVerifyScreen from "./src/screens/ForgotPasswordVerifyScreen";
import LibraryScreen from "./src/screens/LibraryScreen";
import ListenerScreen from "./src/screens/ListenerScreen";
import LoginScreen from "./src/screens/LoginScreen";
import MetadataScreen from "./src/screens/MetadataScreen";
import NewPostScreen from "./src/screens/NewPostScreen";
import NotificationScreen from "./src/screens/NotificationScreen";
import NowPlayingScreen from "./src/screens/NowPlayingScreen";
import PodcastDetailScreen from "./src/screens/PodcastDetailScreen";
import PodcasterProfileScreen from "./src/screens/PodcasterProfileScreen";
import PodcasterPublicProfileScreen from "./src/screens/PodcasterPublicProfileScreen";
import PodcasterScreen from "./src/screens/PodcasterScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import ProfileSetupScreen from "./src/screens/ProfileSetupScreen";
import ResetPasswordScreen from "./src/screens/ResetPasswordScreen";
import RssImportScreen from "./src/screens/RssImportScreen";
import RssParsingScreen from "./src/screens/RssParsingScreen";
import RssReviewScreen from "./src/screens/RssReviewScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import SignupScreen from "./src/screens/SignupScreen";
import SplashScreen from "./src/screens/SplashScreen";
import ThemeScreen from "./src/screens/ThemeScreen";
import UserInformationScreen from "./src/screens/UserInformationScreen";
import VerifyEmailScreen from "./src/screens/VerifyEmailScreen";
import WelcomeScreen from "./src/screens/WelcomeScreen";


export type RootStackParamList = {
  Splash: undefined;
  Signup: undefined;
  Login: undefined;
  Create: undefined;
  AIContentGenerator: undefined;
  AudiogramCreator: undefined;
  AudiogramEditor: {
    podcast: any;
    episode: any;
    videoFormat: "horizontal" | "vertical";
  };
  AudiogramShare: {
    podcast: any;
    episode: any;
    videoFormat: "horizontal" | "vertical";
    waveformStyle: string;
    captionFont?: string;
    captionSize?: string;
  };
  ListenerHome: { openSearch?: boolean };
  PodcasterHome: undefined;
  VerifyEmail: { email: string; isForgotPassword?: boolean };
  Welcome: {
    user: {
      role: "Podcaster" | "Listener";
      profileCompleted: boolean;
      themeCompleted: boolean;
      metadataCompleted: boolean;
    };
    token: string;
  };
  ProfileSetup: undefined;
  ThemeSetup: undefined;
  MetadataSetup: undefined;
  Discover: undefined;
  NowPlaying: undefined;
  Profile: undefined;
  PodcasterProfile: undefined;
  CreatePost: undefined;
  RssImport: undefined;
  RssParsing: { rssUrl: string };
  RssReview: { data: any };
  PodcasterPublicProfile: { userId: number };
  CreatePodcastPost: {
    podcast: any;
    cover: string | null;
    episodes?: any[];
  };
  PodcastDetail: {
    podcastId?: number;
    feedUrl?: string;
    podcastTitle?: string;
    podcastImage?: string;
    podcastAuthor?: string;
  };
  CategoryResults: {
    category: string;
    categoryColor?: string;
  };
  NewPost: undefined;
  UserInformation: undefined;
  ForgotPassword: undefined;
  ForgotPasswordVerify: { email: string };
  ResetPassword: { email: string; code: string };
  AllNewPodcasts: {
    podcasts: any[];
  };
  AllPodcasters: {
    podcasters: any[]; // Use specific type if available
  };
  FollowedPodcasters: undefined;
  Conversations: undefined;
  ChatDetail: {
    conversationId?: string;
    otherUserId: number;
    otherUserName: string;
    otherUserRole: "Podcaster" | "Listener";
  };
  Library: undefined;
  CreateCommunity: undefined;
  CommunityChat: { communityId: number; name: string; isCreator: boolean };
  Notifications: undefined;
  AccountPrivacy: undefined;
  Settings: undefined;
};


const Stack = createNativeStackNavigator<RootStackParamList>();

// Custom dark theme to prevent white flashes
const customDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#000000',
    card: '#000000',
    primary: '#000000',
  },
};

const linking = {
  prefixes: ["electracast://"],
  config: {
    screens: {
      PodcasterProfile: "PodcasterProfile",
      UserInformation: "UserInformation",
    },
  },
};

export default function App() {
  // Hide native splash screen immediately so only custom SplashScreen shows
  useEffect(() => {
    SplashScreenNative.hideAsync();

    // HIDE SYSTEM NAVIGATION BARS (ANDROID/iOS)
    const hideSystemBars = async () => {
      if (Platform.OS === 'android') {
        try {
          // Hide both status bar and navigation bar
          await NavigationBar.setVisibilityAsync("hidden");
          // Ensure it stays hidden even after interaction (swiping will bring it back temporarily)
          await NavigationBar.setBehaviorAsync("inset-touch");
        } catch (e) {
          console.warn("NavigationBar error:", e);
        }
      }
    };

    hideSystemBars();
  }, []);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        <NavigationContainer theme={customDarkTheme} linking={linking}>
          <UnreadProvider>
            <NotificationProvider>
              <AudioProvider>
                <Stack.Navigator
                  initialRouteName="Splash"
                  screenOptions={{
                    headerShown: false,
                    animation: "none",
                    animationTypeForReplace: "push",
                    gestureEnabled: false,
                    freezeOnBlur: true,
                    autoHideHomeIndicator: true,
                    contentStyle: {
                      backgroundColor: "#000",
                    },
                  }}
                >

                  <Stack.Screen name="Splash" component={SplashScreen} />
                  <Stack.Screen name="Signup" component={SignupScreen} />
                  <Stack.Screen name="Login" component={LoginScreen} />
                  <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
                  <Stack.Screen name="Welcome" component={WelcomeScreen} />
                  <Stack.Screen name="Discover" component={DiscoverScreen} />
                  <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
                  <Stack.Screen name="ThemeSetup" component={ThemeScreen} />
                  <Stack.Screen name="MetadataSetup" component={MetadataScreen} />
                  <Stack.Screen name="Create" component={CreateScreen} />
                  <Stack.Screen name="AIContentGenerator" component={AIContentGeneratorScreen} />
                  <Stack.Screen name="AudiogramCreator" component={AudiogramCreatorScreen} />
                  <Stack.Screen name="AudiogramEditor" component={AudiogramEditorScreen} />
                  <Stack.Screen name="AudiogramShare" component={AudiogramShareScreen} />
                  <Stack.Screen name="ListenerHome" component={ListenerScreen} />
                  <Stack.Screen name="PodcasterHome" component={PodcasterScreen} />
                  <Stack.Screen name="NowPlaying" component={NowPlayingScreen} />
                  <Stack.Screen name="Profile" component={ProfileScreen} />
                  <Stack.Screen name="PodcasterProfile" component={PodcasterProfileScreen} />
                  <Stack.Screen name="CreatePost" component={CreatePostScreen} />
                  <Stack.Screen name="RssImport" component={RssImportScreen} />
                  <Stack.Screen name="RssParsing" component={RssParsingScreen} />
                  <Stack.Screen name="RssReview" component={RssReviewScreen} />
                  <Stack.Screen name="PodcastDetail" component={PodcastDetailScreen} />
                  <Stack.Screen name="CategoryResults" component={CategoryResultsScreen} />
                  <Stack.Screen name="CreatePodcastPost" component={CreatePodcastPostScreen} />
                  <Stack.Screen name="NewPost" component={NewPostScreen} />
                  <Stack.Screen name="UserInformation" component={UserInformationScreen} />
                  <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
                  <Stack.Screen name="ForgotPasswordVerify" component={ForgotPasswordVerifyScreen} />
                  <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
                  <Stack.Screen name="AllNewPodcasts" component={AllNewPodcasts} options={{ headerShown: false }} />
                  <Stack.Screen name="AllPodcasters" component={AllPodcasters} options={{ headerShown: false }} />
                  <Stack.Screen
                    name="FollowedPodcasters"
                    component={FollowedPodcastersScreen}
                  />



                  <Stack.Screen name="PodcasterPublicProfile" component={PodcasterPublicProfileScreen} />
                  <Stack.Screen name="Conversations" component={ConversationsScreen} />
                  <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
                  <Stack.Screen name="Library" component={LibraryScreen} />
                  <Stack.Screen name="CreateCommunity" component={CreateCommunityScreen} />
                  <Stack.Screen name="CommunityChat" component={CommunityChatScreen} />
                  <Stack.Screen name="Notifications" component={NotificationScreen} />
                  <Stack.Screen name="AccountPrivacy" component={AccountPrivacyScreen} />
                  <Stack.Screen name="Settings" component={SettingsScreen} />
                </Stack.Navigator>
              </AudioProvider>
            </NotificationProvider>
          </UnreadProvider>
        </NavigationContainer>
        <Toast config={toastConfig} />
      </View>
    </SafeAreaProvider>
  );
}
