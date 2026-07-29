import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import i18n from "../i18n";

// 1. Configuramos cómo se comportan las notificaciones si la app está abierta
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, // <- CORREGIDO EL WARNING
    shouldShowList: true, // <- CORREGIDO EL WARNING
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// 2. Crear un canal obligatorio para Android 8+
if (Platform.OS === "android") {
  Notifications.setNotificationChannelAsync("default", {
    name: "default",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
  });
}

// 3. Función para pedir permiso
export async function requestNotificationPermissions() {
  if (!Device.isDevice) return false;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
}

// 4. Función estrella: Programa las alarmas
export async function scheduleTripNotifications(tripTitle, startDateStr) {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return;

  const tripStart = new Date(startDateStr);
  const today = new Date();

  const alerts = [
    {
      daysBefore: 7,
      title: i18n.t("notifications.weekBeforeTitle"),
      body: i18n.t("notifications.weekBeforeBody", { tripTitle }),
    },
    {
      daysBefore: 3,
      title: i18n.t("notifications.threeDaysBeforeTitle"),
      body: i18n.t("notifications.threeDaysBeforeBody", { tripTitle }),
    },
    {
      daysBefore: 1,
      title: i18n.t("notifications.dayBeforeTitle"),
      body: i18n.t("notifications.dayBeforeBody", { tripTitle }),
    },
  ];

  console.log(alerts);
  for (const alert of alerts) {
    const notifDate = new Date(tripStart);
    notifDate.setDate(notifDate.getDate() - alert.daysBefore);
    notifDate.setHours(10, 0, 0, 0); // Queremos que suene a las 10:00 AM

    if (notifDate > today) {
      // FORMATO STRICTO DE EXPO PARA FECHAS CON CANAL
      await Notifications.scheduleNotificationAsync({
        content: {
          title: alert.title,
          body: alert.body,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: notifDate, // Le pasamos la fecha real directamente
        },
      });
      console.log(
        `🔔 Alarma programada para ${alert.daysBefore} días antes:`,
        notifDate.toLocaleString(),
      );
    } else if (alert.daysBefore === 1 && tripStart > today) {
      console.log("ESTOY AQUI");
      // PLAN B: El viaje es mañana pero ya han pasado las 10:00 AM de hoy.
      await Notifications.scheduleNotificationAsync({
        content: {
          title: alert.title,
          body: alert.body,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 10,
          channelId: "default",
        },
      });
      console.log(`🔔 Alarma tardía de 'Mañana' programada en 10 segundos.`);
    }
  }
}
