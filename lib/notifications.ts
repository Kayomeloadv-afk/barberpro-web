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
  reminderTimes: [1440, 60], // 24 hours (1440 min) and 1 hour (60 min) before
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

  // Formatar data no formato DD/MM/AAAA
  const [year, month, day] = appointment.date.split('-');
  const formattedDate = `${day}/${month}/${year}`;

  for (const minutesBefore of settings.reminderTimes) {
    const triggerDate = new Date(appointmentDateTime.getTime() - minutesBefore * 60 * 1000);

    // Only schedule if the trigger time is in the future
    if (triggerDate > new Date()) {
      let title: string;
      let body: string;

      if (minutesBefore >= 1440) {
        // 24 horas antes
        title = '📅 Lembrete: Amanhã tem agendamento!';
        body = `Olá ${clientName}! Seu ${serviceName} com ${barberName} é amanhã às ${appointment.time}. Não esqueça!`;
      } else if (minutesBefore >= 60) {
        // 1 hora antes
        title = '⏰ Seu horário está chegando!';
        body = `${clientName}, seu ${serviceName} com ${barberName} começa em 1 hora (às ${appointment.time}). Te esperamos!`;
      } else {
        // Outros tempos
        const timeText = `${minutesBefore} minutos`;
        title = '⏰ Lembrete de Agendamento';
        body = `${clientName}, seu agendamento com ${barberName} é em ${timeText}. Serviço: ${serviceName}`;
      }

      try {
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            data: {
              appointmentId: appointment.id,
              type: minutesBefore >= 1440 ? 'reminder_24h' : minutesBefore >= 60 ? 'reminder_1h' : 'reminder',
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
        console.log(`Notificação agendada para ${triggerDate.toISOString()} (${minutesBefore} min antes)`);
      } catch (error) {
        console.error('Error scheduling notification:', error);
      }
    }
  }

  // Store notification IDs for this appointment
  await storeNotificationIds(appointment.id, notificationIds);

  return notificationIds;
}

// Enviar notificação de confirmação de agendamento
export async function sendConfirmationNotification(
  clientName: string,
  serviceName: string,
  barberName: string,
  appointmentDate: string,
  appointmentTime: string
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  const settings = await getNotificationSettings();
  if (!settings.enabled) {
    return;
  }

  // Formatar data
  const [year, month, day] = appointmentDate.split('-');
  const formattedDate = `${day}/${month}/${year}`;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '✅ Agendamento Confirmado!',
        body: `${clientName}, seu ${serviceName} com ${barberName} foi confirmado para ${formattedDate} às ${appointmentTime}.`,
        data: { type: 'confirmation' },
        sound: settings.soundEnabled ? 'default' : undefined,
      },
      trigger: null, // Enviar imediatamente
    });
  } catch (error) {
    console.error('Error sending confirmation notification:', error);
  }
}

// Enviar notificação de cancelamento
export async function sendCancellationNotification(
  clientName: string,
  serviceName: string,
  appointmentDate: string,
  appointmentTime: string
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  const settings = await getNotificationSettings();
  if (!settings.enabled) {
    return;
  }

  // Formatar data
  const [year, month, day] = appointmentDate.split('-');
  const formattedDate = `${day}/${month}/${year}`;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '❌ Agendamento Cancelado',
        body: `${clientName}, seu ${serviceName} de ${formattedDate} às ${appointmentTime} foi cancelado.`,
        data: { type: 'cancellation' },
        sound: settings.soundEnabled ? 'default' : undefined,
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Error sending cancellation notification:', error);
  }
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
