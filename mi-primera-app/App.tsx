import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { View, Text, StyleSheet, StatusBar, ActivityIndicator, TouchableOpacity } from 'react-native';
import LoginScreen from './src/components/LoginScreen';
import RegisterScreen from './src/components/RegisterScreen';
import Toast from 'react-native-toast-message'; // 1. Importar Toast
import ForgotPasswordScreen from './src/components/ForgotPasswordScreen';
import ResetPasswordScreen from './src/components/ResetPasswordScreen'; // Importar la nueva pantalla
import TaskScreen from './src/components/TaskScreen';
import { getData } from './utils/storage';

// Tipo de usuario
export type User = {
  email: string;
  password?: string;
};

// Tipado de navegación
export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { email: string }; // Añadir la nueva pantalla y sus parámetros
  TaskScreen: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getData<User>('currentUser');
      setUser(currentUser);
      setLoading(false);
    };
    loadUser();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C63FF" />
        <Text style={styles.loadingText}>Cargando MindNote.EDU...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor="#A855F7" />
      <Stack.Navigator
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: '#A855F7' },
          headerTintColor: '#fff',
          headerTitleAlign: 'center',
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 20,
          },
          contentStyle: { backgroundColor: '#F8F9FC' },
        }}
      >
        {user ? (
          <Stack.Screen
            name="TaskScreen"
            options={{ title: 'Mis Tareas 🧠' }}
          >
            {(props) => <TaskScreen {...props} setUser={setUser} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen
              name="Login"
              options={({ navigation }) => ({
                title: 'MindNote.EDU',
                headerRight: () => (
                  <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                    <Text style={styles.headerButtonText}>Registrarse</Text>
                  </TouchableOpacity>
                ),
              })}
            >
              {(props) => <LoginScreen {...props} setUser={setUser} />}
            </Stack.Screen>
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={({ navigation }) => ({
                title: 'Crear Cuenta',
                headerRight: () => (
                  <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                    <Text style={styles.headerButtonText}>Iniciar Sesión</Text>
                  </TouchableOpacity>
                ),
              })}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{ title: 'Recuperar Contraseña' }}
            />
            <Stack.Screen
              name="ResetPassword"
              component={ResetPasswordScreen}
              options={{ title: 'Nueva Contraseña' }}
            />
          </>
        )}
      </Stack.Navigator>
      <Toast />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FC',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  headerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 5,
  },
});
