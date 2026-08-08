import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ScrollView,
  RefreshControl,
} from "react-native";
import {
  FAB,
  Text,
  TextInput,
  Button,
  Card,
  IconButton,
  List,
  SegmentedButtons,
} from "react-native-paper";
import { supabase } from "../lib/supabase";
import ScreenTemplate from "../components/ScreenTemplate";
import {
  DatePickerModal,
  es,
  registerTranslation,
} from "react-native-paper-dates";

registerTranslation("es", es);

import { useTranslation } from "react-i18next";
import { scheduleTripNotifications } from "../utils/notifications";
import { formatLocalDate } from "../utils/tripHelpers";

export default function TripsScreen({ route, navigation }) {
  const userEmail = route.params?.email || "Viajero";
  const { t, i18n } = useTranslation();

  const [visible, setVisible] = useState(false);
  const [trips, setTrips] = useState([]);
  const [title, setTitle] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const [range, setRange] = useState({
    startDate: undefined,
    endDate: undefined,
  });
  const [openPicker, setOpenPicker] = useState(false);

  const [men, setMen] = useState(1);
  const [women, setWomen] = useState(0);
  const [children, setChildren] = useState(0);
  const [babies, setBabies] = useState(0);
  const [purpose, setPurpose] = useState("pleasure");

  const [environment, setEnvironment] = useState("city");

  const [transport, setTransport] = useState("avion");
  const [luggage, setLuggage] = useState("cabina");

  const [invitations, setInvitations] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const searchTimeout = useRef(null);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrips();
    setRefreshing(false);
  };

  useEffect(() => {
    if (purpose === "business") {
      setChildren(0);
      setBabies(0);
      if (men + women !== 1) {
        if (women > men) {
          setWomen(1);
          setMen(0);
        } else {
          setMen(1);
          setWomen(0);
        }
      }
    }
  }, [purpose]);

  const handleMenPlus = () => {
    if (purpose === "business") {
      setMen(1);
      setWomen(0);
    } else {
      setMen(men + 1);
    }
  };

  const handleMenMinus = () => {
    if (purpose !== "business") setMen(Math.max(0, men - 1));
  };

  const handleWomenPlus = () => {
    if (purpose === "business") {
      setWomen(1);
      setMen(0);
    } else {
      setWomen(women + 1);
    }
  };

  const handleWomenMinus = () => {
    if (purpose !== "business") setWomen(Math.max(0, women - 1));
  };

  const showDialog = () => setVisible(true);
  const hideDialog = () => {
    setVisible(false);
    setSuggestions([]);
  };

  async function resetState() {
    setTitle("");
    setDescription("");
    setRange({ startDate: undefined, endDate: undefined });
    setMen(1);
    setWomen(0);
    setChildren(0);
    setBabies(0);
    setPurpose("pleasure");
    setEnvironment("city");
    setTransport("avion");
    setLuggage("cabina");
    setVisible(false);
  }

  async function fetchInvitations() {
    const { data } = await supabase
      .from("trip_invitations")
      .select("id, trip_id, host_email, trips ( title )")
      .eq("guest_email", userEmail.toLowerCase())
      .eq("status", "pending");

    if (data) setInvitations(data);
  }

  async function fetchTrips() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) setCurrentUserId(user.id);

    // 1. Mis viajes creados
    const { data: myTrips } = await supabase
      .from("trips")
      .select("*")
      .eq("user_id", user.id);

    // 2. Buscar en qué viajes soy invitado (A PRUEBA DE BALAS)
    const { data: memberData } = await supabase
      .from("trip_members")
      .select("trip_id")
      .eq("user_id", user.id);

    let sharedTrips = [];
    if (memberData && memberData.length > 0) {
      // Extraemos solo los números/IDs de los viajes
      const tripIds = memberData.map((m) => m.trip_id);

      // Buscamos los viajes que coincidan con esos IDs
      const { data: sharedData } = await supabase
        .from("trips")
        .select("*")
        .in("id", tripIds);

      if (sharedData) sharedTrips = sharedData;
    }

    // 3. Juntar todos los viajes
    const allTrips = [...(myTrips || []), ...sharedTrips];

    // 4. Limpiar duplicados (por si acaso hubiera algún cruce raro en BD)
    const uniqueTrips = Array.from(
      new Map(allTrips.map((item) => [item.id, item])).values(),
    );

    // 5. Ordenar por fecha de creación (los más nuevos primero)
    uniqueTrips.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    setTrips(uniqueTrips);
    fetchInvitations();
  }

  async function acceptInvitation(invitation) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // 1. Cambiar estado a aceptado
      const { error: invErr } = await supabase
        .from("trip_invitations")
        .update({ status: "accepted" })
        .eq("id", invitation.id);

      if (invErr)
        throw new Error("Fallo al actualizar invitación: " + invErr.message);

      // 2. Unirse a la tabla de miembros
      const { error: memErr } = await supabase
        .from("trip_members")
        .insert([{ trip_id: invitation.trip_id, user_id: user.id }]);

      if (memErr)
        throw new Error("Fallo al unirse al viaje: " + memErr.message);

      // 3. Refrescar la pantalla
      fetchTrips();
    } catch (error) {
      Alert.alert("Error técnico", error.message);
    }
  }

  async function rejectInvitation(invitationId) {
    await supabase
      .from("trip_invitations")
      .update({ status: "rejected" })
      .eq("id", invitationId);
    fetchInvitations();
  }

  useEffect(() => {
    fetchTrips();

    // 👇 LA ANTENA DE INVITACIONES 👇
    const inviteSubscription = supabase
      .channel("invitations_channel")
      .on(
        "postgres_changes",
        {
          event: "*", // Escuchamos todo (nuevas invitaciones o cambios de estado)
          schema: "public",
          table: "trip_invitations",
        },
        (payload) => {
          console.log("¡Cambio en invitaciones!", payload);
          // Recargamos la pantalla silenciosamente
          fetchTrips();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(inviteSubscription);
    };
  }, []);

  function handleSearchChange(text) {
    setTitle(text);
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }
    if (text.length < 3) {
      setSuggestions([]);
      return;
    }
    searchTimeout.current = setTimeout(() => {
      performSearch(text);
    }, 500);
  }

  async function performSearch(query) {
    setIsSearching(true);
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=${i18n.language.split("-")[0]}`;
      const response = await fetch(url);

      if (!response.ok) throw new Error("Error en la respuesta del servidor");

      const data = await response.json();

      if (data.results) {
        const formattedCities = data.results.map((city) => {
          return city.admin1
            ? `${city.name}, ${city.admin1} (${city.country})`
            : `${city.name} (${city.country})`;
        });
        setSuggestions([...new Set(formattedCities)]);
      } else {
        setSuggestions([]);
      }
    } catch (error) {
      console.log("Error buscando ciudades:", error);
      setSuggestions([]);
    }
    setIsSearching(false);
  }

  async function createTrip() {
    if (title.trim() === "")
      return Alert.alert(t("alerts.warning"), t("alerts.missingTitle"));
    if (!range.startDate || !range.endDate)
      return Alert.alert(
        t("alerts.missingDatesTitle"),
        t("alerts.missingDatesMsg"),
      );
    if (men + women < 1)
      return Alert.alert(
        t("alerts.missingTravelersTitle"),
        t("alerts.missingTravelersMsg"),
      );

    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("trips").insert([
      {
        title: title.trim(),
        description: description.trim(),
        start_date: range.startDate ? formatLocalDate(range.startDate) : null,
        end_date: range.endDate ? formatLocalDate(range.endDate) : null,
        men_count: men,
        women_count: women,
        children_count: children,
        babies_count: babies,
        purpose: purpose,
        environment: environment,
        transport: transport,
        luggage: luggage,
        user_id: user.id,
      },
    ]);

    setLoading(false);

    if (error) {
      Alert.alert(t("alerts.error"), error.message);
    } else {
      try {
        if (range.startDate)
          await scheduleTripNotifications(
            title.trim(),
            range.startDate.toISOString(),
          );
      } catch (notifErr) {
        console.log("No se pudieron programar notificaciones:", notifErr);
      }
      resetState();
      hideDialog();
      fetchTrips();
      Alert.alert(t("alerts.success"), t("alerts.tripCreated"));
    }
  }

  const confirmDeleteTrip = (tripId, tripName) => {
    Alert.alert(
      t("alerts.deleteTripTitle"),
      t("alerts.deleteTripMsg", { tripName: tripName }),
      [
        { text: t("general.cancel", "Cancelar"), style: "cancel" },
        {
          text: t("general.delete", "Borrar"),
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase
              .from("trips")
              .delete()
              .eq("id", tripId);
            if (!error) {
              Alert.alert(t("alerts.success"), t("alerts.tripDeleted"));
              fetchTrips();
            }
          },
        },
      ],
    );
  };

  return (
    <ScreenTemplate
      title={t("tripList.title")}
      subtitle={userEmail}
      backgroundImage={require("../../assets/tripscreen.jpeg")}
    >
      {invitations.length > 0 && (
        <View style={styles.invitesContainer}>
          <Text variant="titleMedium" style={styles.invitesHeader}>
            Tienes {invitations.length}{" "}
            {invitations.length === 1 ? "invitación" : "invitaciones"}
          </Text>
          {invitations.map((inv) => (
            <Card key={inv.id} style={styles.inviteCard}>
              <Card.Title
                title={inv.trips?.title || "Viaje compartido"}
                subtitle={`De: ${inv.host_email}`}
                left={(props) => (
                  <IconButton
                    {...props}
                    icon="email-newsletter"
                    iconColor="#4A148C"
                  />
                )}
              />
              <Card.Actions>
                <Button
                  mode="text"
                  textColor="#FF3B30"
                  onPress={() => rejectInvitation(inv.id)}
                >
                  {t("general.cancel", "Rechazar")}
                </Button>
                <Button
                  mode="contained"
                  buttonColor="#4A148C"
                  onPress={() => acceptInvitation(inv)}
                >
                  {t("tripList.accept", "Aceptar y Unirse")}
                </Button>
              </Card.Actions>
            </Card>
          ))}
        </View>
      )}
      {trips.length === 0 ? (
        <View style={styles.content}>
          <Text variant="bodyLarge" style={styles.emptyText}>
            Aún no tienes ningún viaje guardado.
          </Text>
          <Text variant="bodyMedium" style={styles.emptySubtext}>
            Pulsa el botón de abajo para empezar a hacer la maleta.
          </Text>
        </View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#4A148C"]}
              tintColor="#4A148C"
            />
          }
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              onPress={() =>
                navigation.navigate("TripDetail", {
                  tripId: item.id,
                  tripTitle: item.title,
                  startDate: item.start_date,
                  endDate: item.end_date,
                })
              }
            >
              <Card.Title
                title={item.title}
                subtitle={
                  item.start_date && item.end_date
                    ? `${item.start_date} al ${item.end_date} • ${item.description || ""}`
                    : item.description
                }
                {...(currentUserId && item.user_id !== currentUserId
                  ? {
                      left: (props) => (
                        <IconButton
                          {...props}
                          icon="account-group"
                          iconColor="#4A148C"
                          size={18}
                          style={{ margin: 0, marginRight: -10 }}
                        />
                      ),
                    }
                  : {})}
                right={(props) => (
                  <IconButton
                    {...props}
                    icon="trash-can-outline"
                    iconColor="#FF3B30"
                    onPress={() => confirmDeleteTrip(item.id, item.title)}
                  />
                )}
              />
            </Card>
          )}
        />
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={showDialog}
        label="Nuevo Viaje"
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={visible}
        onRequestClose={hideDialog}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.bottomSheet}>
            {/* 1. INDICADOR DE ARRASTRE VISUAL */}
            <View style={styles.dragHandle} />

            {/* 2. CABECERA FIJA */}
            <View style={styles.modalHeader}>
              <Text variant="titleLarge" style={styles.modalTitle}>
                {t("tripList.newTripTitle", "Preparar nuevo viaje ✈️")}
              </Text>
              <IconButton
                icon="close"
                size={24}
                onPress={hideDialog}
                style={styles.closeButton}
                iconColor="#666"
              />
            </View>

            {/* 3. CONTENIDO CON SCROLL */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              <TextInput
                label={t("tripList.destination", "Destino (Ej. Madrid)")}
                mode="outlined"
                value={title}
                onChangeText={handleSearchChange}
                style={styles.dialogInput}
                right={isSearching ? <TextInput.Icon icon="loading" /> : null}
              />
              {suggestions.length > 0 && (
                <View style={styles.suggestionsContainer}>
                  {suggestions.map((item, index) => (
                    <List.Item
                      key={index}
                      title={item}
                      left={(props) => (
                        <List.Icon {...props} icon="map-marker" />
                      )}
                      onPress={() => {
                        setTitle(item);
                        setSuggestions([]);
                      }}
                      style={styles.suggestionItem}
                    />
                  ))}
                </View>
              )}
              <TextInput
                label={t("tripList.description", "Descripción (Opcional)")}
                mode="outlined"
                value={description}
                onChangeText={setDescription}
                style={styles.dialogInput}
              />

              <Button
                mode="outlined"
                icon="calendar"
                onPress={() => setOpenPicker(true)}
                style={styles.dateButton}
              >
                {range.startDate && range.endDate
                  ? `${range.startDate.toLocaleDateString()} - ${range.endDate.toLocaleDateString()}`
                  : t("tripList.dateSelect", "Seleccionar fechas")}
              </Button>

              <Text variant="titleMedium" style={styles.sectionTitle}>
                {t("tripList.purposeTitle", "Motivo del viaje")}
              </Text>
              <SegmentedButtons
                value={purpose}
                onValueChange={setPurpose}
                buttons={[
                  {
                    value: "business",
                    label: t("tags.business", "Negocios"),
                    icon: "briefcase",
                  },
                  {
                    value: "pleasure",
                    label: t("tags.pleasure", "Placer"),
                    icon: "beach",
                  },
                ]}
                style={styles.segmented}
              />

              <Text variant="titleMedium" style={styles.sectionTitle}>
                {t("tripList.environmentTitle", "Entorno")}
              </Text>
              <SegmentedButtons
                value={environment}
                onValueChange={setEnvironment}
                buttons={[
                  {
                    value: "city",
                    label: t("tags.city", "Ciudad"),
                    icon: "city",
                  },
                  {
                    value: "beach",
                    label: t("tags.beach", "Playa"),
                    icon: "beach",
                  },
                  {
                    value: "mountain",
                    label: t("tags.mountain", "Montaña"),
                    icon: "terrain",
                  },
                ]}
                style={styles.segmented}
              />

              <Text variant="titleMedium" style={styles.sectionTitle}>
                {t("tripList.transportTitle", "Transporte")}
              </Text>
              <SegmentedButtons
                value={transport}
                onValueChange={setTransport}
                buttons={[
                  {
                    value: "avion",
                    label: t("tags.plane", "Avión"),
                    icon: "airplane",
                  },
                  {
                    value: "tren",
                    label: t("tags.train", "Tren"),
                    icon: "train",
                  },
                  {
                    value: "coche",
                    label: t("tags.car", "Coche"),
                    icon: "car",
                  },
                ]}
                style={styles.segmented}
              />

              <Text variant="titleMedium" style={styles.sectionTitle}>
                {t("tripList.luggageTitle", "Tipo de Equipaje")}
              </Text>
              <SegmentedButtons
                value={luggage}
                onValueChange={setLuggage}
                buttons={[
                  {
                    value: "mochila",
                    label: t("tags.backpack", "Mochila"),
                    icon: "bag-personal",
                  },
                  {
                    value: "cabina",
                    label: t("tags.cabinLuggage", "Cabina"),
                    icon: "bag-carry-on",
                  },
                  {
                    value: "facturada",
                    label: t("tags.checkedLuggage", "Facturada"),
                    icon: "bag-suitcase",
                  },
                ]}
                style={styles.segmented}
              />

              <Text variant="titleMedium" style={styles.sectionTitle}>
                {t("tripList.whoIsGoing", "¿Quién viaja?")}
              </Text>
              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>
                  {t("tags.men", "Hombres")}
                </Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={handleMenMinus}
                    disabled={purpose === "business"}
                  />
                  <Text style={styles.counterNumber}>{men}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={handleMenPlus}
                    disabled={purpose === "business" && men === 1}
                  />
                </View>
              </View>

              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>
                  {t("tags.women", "Mujeres")}
                </Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={handleWomenMinus}
                    disabled={purpose === "business"}
                  />
                  <Text style={styles.counterNumber}>{women}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={handleWomenPlus}
                    disabled={purpose === "business" && women === 1}
                  />
                </View>
              </View>

              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>
                  {t("tags.kids", "Niños (+2 años)")}
                </Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={() => setChildren(Math.max(0, children - 1))}
                    disabled={purpose === "business"}
                  />
                  <Text style={styles.counterNumber}>{children}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={() => setChildren(children + 1)}
                    disabled={purpose === "business"}
                  />
                </View>
              </View>

              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>{t("babies", "Bebés")}</Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={() => setBabies(Math.max(0, babies - 1))}
                    disabled={purpose === "business"}
                  />
                  <Text style={styles.counterNumber}>{babies}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={() => setBabies(babies + 1)}
                    disabled={purpose === "business"}
                  />
                </View>
              </View>

              <View style={styles.modalButtons}>
                <Button
                  mode="contained"
                  onPress={createTrip}
                  loading={loading}
                  disabled={loading}
                  style={styles.flexButton}
                >
                  {t("general.save", "Guardar Viaje")}
                </Button>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
        <DatePickerModal
          locale="es"
          mode="range"
          visible={openPicker}
          onDismiss={() => setOpenPicker(false)}
          startDate={range.startDate}
          endDate={range.endDate}
          onConfirm={(params) => {
            setOpenPicker(false);
            setRange({ startDate: params.startDate, endDate: params.endDate });
          }}
        />
      </Modal>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  header: { backgroundColor: "white" },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: { color: "#333", fontWeight: "bold", marginBottom: 8 },
  emptySubtext: { color: "#666", textAlign: "center" },
  fab: { position: "absolute", margin: 16, right: 0, bottom: 20 },

  // -- ESTILOS ACTUALIZADOS DEL MODAL --
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  bottomSheet: {
    backgroundColor: "white",
    paddingHorizontal: 24, // Ajustado para dar margen a los lados
    paddingBottom: Platform.OS === "ios" ? 40 : 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "88%", // <-- CLAVE: Limita la altura para que no ocupe toda la pantalla
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  dragHandle: {
    width: 40,
    height: 5,
    backgroundColor: "#ddd",
    borderRadius: 10,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  modalTitle: {
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  closeButton: {
    margin: 0,
  },
  scrollContent: {
    paddingBottom: 20, // Espacio al final del scroll
  },
  // -------------------------------------

  dialogInput: { marginBottom: 15, backgroundColor: "white" },
  modalButtons: { flexDirection: "row", marginTop: 20, gap: 10 },
  flexButton: { flex: 1 },
  listContainer: { padding: 16, paddingBottom: 80 },
  card: { marginBottom: 12, backgroundColor: "white" },
  dateButton: { marginBottom: 20, borderColor: "#ccc" },
  sectionTitle: { fontWeight: "bold", marginBottom: 10, marginTop: 10 },
  counterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  counterLabel: { fontSize: 16, color: "#333" },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    borderRadius: 20,
  },
  counterNumber: {
    width: 20,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "bold",
  },
  suggestionsContainer: {
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 15,
    marginTop: -10,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  suggestionItem: {
    paddingVertical: 0,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  segmented: { marginBottom: 15 },
  invitesContainer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    marginBottom: 5,
  },
  invitesHeader: {
    fontWeight: "bold",
    color: "#4A148C",
    marginBottom: 8,
  },
  inviteCard: {
    backgroundColor: "#F3E5F5",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E1BEE7",
  },
});
