
import React, { useEffect, useState, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

import MainTabs from '../../MainTabs'; 
import LoginScreen from '../../screens/LoginScreen';
import RegisterScreen from '../../screens/RegisterScreen';
import TestAttemptScreen from '../../screens/TestAttemptScreen';
import TestAnswersScreen from '../../screens/TestAnswersScreen';
import UploadNoteScreen from '../../screens/UploadNoteScreen';
import UploadTestScreen from '../../screens/UploadTestScreen';
export const navigationRef = React.createRef(); 
const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const [loading, setLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState('Login'); 

  useEffect(() => {
   
    (async () => {
      try {
        const user = await AsyncStorage.getItem('@user');
        if (user) setInitialRoute('MainTabs');
      } catch (e) {
        
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={initialRoute}>
        {/* Auth */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />

        {/* Main app tabs */}
        <Stack.Screen name="MainTabs" component={MainTabs} />

        {/* Screens that appear on top of tabs (accessible from anywhere) */}
        <Stack.Screen name="TestAttempt" component={TestAttemptScreen} />
        <Stack.Screen name="TestAnswers" component={TestAnswersScreen} />
        <Stack.Screen name="UploadNote" component={UploadNoteScreen} />
        <Stack.Screen name="UploadTest" component={UploadTestScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
