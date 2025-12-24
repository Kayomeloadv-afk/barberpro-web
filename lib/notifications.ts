import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appointment } from '@/types';

const NOTIFICATION_SETTINGS_KEY = '@barberpro_notification_settings';

export interface NotificationSettings {
  enabled: boolean;
  reminderTimes: number[]; // minutes before appointment
  soundEnabled: boolean;
}

const defaultSettings: NotificationSettings = {
  enabled: true,
  reminderTimes: [60, 15], // 1 hour and 15 minutes before
  soundEnabled: true,
};

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Request notification permissions
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Notification permissions not granted');
    return false;
  }

  // Configure Android channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('appointments', {
      name: 'Agendamentos',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1E3A5F',
      sound: 'default',
    });
  }

  return true;
}

// Get notification settings
export async function getNotificationSettings(): Promise<NotificationSettings> {
  try {
    const json = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    if (json) {
      return { ...defaultSettings, ...JSON.parse(json) };
    }
  } catch (error) {
    console.error('Error loading notification settings:', error);
  }
  return defaultSettings;
}

// Save notification settings
export async function saveNotificationSettings(settings: NotificationSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving notification settings:', error);
  }
}

// Schedule notification for an appointment
export async function scheduleAppointmentNotification(
  appointment: Appointment,
  clientName: string,
  barberName: string,
  serviceName: string
): Promise<string[]> {
  if (Platform.OS === 'web') {
    return [];
  }

  const settings = await getNotificationSettings();
  if (!settings.enabled) {
    return [];
  }

  const notificationIds: string[] = [];
  const appointmentDateTime = new Date(`${appointment.date}T${appointment.time}:00`);

  for (const minutesBefore of settings.reminderTimes) {
    const triggerDate = new Date(appointmentDateTime.getTime() - minutesBefore * 60 * 1000);

    // Only schedule if the trigger time is in the future
    if (triggerDate > new Date()) {
      const timeText = minutesBefore >= 60 
        ? `${Math.floor(minutesBefore / 60)} hora${minutesBefore >= 120 ? 's' : ''}`
        : `${minutesBefore} minutos`;

      try {
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: '⏰ Lembrete de Agendamento',
            body: `${clientName} tem agendamento com ${barberName} em ${timeText}.\nServiço: ${serviceName}`,
            data: {
              appointmentId: appointment.id,
              type: 'appointment_reminder',
            },
            sound: settings.soundEnabled ? 'default' : undefined,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: Platform.OS === 'android' ? 'appointments' : undefined,
          },
        });
        notificationIds.push(id);
      } catch (error) {
        console.error('Error scheduling notification:', error);
      }
    }
  }

  // Store notification IDs for this appointment
  await storeNotificationIds(appointment.id, notificationIds);

  return notificationIds;
}

// Cancel notifications for an appointment
export async function cancelAppointmentNotifications(appointmentId: string): Promise<void> {
  const notificationIds = await getNotificationIds(appointmentId);
  
  for (const id of notificationIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }

  await removeNotificationIds(appointmentId);
}

// Store notification IDs for an appointment
async function storeNotificationIds(appointmentId: string, ids: string[]): Promise<void> {
  try {
    const key = `@barberpro_notifications_${appointmentId}`;
    await AsyncStorage.setItem(key, JSON.stringify(ids));
  } catch (error) {
    console.error('Error storing notification IDs:', error);
  }
}

// Get notification IDs for an appointment
async function getNotificationIds(appointmentId: string): Promise<string[]> {
  try {
    const key = `@barberpro_notifications_${appointmentId}`;
    const json = await AsyncStorage.getItem(key);
    if (json) {
      return JSON.parse(json);
    }
  } catch (error) {
    console.error('Error getting notification IDs:', error);
  }
  return [];
}

// Remove notification IDs for an appointment
async function removeNotificationIds(appointmentId: string): Promise<void> {
  try {
    const key = `@barberpro_notifications_${appointmentId}`;
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error('Error removing notification IDs:', error);
  }
}

// Send immediate notification (for testing)
export async function sendTestNotification(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🔔 Teste de Notificação',
      body: 'As notificações estão funcionando corretamente!',
      data: { type: 'test' },
    },
    trigger: null, // Send immediately
  });
}

// Get all scheduled notifications
export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
  if (Platform.OS === 'web') {
    return [];
  }
  return await Notifications.getAllScheduledNotificationsAsync();
}

// Cancel all notifications
export async function cancelAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
}
