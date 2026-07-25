import React, { useState, useEffect } from "react";
import { StyleSheet, View, FlatList, Alert, Image } from "react-native";
import {
  Text,
  TextInput,
  Button,
  Checkbox,
  IconButton,
  List,
  FAB,
  Modal,
  Portal,
} from "react-native-paper";
import ScreenTemplate from "../components/ScreenTemplate";
import { supabase } from "../lib/supabase";

export default function TripDetailScreen({ route }) {
  const { tripId, tripTitle, startDate, endDate } = route.params;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [visible, setVisible] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [imageError, setImageError] = useState(false);

  const cityNameForImage = tripTitle.split(",")[0].trim();
  const imageUrl = `https://loremflickr.com/800/400/${encodeURIComponent(cityNameForImage)},city,landmark`;

  const defaultImage =
    "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=800&auto=format&fit=crop";
  async function fetchItems() {
    const { data, error } = await supabase
      .from("trip_items")
      .select("id, quantity, is_packed, notes, items ( name )")
      .eq("trip_id", tripId)
      .order("id", { ascending: false });

    if (!error) setItems(data || []);
  }

  async function addItem() {
    if (newItemName.trim() === "") return;
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    try {
      const { data: category } = await supabase
        .from("categories")
        .select("id")
        .eq("name", "General")
        .single();
      let { data: existingItem } = await supabase
        .from("items")
        .select("id")
        .ilike("name", newItemName.trim())
        .limit(1)
        .single();

      let finalItemId = existingItem?.id;
      if (!finalItemId) {
        const { data: newItem, error: err } = await supabase
          .from("items")
          .insert([
            {
              name: newItemName.trim(),
              category_id: category.id,
              user_id: user.id,
            },
          ])
          .select("id")
          .single();
        if (err) throw err;
        finalItemId = newItem.id;
      }

      const { error: tripItemError } = await supabase
        .from("trip_items")
        .insert([
          {
            trip_id: tripId,
            item_id: finalItemId,
            user_id: user.id,
            quantity: quantity,
            notes: notes.trim(),
          },
        ]);

      if (tripItemError) throw tripItemError;

      setNewItemName("");
      setQuantity(1);
      setNotes("");
      setVisible(false);
      fetchItems();
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  }

  async function toggleItem(id, currentStatus) {
    setItems(
      items.map((i) => (i.id === id ? { ...i, is_packed: !currentStatus } : i)),
    );
    const { error } = await supabase
      .from("trip_items")
      .update({ is_packed: !currentStatus })
      .eq("id", id);
    if (error) fetchItems();
  }

  async function deleteItem(id) {
    setItems(items.filter((i) => i.id !== id));
    const { error } = await supabase.from("trip_items").delete().eq("id", id);
    if (error) fetchItems();
  }

  useEffect(() => {
    fetchItems();
  }, []);

  return (
    <ScreenTemplate title={tripTitle} showBack={true}>
      <View style={styles.headerHero}>
        <Image
          source={{ uri: imageError ? defaultImage : imageUrl }}
          style={styles.heroImage}
          onError={() => setImageError(true)}
        />
        <View style={styles.heroOverlay}>
          <Text variant="headlineMedium" style={styles.heroTitle}>
            {tripTitle}
          </Text>
          {startDate && endDate && (
            <Text variant="bodyLarge" style={styles.heroDates}>
              🗓 {startDate} al {endDate}
            </Text>
          )}
        </View>
      </View>

      {/* 2. LA LISTA DE OBJETOS */}
      <View style={styles.content}>
        {items.length === 0 ? (
          <Text style={styles.emptyText}>
            Tu maleta está vacía. ¡Empieza a añadir cosas!
          </Text>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 80 }}
            renderItem={({ item }) => (
              <List.Item
                title={`${item.quantity}x ${item.items?.name}`}
                description={item.notes ? `📝 ${item.notes}` : null}
                titleStyle={{
                  textDecorationLine: item.is_packed ? "line-through" : "none",
                  color: item.is_packed ? "#888" : "#000",
                  fontWeight: "bold",
                }}
                onPress={() => toggleItem(item.id, item.is_packed)}
                left={(props) => (
                  <View
                    {...props}
                    style={[
                      props.style,
                      { justifyContent: "center", marginLeft: 10 },
                    ]}
                  >
                    <Checkbox
                      status={item.is_packed ? "checked" : "unchecked"}
                      onPress={() => toggleItem(item.id, item.is_packed)}
                    />
                  </View>
                )}
                right={(props) => (
                  <IconButton
                    {...props}
                    icon="delete-outline"
                    iconColor="#FF3B30"
                    onPress={() => deleteItem(item.id)}
                  />
                )}
                style={styles.listItem}
              />
            )}
          />
        )}
      </View>

      {/* 3. EL BOTÓN FLOTANTE SUTIL */}
      <FAB icon="plus" style={styles.fab} onPress={() => setVisible(true)} />

      {/* 4. EL MODAL PROFESIONAL PARA AÑADIR OBJETOS */}
      <Portal>
        <Modal
          visible={visible}
          onDismiss={() => setVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>
            Añadir a la maleta
          </Text>

          <TextInput
            label="¿Qué necesitas llevar?"
            mode="outlined"
            value={newItemName}
            onChangeText={setNewItemName}
            style={styles.input}
          />

          <View style={styles.quantityRow}>
            <Text variant="bodyLarge">Cantidad:</Text>
            <View style={styles.stepper}>
              <IconButton
                icon="minus"
                size={20}
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
              />
              <Text style={styles.counterNumber}>{quantity}</Text>
              <IconButton
                icon="plus"
                size={20}
                onPress={() => setQuantity(quantity + 1)}
              />
            </View>
          </View>

          <TextInput
            label="Notas (Ej: Comprar bote de viaje)"
            mode="outlined"
            value={notes}
            onChangeText={setNotes}
            style={styles.input}
          />

          <Button
            mode="contained"
            onPress={addItem}
            loading={loading}
            disabled={loading || !newItemName.trim()}
            style={{ marginTop: 15 }}
          >
            Añadir Objeto
          </Button>
        </Modal>
      </Portal>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  headerHero: { position: "relative" },
  heroImage: { width: "100%", height: 180, backgroundColor: "#ccc" },
  heroOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  heroTitle: { color: "white", fontWeight: "bold" },
  heroDates: { color: "#e0e0e0", marginTop: 4 },
  content: { flex: 1, padding: 16 },
  emptyText: {
    textAlign: "center",
    color: "#666",
    marginTop: 40,
    fontStyle: "italic",
  },
  listItem: {
    backgroundColor: "white",
    marginBottom: 8,
    borderRadius: 8,
    elevation: 1,
  },
  fab: { position: "absolute", margin: 16, right: 0, bottom: 0 },
  modalContainer: {
    backgroundColor: "white",
    padding: 20,
    margin: 20,
    borderRadius: 12,
  },
  modalTitle: { fontWeight: "bold", marginBottom: 15, textAlign: "center" },
  input: { marginBottom: 10, backgroundColor: "white" },
  quantityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    marginTop: 5,
  },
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
});
