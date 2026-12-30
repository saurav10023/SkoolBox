// src/navigation/RootNavigator.jsx
// Bottom tabs (Home, Products, Orders, Contact, and Admin for admins)
// wrapped inside the root stack for cart, checkout, auth, and detail screens.

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '@/context/AuthContext';
import BottomTabBar from '@/components/BottomTabBar';
import Navbar from '@/components/Navbar';
import SplashLoader from '@/components/SplashLoader';
import LoginScreen from '@/screens/LoginScreen';
import RegisterScreen from '@/screens/RegisterScreen';
import HomeScreen from '@/screens/HomeScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import CartScreen from '@/screens/CartScreen';
import ProductViewScreen from '@/screens/ProductViewScreen';
import ForgotPasswordScreen from '@/screens/ForgotPasswordScreen';
import CheckoutScreen from '@/screens/CheckoutScreen';
import OrderDetailScreen from '@/screens/OrderDetailScreen';
import CatalogScreen from '@/screens/CatalogScreen';
import ContactScreen from '@/screens/ContactScreen';
import LegalScreen from '@/screens/LegalScreen';
import AdminScreen from '@/screens/AdminScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const renderNavbar = props => <Navbar {...props} />;
const renderTabBar = props => <BottomTabBar {...props} />;

function MainTabs() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <Tab.Navigator
      initialRouteName="Home"
      tabBar={renderTabBar}
      screenOptions={{
        header: renderNavbar,
        animation: 'shift',
        lazy: true,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Catalog" component={CatalogScreen} />
      <Tab.Screen
        name="Orders"
        component={ProfileScreen}
        initialParams={{ focusOrders: true }}
      />
      <Tab.Screen name="Contact" component={ContactScreen} />
      {isAdmin && (
        <Tab.Screen
          name="Admin"
          component={AdminScreen}
          options={{ headerShown: false }}
        />
      )}
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { loading } = useAuth();

  if (loading) {
    return <SplashLoader />;
  }

  return (
    <Stack.Navigator initialRouteName="MainTabs">
      <Stack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{ headerShown: false }}
      />

      {/* Secondary screens that keep the Navbar header */}
      <Stack.Group
        screenOptions={{
          header: renderNavbar,
          animation: 'fade',
        }}
      >
        <Stack.Screen name="Cart" component={CartScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="ProductDetail" component={ProductViewScreen} />
      </Stack.Group>

      {/* Auth, checkout, order detail, and legal screens */}
      <Stack.Group>
        <Stack.Screen name="Login" component={LoginScreen} options={{ presentation: 'modal', title: 'Login' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create account' }} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'Reset password' }} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Checkout' }} />
        <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Order' }} />
        <Stack.Screen name="Legal" component={LegalScreen} options={{ title: 'Legal & Privacy' }} />
      </Stack.Group>
    </Stack.Navigator>
  );
}
