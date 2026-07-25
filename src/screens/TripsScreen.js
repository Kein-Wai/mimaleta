import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ScrollView,
} from "react-native";
import {
  FAB,
  Text,
  TextInput,
  Button,
  Card,
  IconButton,
  List,
} from "react-native-paper";
import { supabase } from "../lib/supabase";
import ScreenTemplate from "../components/ScreenTemplate";
import {
  DatePickerModal,
  es,
  registerTranslation,
} from "react-native-paper-dates";

registerTranslation("es", es);
export default function TripsScreen({ route, navigation }) {
  const userEmail = route.params?.email || "Viajero";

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
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const [men, setMen] = useState(1);
  const [women, setWomen] = useState(0);
  const [children, setChildren] = useState(0);
  const [babies, setBabies] = useState(0);

  const showDialog = () => setVisible(true);
  const hideDialog = () => {
    setVisible(false);
    setTitle("");
    setDescription("");
    setSuggestions([]);
  };

  async function fetchTrips() {
    const { data, error } = await supabase
      .from("trips")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      Alert.alert("Error al cargar", error.message);
    } else {
      setTrips(data);
    }
  }

  useEffect(() => {
    fetchTrips();
  }, []);

  async function searchCities(text) {
    setTitle(text);

    if (text.length < 3) {
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(text)}&format=json&addressdetails=1&limit=5`,
      );
      const data = await response.json();

      const formattedCities = data.map((item) => {
        const cityName =
          item.address.city ||
          item.address.town ||
          item.address.village ||
          item.name;
        const countryName = item.address.country;
        return `${cityName}, ${countryName}`;
      });

      const uniqueCities = [...new Set(formattedCities)];
      setSuggestions(uniqueCities);
    } catch (error) {
      console.log("Error buscando ciudades:", error);
    }
    setIsSearching(false);
  }

  async function createTrip() {
    if (title.trim() === "") {
      Alert.alert("Aviso", "El título del viaje es obligatorio.");
      return;
    }

    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("trips").insert([
      {
        title: title.trim(),
        description: description.trim(),
        start_date: range.startDate
          ? range.startDate.toISOString().split("T")[0]
          : null,
        end_date: range.endDate
          ? range.endDate.toISOString().split("T")[0]
          : null,
        men_count: men,
        women_count: women,
        children_count: children,
        babies_count: babies,
        user_id: user.id,
      },
    ]);

    setLoading(false);

    if (error) {
      Alert.alert("Error", error.message);
    } else {
      hideDialog();
      fetchTrips();
      Alert.alert("¡Éxito!", "Viaje creado correctamente");
    }
  }

  return (
    <ScreenTemplate
      title="Mis Viajes 🧳"
      subtitle={userEmail}
      rightColor="#FF3B30"
    >
      {/* TODO LO DE DENTRO SON LOS "CHILDREN" */}
      {trips.length === 0 ? (
        <View style={styles.emptyContainer}>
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
                right={(props) => (
                  <IconButton {...props} icon="chevron-right" />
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

      {/* Aquí viene el nuevo panel moderno en lugar del Dialog antiguo */}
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
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text variant="titleLarge" style={styles.modalTitle}>
                Preparar nuevo viaje ✈️
              </Text>

              <TextInput
                label="Destino (Ej. Madrid)"
                mode="outlined"
                value={title}
                onChangeText={searchCities}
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
                        setTitle(item); // Guardamos la ciudad elegida
                        setSuggestions([]); // Ocultamos la lista
                      }}
                      style={styles.suggestionItem}
                    />
                  ))}
                </View>
              )}
              <TextInput
                label="Descripción (Opcional)"
                mode="outlined"
                value={description}
                onChangeText={setDescription}
                style={styles.dialogInput}
              />

              {/* Nuevo botón del calendario */}
              <Button
                mode="outlined"
                icon="calendar"
                onPress={() => setOpenPicker(true)}
                style={styles.dateButton}
              >
                {range.startDate && range.endDate
                  ? `${range.startDate.toLocaleDateString()} - ${range.endDate.toLocaleDateString()}`
                  : "Seleccionar fechas"}
              </Button>

              {/* Sección de Pasajeros */}
              <Text variant="titleMedium" style={styles.sectionTitle}>
                ¿Quién viaja?
              </Text>

              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>Hombres</Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={() => setMen(Math.max(0, men - 1))}
                  />
                  <Text style={styles.counterNumber}>{men}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={() => setMen(men + 1)}
                  />
                </View>
              </View>

              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>Mujeres</Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={() => setWomen(Math.max(0, women - 1))}
                  />
                  <Text style={styles.counterNumber}>{women}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={() => setWomen(women + 1)}
                  />
                </View>
              </View>

              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>Niños (+2 años)</Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={() => setChildren(Math.max(0, children - 1))}
                  />
                  <Text style={styles.counterNumber}>{children}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={() => setChildren(children + 1)}
                  />
                </View>
              </View>

              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>Bebés (-2 años)</Text>
                <View style={styles.stepper}>
                  <IconButton
                    icon="minus"
                    size={20}
                    onPress={() => setBabies(Math.max(0, babies - 1))}
                  />
                  <Text style={styles.counterNumber}>{babies}</Text>
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={() => setBabies(babies + 1)}
                  />
                </View>
              </View>

              <View style={styles.modalButtons}>
                <Button
                  mode="text"
                  onPress={hideDialog}
                  disabled={loading}
                  textColor="#666"
                  style={styles.flexButton}
                >
                  Cancelar
                </Button>
                <Button
                  mode="contained"
                  onPress={createTrip}
                  loading={loading}
                  disabled={loading}
                  style={styles.flexButton}
                >
                  Guardar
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

  /* Estilos del nuevo Bottom Sheet */
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end", // Empuja el contenido hacia abajo
    backgroundColor: "rgba(0,0,0,0.4)", // Efecto cristal oscuro de fondo
  },
  bottomSheet: {
    backgroundColor: "white",
    padding: 24,
    paddingBottom: 40, // Espacio extra para los iPhone sin botón físico
    borderTopLeftRadius: 24, // Bordes súper redondeados arriba
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  dialogInput: {
    marginBottom: 15,
    backgroundColor: "white",
  },
  modalButtons: {
    flexDirection: "row",
    marginTop: 10,
    gap: 10, // Separación entre los botones
  },
  flexButton: {
    flex: 1, // Hace que los dos botones midan exactamente lo mismo
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80, // Da espacio abajo para que el FAB no tape el último viaje
  },
  card: {
    marginBottom: 12,
    backgroundColor: "white",
  },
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
    marginTop: -10, // Para que se pegue al input de arriba
    elevation: 2, // Sombra en Android
    shadowColor: "#000", // Sombra en iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  suggestionItem: {
    paddingVertical: 0,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
});
