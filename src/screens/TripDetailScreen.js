import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  SectionList,
  Alert,
  Image,
  ScrollView,
} from "react-native";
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
  Chip,
  Switch,
} from "react-native-paper";
import ScreenTemplate from "../components/ScreenTemplate";
import { supabase } from "../lib/supabase";
import { analyzeWeatherAndTags } from "../utils/tripHelpers";
import { availableTags } from "../constants/tags";
import { useTranslation } from "react-i18next";
import { getTranslatedName } from "../utils/tripHelpers";

const CATEGORY_ORDER = [
  "Ropa",
  "Calzado",
  "Aseo / Neceser",
  "Maquillaje",
  "Kids",
  "Bebés",
  "Accesorios & Ocio",
  "Electrónica",
  "Documentación y Dinero",
  "Salud y Botiquín",
];

export default function TripDetailScreen({ route }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language;
  const { tripId, tripTitle, startDate, endDate } = route.params;

  const [items, setItems] = useState([]);
  const [groupedItems, setGroupedItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [weatherInfo, setWeatherInfo] = useState(null);

  const [tripInfo, setTripInfo] = useState(null);
  const [activeTab, setActiveTab] = useState("common");
  const [itemOwner, setItemOwner] = useState("common");

  const [isPackingMagic, setIsPackingMagic] = useState(false);
  const [suggestedItems, setSuggestedItems] = useState([]);
  const [activeTags, setActiveTags] = useState([]);

  const [suggestions, setSuggestions] = useState([]);
  const [processedTemplates, setProcessedTemplates] = useState([]);
  const [saveTemplateVisible, setSaveTemplateVisible] = useState(false);
  const [customTemplateName, setCustomTemplateName] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);

  const [visible, setVisible] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState(null);

  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [imageError, setImageError] = useState(false);
  const [headerImage, setHeaderImage] = useState(null);

  const [fullCatalog, setFullCatalog] = useState([]);
  const [filteredCatalog, setFilteredCatalog] = useState([]);
  const [isLocked, setIsLocked] = useState(false);
  const [inviteVisible, setInviteVisible] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  const cityNameForImage = tripTitle.split(",")[0].trim();
  const defaultImage =
    "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=800&auto=format&fit=crop";

  useEffect(() => {
    async function fetchCityImage() {
      try {
        const wikiHeaders = {
          headers: {
            "User-Agent": "MiMaletaApp/1.0 (kwcheung.apps@gmail.com)",
          },
        };
        // 1. Buscamos el artículo exacto en el motor de Wikipedia en Español
        const searchRes = await fetch(
          `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cityNameForImage)}&utf8=&format=json&srlimit=1`,
          wikiHeaders,
        );
        const searchData = await searchRes.json();

        if (searchData.query?.search?.length > 0) {
          const pageTitle = searchData.query.search[0].title;

          // 2. Extraemos la "pageimage" (la foto principal representativa) en alta resolución
          const imageRes = await fetch(
            `https://es.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=1000`,
            wikiHeaders,
          );
          const imageData = await imageRes.json();

          const pages = imageData.query?.pages;
          if (pages) {
            const pageId = Object.keys(pages)[0];
            if (pages[pageId].thumbnail?.source) {
              setHeaderImage(pages[pageId].thumbnail.source);
              return;
            }
          }
        }

        // 3. Si no hay suerte en español, intentamos en la Wikipedia en Inglés
        const searchResEn = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cityNameForImage)}&utf8=&format=json&srlimit=1`,
          wikiHeaders,
        );
        const searchDataEn = await searchResEn.json();

        if (searchDataEn.query?.search?.length > 0) {
          const pageTitleEn = searchDataEn.query.search[0].title;
          const imageResEn = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitleEn)}&prop=pageimages&format=json&pithumbsize=1000`,
            wikiHeaders,
          );
          const imageDataEn = await imageResEn.json();

          const pagesEn = imageDataEn.query?.pages;
          if (pagesEn) {
            const pageIdEn = Object.keys(pagesEn)[0];
            if (pagesEn[pageIdEn].thumbnail?.source) {
              setHeaderImage(pagesEn[pageIdEn].thumbnail.source);
              return;
            }
          }
        }
      } catch (error) {
        console.log("Error buscando imagen en Wikipedia:", error);
      }

      // 4. Si la ciudad es tan pequeña que no tiene foto principal,
      // ponemos nuestra imagen elegante por defecto.
      setHeaderImage(defaultImage);
    }

    fetchCityImage();
  }, [cityNameForImage]);

  const getTabName = (tabKey) => {
    switch (tabKey) {
      case "common":
        return t("tags.common", "Común");
      case "man":
        return t("tags.men", "Hombres");
      case "woman":
        return t("tags.women", "Mujeres");
      case "kid":
        return t("tags.kids", "Niños");
      case "baby":
        return t("tags.baby", "Bebés");
      default:
        return tabKey;
    }
  };

  const translateCategory = (catName) => {
    const map = {
      Ropa: t("categories.clothes", "Ropa"),
      Calzado: t("categories.shoes", "Calzado"),
      "Aseo / Neceser": t("categories.toiletries", "Aseo / Neceser"),
      Maquillaje: t("categories.makeup", "Maquillaje"),
      Kids: t("categories.kids", "Infantil"),
      Bebés: t("categories.babies", "Bebés"),
      "Accesorios & Ocio": t("categories.accessories", "Accesorios & Ocio"),
      Electrónica: t("categories.electronics", "Electrónica"),
      "Documentación y Dinero": t(
        "categories.documents",
        "Documentación y Dinero",
      ),
      "Salud y Botiquín": t("categories.health", "Salud y Botiquín"),
      Otros: t("categories.others", "Otros"),
    };
    return map[catName] || catName;
  };

  async function fetchItems() {
    const { data, error } = await supabase
      .from("trip_items")
      .select(
        "id, item_id, quantity, is_packed, notes, owner, items ( name, name_i18n, category_id, categories ( name ) )",
      )
      .eq("trip_id", tripId)
      .order("id", { ascending: false });

    if (!error && data) {
      setItems(data);
    }
    return data || [];
  }

  useEffect(() => {
    const filtered = items.filter((i) => (i.owner || "common") === activeTab);

    const groups = {};
    filtered.forEach((tripItem) => {
      const catName = tripItem.items?.categories?.name || "Otros";
      if (!groups[catName]) groups[catName] = [];
      groups[catName].push(tripItem);
    });

    const sections = Object.keys(groups)
      .sort((a, b) => {
        const idxA = CATEGORY_ORDER.indexOf(a);
        const idxB = CATEGORY_ORDER.indexOf(b);
        if (idxA === -1 && idxB === -1) return a.localeCompare(b);
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      })
      .map((catName) => ({
        title: catName,
        data: groups[catName],
      }));

    setGroupedItems(sections);
  }, [items, activeTab]);

  async function fetchAllSuggestions(currentSuitcaseItems) {
    const { data: tripData } = await supabase
      .from("trips")
      .select(
        "babies_count, children_count, men_count, women_count, transport, luggage, purpose, processed_templates",
      )
      .eq("id", tripId)
      .single();

    setTripInfo(tripData);

    setActiveTab(tripData?.men_count > 0 ? "man" : "woman"); //toto

    const alreadyProcessed = tripData?.processed_templates || [];
    setProcessedTemplates(alreadyProcessed);

    const start = new Date(startDate);
    const end = new Date(endDate);
    const tripDays =
      Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24)) + 1;

    const weatherResult = await analyzeWeatherAndTags(
      cityNameForImage,
      startDate,
    );
    setWeatherInfo({
      isHistorical: weatherResult.isHistorical,
      temp: weatherResult.temp,
    });

    const tripTemp =
      weatherResult.tags.find((t) => ["hot", "mild", "cold"].includes(t)) ||
      "mild";
    const tripEnv =
      weatherResult.tags.find((t) =>
        ["beach", "mountain", "city"].includes(t),
      ) || "city";

    let tripLuggage = "checked";
    if (tripData?.luggage === "mochila") tripLuggage = "backpack";
    if (tripData?.luggage === "cabina") tripLuggage = "cabin";

    const finalTags = [
      tripTemp,
      tripEnv,
      tripLuggage,
      tripData.purpose,
      ...weatherResult.tags.filter(
        (t) =>
          !["hot", "mild", "cold", "beach", "mountain", "city"].includes(t),
      ),
    ];

    finalTags.push("essential");
    finalTags.push("any");

    if (tripData?.men_count > 0) finalTags.push("man");
    if (tripData?.women_count > 0) finalTags.push("woman");
    if (tripData?.children_count > 0) finalTags.push("kid");
    if (tripData?.babies_count > 0) finalTags.push("baby");

    if (tripData?.transport === "avion") {
      finalTags.push("plane");
    } else {
      finalTags.push("other");
    }

    setActiveTags(finalTags);

    const { data: catalogItems } = await supabase
      .from("items")
      .select("id, name, name_i18n, category_id, tags")
      .eq("is_system", true);

    if (catalogItems && !alreadyProcessed.includes("MAGIC")) {
      const suitcaseItemIds = currentSuitcaseItems.map((si) => si.item_id);

      const newSuggestions = catalogItems
        .filter((item) => {
          if (suitcaseItemIds.includes(item.id)) return false;

          const itemTags = item.tags || [];

          const isEssential = itemTags.includes("essential");
          const matchesLuggage = itemTags.includes(tripLuggage);
          if (!isEssential && !matchesLuggage) return false;

          if (
            tripData.purpose === "business" &&
            (itemTags.includes("kid") || itemTags.includes("baby"))
          )
            return false;

          if (tripData.children_count === 0 && itemTags.includes("kid"))
            return false;
          if (tripData.babies_count === 0 && itemTags.includes("baby"))
            return false;
          if (tripData.men_count === 0 && itemTags.includes("man"))
            return false;
          if (tripData.women_count === 0 && itemTags.includes("woman"))
            return false;

          const itemPurpose = itemTags.filter((t) =>
            ["business", "pleasure"].includes(t),
          );
          if (itemPurpose.length > 0 && !itemPurpose.includes(tripData.purpose))
            return false;

          const itemTemps = itemTags.filter((t) =>
            ["hot", "mild", "cold"].includes(t),
          );
          if (itemTemps.length > 0 && !itemTemps.includes(tripTemp))
            return false;

          if (tripEnv === "beach" && itemTags.includes("mountain"))
            return false;
          if (tripEnv === "mountain" && itemTags.includes("beach"))
            return false;

          return true;
        })
        .map((item) => {
          let qty = 1;
          if (item.tags.includes("qty:daily")) qty = tripDays;
          else if (item.tags.includes("qty:half"))
            qty = Math.ceil(tripDays / 2);

          if (tripLuggage === "backpack" && qty > 4) qty = 4;
          if (tripLuggage === "cabin" && qty > 7) qty = 7;

          return { ...item, suggested_quantity: qty };
        });

      setSuggestedItems(newSuggestions);
    }

    const { data: templateData } = await supabase
      .from("templates")
      .select(
        `id, name, name_i18n, tags, template_items ( default_quantity, items ( id, name, name_i18n ) )`,
      );

    if (templateData) {
      const validTemplates = templateData.filter((t) => {
        if (alreadyProcessed.includes(t.id)) return false;
        const tTags = t.tags || [];
        return tTags.every((tag) => finalTags.includes(tag));
      });
      setSuggestions(validTemplates);
    }
  }

  useEffect(() => {
    async function loadAll() {
      const currentSuitcase = await fetchItems();
      await fetchAllSuggestions(currentSuitcase);

      const { data: catData } = await supabase
        .from("categories")
        .select("*")
        .order("name");
      if (catData) setCategories(catData);

      const { data: catItems } = await supabase
        .from("items")
        .select("id, name, name_i18n, category_id");
      if (catItems) setFullCatalog(catItems);
    }
    loadAll();
    const subscription = supabase
      .channel("trip_items_changes")
      .on(
        "postgres_changes",
        {
          event: "*", // Escuchar todo (INSERT, UPDATE, DELETE)
          schema: "public",
          table: "trip_items",
          filter: `trip_id=eq.${tripId}`, // ¡Solo los cambios de ESTE viaje!
        },
        (payload) => {
          console.log("¡Cambio detectado en la maleta!", payload);
          // Si alguien añade, borra o tacha algo, recargamos la lista silenciosamente
          fetchItems();
        },
      )
      .subscribe();

    // Cuando el usuario sale de la pantalla, apagamos la antena para ahorrar batería
    return () => {
      supabase.removeChannel(subscription);
    };
  }, [tripId]);

  function handleItemSearch(text) {
    setNewItemName(text);
    setSelectedItemId(null);
    if (text.trim().length > 1) {
      const matches = fullCatalog.filter((item) => {
        const translated = getTranslatedName(
          item.name_i18n,
          currentLang,
        ).toLowerCase();
        return translated.includes(text.toLowerCase());
      });
      setFilteredCatalog(matches);
    } else {
      setFilteredCatalog([]);
    }
  }

  function selectFromCatalog(item) {
    setNewItemName(getTranslatedName(item.name_i18n, currentLang));
    setSelectedCategoryId(item.category_id);
    setSelectedItemId(item.id);
    setFilteredCatalog([]);
  }

  async function applyMagicSuggestions() {
    setIsPackingMagic(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const itemsToInsert = [];

    suggestedItems.forEach((item) => {
      const cat = categories.find((c) => c.id === item.category_id);
      const isPersonal = ["Ropa", "Calzado", "Aseo / Neceser"].includes(
        cat?.name,
      );
      const tags = item.tags || [];

      const baseItem = {
        trip_id: tripId,
        item_id: item.id,
        quantity: item.suggested_quantity || 1,
        user_id: user.id,
      };

      if (tags.includes("baby")) {
        itemsToInsert.push({ ...baseItem, owner: "baby" });
      } else if (tags.includes("kid")) {
        itemsToInsert.push({ ...baseItem, owner: "kid" });
      } else if (tags.includes("woman")) {
        itemsToInsert.push({ ...baseItem, owner: "woman" });
      } else if (tags.includes("man")) {
        itemsToInsert.push({ ...baseItem, owner: "man" });
      } else {
        if (isPersonal) {
          if (tripInfo?.men_count > 0)
            itemsToInsert.push({ ...baseItem, owner: "man" });
          if (tripInfo?.women_count > 0)
            itemsToInsert.push({ ...baseItem, owner: "woman" });
        } else {
          itemsToInsert.push({ ...baseItem, owner: "common" });
        }
      }
    });

    const { error } = await supabase.from("trip_items").insert(itemsToInsert);
    if (!error) {
      setSuggestedItems([]);
      await fetchItems();
    } else {
      Alert.alert(t("alerts.error", "Error"), error.message);
    }
    setIsPackingMagic(false);
  }

  async function acceptSuggestion(template) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const itemsToInsert = [];

    template.template_items.forEach((t_item) => {
      const alreadyExists = items.some(
        (i) =>
          i.item_id === t_item.items.id && (i.owner || "common") === activeTab,
      );

      if (!alreadyExists) {
        itemsToInsert.push({
          trip_id: tripId,
          item_id: t_item.items.id,
          quantity: t_item.default_quantity,
          owner: activeTab,
          user_id: user.id,
        });
      }
    });

    if (itemsToInsert.length > 0) {
      const { error } = await supabase.from("trip_items").insert(itemsToInsert);
      if (error) Alert.alert(t("alerts.error", "Error"), error.message);
    }

    fetchItems();
    const newProcessed = [...processedTemplates, template.id];
    setProcessedTemplates(newProcessed);
    setSuggestions((current) => current.filter((t) => t.id !== template.id));

    await supabase
      .from("trips")
      .update({ processed_templates: newProcessed })
      .eq("id", tripId);
  }

  async function saveAsCustomTemplate() {
    if (!customTemplateName.trim() || items.length === 0) return;
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const baseLang = currentLang.split("-")[0];

      const { data: newTemplate, error: tErr } = await supabase
        .from("templates")
        .insert([
          {
            name: customTemplateName.trim(),
            name_i18n: { [baseLang]: customTemplateName.trim() },
            tags: activeTags,
            user_id: user.id,
          },
        ])
        .select()
        .single();

      if (tErr) throw tErr;

      const itemMap = new Map();

      // 👇 USAMOS TODOS LOS OBJETOS DE LA MALETA (SIN FILTRAR POR PESTAÑA) 👇
      items.forEach((item) => {
        if (itemMap.has(item.item_id)) {
          itemMap.set(item.item_id, itemMap.get(item.item_id) + item.quantity);
        } else {
          itemMap.set(item.item_id, item.quantity);
        }
      });

      if (itemMap.size === 0) {
        Alert.alert(
          t("alerts.warning", "Aviso"),
          t(
            "tripDetail.emptySuitcaseSave",
            "No hay objetos en la maleta para guardar.",
          ),
        );
        setLoading(false);
        return;
      }

      const templateItemsToSave = Array.from(itemMap, ([item_id, qty]) => ({
        template_id: newTemplate.id,
        item_id: item_id,
        default_quantity: qty,
      }));

      await supabase.from("template_items").insert(templateItemsToSave);

      setSaveTemplateVisible(false);
      setCustomTemplateName("");

      Alert.alert(
        t("alerts.success", "¡Éxito!"),
        t("tripDetail.templateSaved", "Plantilla guardada con éxito."),
      );
    } catch (error) {
      Alert.alert(t("alerts.error", "Error"), error.message);
    } finally {
      setLoading(false);
    }
  }

  async function addItem() {
    if (newItemName.trim() === "" || !selectedCategoryId) return;
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    try {
      let finalItemId = selectedItemId;
      const baseLang = currentLang.split("-")[0];

      if (!finalItemId) {
        let { data: existingItem } = await supabase
          .from("items")
          .select("id")
          .ilike("name", newItemName.trim())
          .limit(1)
          .single();

        finalItemId = existingItem?.id;

        if (!finalItemId) {
          const { data: newItem, error: err } = await supabase
            .from("items")
            .insert([
              {
                name: newItemName.trim(),
                name_i18n: { [baseLang]: newItemName.trim() },
                category_id: selectedCategoryId,
                user_id: user.id,
                is_system: false,
              },
            ])
            .select("id")
            .single();
          if (err) throw err;
          finalItemId = newItem.id;
        }
      }

      const existingInSuitcase = items.find(
        (i) => i.item_id === finalItemId && (i.owner || "common") === itemOwner,
      );

      if (existingInSuitcase) {
        await updateQuantity(
          existingInSuitcase.id,
          existingInSuitcase.quantity,
          quantity,
        );
      } else {
        await supabase.from("trip_items").insert([
          {
            trip_id: tripId,
            item_id: finalItemId,
            owner: itemOwner,
            user_id: user.id,
            quantity: quantity,
            notes: notes.trim(),
          },
        ]);
      }

      setNewItemName("");
      setQuantity(1);
      setNotes("");
      setSelectedCategoryId(null);
      setSelectedItemId(null);
      setVisible(false);
      fetchItems();
    } catch (error) {
      Alert.alert(t("alerts.error", "Error"), error.message);
    } finally {
      setLoading(false);
    }
  }

  async function toggleItem(id, currentStatus) {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, is_packed: !currentStatus } : i)),
    );
    await supabase
      .from("trip_items")
      .update({ is_packed: !currentStatus })
      .eq("id", id);
  }

  async function deleteItem(id) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    await supabase.from("trip_items").delete().eq("id", id);
  }

  async function updateQuantity(id, currentQuantity, change) {
    const newQuantity = currentQuantity + change;
    if (newQuantity < 1) return;
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: newQuantity } : i)),
    );
    await supabase
      .from("trip_items")
      .update({ quantity: newQuantity })
      .eq("id", id);
  }

  const openAddModal = () => {
    setItemOwner(activeTab);
    setVisible(true);
  };

  async function sendInvitation() {
    if (!inviteEmail.trim()) return;
    setInviting(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const guestEmail = inviteEmail.trim().toLowerCase();

      // 1. Evitar que se invite a sí mismo
      if (guestEmail === user.email) {
        Alert.alert(
          t("alerts.warning", "Aviso"),
          t("tripDetail.inviteSelfError", "No puedes invitarte a ti mismo."),
        );
        setInviting(false);
        return;
      }

      // 2. Comprobar si ya le ha enviado una invitación antes
      const { data: existingInvite } = await supabase
        .from("trip_invitations")
        .select("id")
        .eq("trip_id", tripId)
        .eq("guest_email", guestEmail)
        .maybeSingle();

      if (existingInvite) {
        Alert.alert(
          t("alerts.warning", "Aviso"),
          t("tripDetail.inviteExists", "Ya has invitado a esta persona."),
        );
        setInviting(false);
        return;
      }

      // 3. Enviar la invitación a la tabla
      const { error } = await supabase.from("trip_invitations").insert([
        {
          trip_id: tripId,
          host_email: user.email,
          guest_email: guestEmail,
          status: "pending",
        },
      ]);

      if (error) throw error;

      Alert.alert(
        t("alerts.success", "¡Éxito!"),
        t("tripDetail.inviteSuccess", "Invitación enviada correctamente."),
      );
      setInviteVisible(false);
      setInviteEmail("");
    } catch (error) {
      Alert.alert(t("alerts.error", "Error"), error.message);
    } finally {
      setInviting(false);
    }
  }

  const renderHeader = () => {
    const showMagic = items.length === 0 && suggestedItems.length > 0;

    if (!showMagic && suggestions.length === 0) return null;

    const pastelColors = [
      "#E3F2FD",
      "#F3E5F5",
      "#E8F5E9",
      "#FFF3E0",
      "#FFEBEE",
      "#E0F7FA",
    ];

    return (
      <View style={{ marginBottom: 20 }}>
        {showMagic && (
          <View style={styles.magicContainer}>
            <Text variant="titleMedium" style={styles.magicTitle}>
              {t("tripDetail.magicTitle", "✨ Asistente de Equipaje")}
            </Text>
            <Text style={styles.magicSubtitle}>
              {t("tripDetail.magicSubtitle")}
            </Text>
            <View style={styles.tagsContainer}>
              {activeTags.map((tag) => (
                <Chip
                  key={tag}
                  style={styles.chip}
                  textStyle={{ fontSize: 12 }}
                >
                  #{tag}
                </Chip>
              ))}
            </View>
            <View
              style={{
                backgroundColor: "rgba(255,255,255,0.5)",
                padding: 10,
                borderRadius: 8,
                marginTop: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: "#555",
                  fontStyle: "italic",
                  textAlign: "justify",
                }}
              >
                {t("tripDetail.disclaimer")}
              </Text>
            </View>
            <View style={styles.magicButtonsRow}>
              <Button
                mode="text"
                textColor="#FF3B30"
                disabled={isPackingMagic}
                onPress={async () => {
                  const newProcessed = [...processedTemplates, "MAGIC"];
                  setProcessedTemplates(newProcessed);
                  setSuggestedItems([]);
                  await supabase
                    .from("trips")
                    .update({ processed_templates: newProcessed })
                    .eq("id", tripId);
                }}
                style={styles.flexButton}
              >
                {t("tripDetail.discard", "Descartar")}
              </Button>
              <Button
                mode="contained"
                buttonColor="#000"
                icon="auto-fix"
                loading={isPackingMagic}
                disabled={isPackingMagic}
                onPress={applyMagicSuggestions}
                style={styles.magicMainBtn}
              >
                {t("tripDetail.magicButton", { count: suggestedItems.length })}
              </Button>
            </View>
          </View>
        )}

        {suggestions.length > 0 && (
          <View style={{ marginTop: 10 }}>
            <Text variant="titleMedium" style={styles.suggestionTitle}>
              {t("tripDetail.savedTemplatesTitle", "Tus plantillas guardadas")}
            </Text>

            {suggestions.map((template, index) => {
              const bgColor = pastelColors[index % pastelColors.length];
              return (
                <List.Accordion
                  key={template.id}
                  title={getTranslatedName(template.name_i18n, currentLang)}
                  left={(props) => (
                    <List.Icon
                      {...props}
                      icon="lightbulb-on-outline"
                      color="#FFB300"
                    />
                  )}
                  style={[styles.accordionStyle, { backgroundColor: bgColor }]}
                >
                  {template.template_items.map((t_item) => (
                    <List.Item
                      key={t_item.items.id}
                      title={`${t_item.default_quantity}x ${getTranslatedName(
                        t_item.items?.name_i18n,
                        currentLang,
                      )}`}
                      style={styles.accordionItem}
                    />
                  ))}
                  <View style={styles.suggestionActions}>
                    <Button
                      mode="text"
                      textColor="#FF3B30"
                      onPress={() => {
                        const newProcessed = [
                          ...processedTemplates,
                          template.id,
                        ];
                        setProcessedTemplates(newProcessed);
                        setSuggestions((current) =>
                          current.filter((t) => t.id !== template.id),
                        );
                        supabase
                          .from("trips")
                          .update({ processed_templates: newProcessed })
                          .eq("id", tripId);
                      }}
                    >
                      {t("tripDetail.discard", "Descartar")}
                    </Button>
                    <Button
                      mode="contained"
                      buttonColor="#000"
                      onPress={() => acceptSuggestion(template)}
                    >
                      {t("tripDetail.add", "Añadir")}
                    </Button>
                  </View>
                </List.Accordion>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  return (
    <ScreenTemplate
      title={tripTitle}
      showBack={true}
      rightIcon="account-plus"
      onRightPress={() => setInviteVisible(true)}
    >
      <View style={styles.headerHero}>
        <Image
          source={{
            uri: imageError ? defaultImage : headerImage || defaultImage,
          }}
          style={styles.heroImage}
          onError={() => setImageError(true)}
        />
        <View style={styles.heroOverlay}>
          <Text variant="headlineMedium" style={styles.heroTitle}>
            {tripTitle}
          </Text>
          {startDate && endDate && (
            <Text variant="bodyLarge" style={styles.heroDates}>
              🗓 {startDate} - {endDate}
            </Text>
          )}
          {weatherInfo && weatherInfo.temp && (
            <Text
              style={{
                color: "#e0e0e0",
                marginTop: 4,
                fontStyle: "italic",
                fontSize: 13,
              }}
            >
              {weatherInfo.isHistorical
                ? "📊 Histórico anual:"
                : "🌤 Previsión:"}{" "}
              {weatherInfo.temp}ºC
            </Text>
          )}
        </View>
      </View>

      <View style={styles.content}>
        {items.length > 0 && (
          <View style={[styles.lockContainer, { marginBottom: 10 }]}>
            {/* IZQUIERDA: Switch y texto de bloqueo */}
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Switch
                value={isLocked}
                onValueChange={setIsLocked}
                color="#4A148C"
              />
              <Text style={styles.lockLabel}>
                {isLocked
                  ? t("tripDetail.unlockEdit", "Desbloquear")
                  : t("tripDetail.lockEdit", "Bloquear")}
              </Text>
            </View>

            {/* DERECHA: Botón de guardar (Solo visible si NO está bloqueado) */}
            {!isLocked && (
              <Button
                mode="text"
                icon="content-save-outline"
                textColor="#4A148C"
                onPress={() => setSaveTemplateVisible(true)}
                compact
                labelStyle={{ fontSize: 14, fontWeight: "bold" }}
              >
                {t("general.save", "Guardar")}
              </Button>
            )}
          </View>
        )}
        {items.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsScroll}
            contentContainerStyle={styles.tabsContainer}
          >
            {tripInfo?.men_count > 0 && (
              <Chip
                selected={activeTab === "man"}
                onPress={() => setActiveTab("man")}
                style={styles.tabChip}
              >
                {t("tags.men", "Hombres")}
              </Chip>
            )}
            {tripInfo?.women_count > 0 && (
              <Chip
                selected={activeTab === "woman"}
                onPress={() => setActiveTab("woman")}
                style={styles.tabChip}
              >
                {t("tags.women", "Mujeres")}
              </Chip>
            )}
            {tripInfo?.children_count > 0 && (
              <Chip
                selected={activeTab === "kid"}
                onPress={() => setActiveTab("kid")}
                style={styles.tabChip}
              >
                {t("tags.kids", "Niños")}
              </Chip>
            )}
            {tripInfo?.babies_count > 0 && (
              <Chip
                selected={activeTab === "baby"}
                onPress={() => setActiveTab("baby")}
                style={styles.tabChip}
              >
                {t("tags.baby", "Bebés")}
              </Chip>
            )}
            <Chip
              selected={activeTab === "common"}
              onPress={() => setActiveTab("common")}
              style={styles.tabChip}
            >
              {t("tags.common", "Común")}
            </Chip>
          </ScrollView>
        )}

        <SectionList
          sections={groupedItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 80, flexGrow: 1 }}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {t("tripDetail.emptySuitcase", "Tu maleta está vacía")}
            </Text>
          }
          renderSectionHeader={({ section: { title } }) => (
            <Text variant="titleMedium" style={styles.sectionHeader}>
              {translateCategory(title)}
            </Text>
          )}
          renderItem={({ item }) => (
            <List.Item
              title={getTranslatedName(item.items?.name_i18n, currentLang)}
              description={item.notes ? `📝 ${item.notes}` : null}
              titleNumberOfLines={2}
              titleStyle={{
                textDecorationLine: item.is_packed ? "line-through" : "none",
                color: item.is_packed ? "#888" : "#000",
                fontWeight: "bold",
                fontSize: 15,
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
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  {!isLocked ? (
                    // MODO EDICIÓN: Muestra los botones de sumar/restar y borrar
                    <>
                      <IconButton
                        icon="minus"
                        size={20}
                        iconColor="#666"
                        onPress={() =>
                          updateQuantity(item.id, item.quantity, -1)
                        }
                        disabled={item.quantity <= 1}
                      />
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: "bold",
                          width: 20,
                          textAlign: "center",
                        }}
                      >
                        {item.quantity}
                      </Text>
                      <IconButton
                        icon="plus"
                        size={20}
                        iconColor="#666"
                        onPress={() =>
                          updateQuantity(item.id, item.quantity, 1)
                        }
                      />
                      <IconButton
                        icon="delete-outline"
                        iconColor="#FF3B30"
                        size={20}
                        style={{ marginLeft: 10 }}
                        onPress={() => deleteItem(item.id)}
                      />
                    </>
                  ) : (
                    // MODO BLOQUEADO: Muestra solo un texto limpio (ej: x2)
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "bold",
                        marginRight: 15,
                        color: "#888",
                      }}
                    >
                      x{item.quantity}
                    </Text>
                  )}
                </View>
              )}
              style={styles.listItem}
            />
          )}
        />
      </View>

      {!isLocked && (
        <FAB icon="plus" style={styles.fab} onPress={openAddModal} />
      )}

      <Portal>
        <Modal
          visible={visible}
          onDismiss={() => setVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>
            {t("tripDetail.modalAddTitle", "Añadir Objeto")}
          </Text>

          <TextInput
            label={t(
              "tripDetail.modalAddInput",
              "Escribe el nombre del objeto...",
            )}
            mode="outlined"
            value={newItemName}
            onChangeText={handleItemSearch}
            style={styles.input}
          />

          {filteredCatalog.length > 0 && (
            <View style={styles.suggestionsContainer}>
              {filteredCatalog.slice(0, 4).map((item) => (
                <List.Item
                  key={item.id}
                  title={getTranslatedName(item.name_i18n, currentLang)}
                  onPress={() => selectFromCatalog(item)}
                  style={styles.suggestionItem}
                />
              ))}
            </View>
          )}

          <Text variant="bodyMedium" style={styles.modalLabel}>
            {t("tripDetail.categoryRequired", "Categoría (Obligatorio)")}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 15, maxHeight: 40 }}
          >
            {categories.map((cat) => (
              <Chip
                key={cat.id}
                selected={selectedCategoryId === cat.id}
                onPress={() => setSelectedCategoryId(cat.id)}
                style={{
                  marginRight: 8,
                  backgroundColor:
                    selectedCategoryId === cat.id ? "#D1C4E9" : "#f0f0f0",
                }}
              >
                {translateCategory(cat.name)}
              </Chip>
            ))}
          </ScrollView>

          <Text variant="bodyMedium" style={styles.modalLabel}>
            {t("tripDetail.whoIsItFor", "¿Para quién es?")}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 15, maxHeight: 40 }}
          >
            <Chip
              selected={itemOwner === "common"}
              onPress={() => setItemOwner("common")}
              style={{ marginRight: 8 }}
            >
              {t("tags.common", "Común")}
            </Chip>
            {tripInfo?.men_count > 0 && (
              <Chip
                selected={itemOwner === "man"}
                onPress={() => setItemOwner("man")}
                style={{ marginRight: 8 }}
              >
                {t("tags.men", "Hombres")}
              </Chip>
            )}
            {tripInfo?.women_count > 0 && (
              <Chip
                selected={itemOwner === "woman"}
                onPress={() => setItemOwner("woman")}
                style={{ marginRight: 8 }}
              >
                {t("tags.women", "Mujeres")}
              </Chip>
            )}
            {tripInfo?.children_count > 0 && (
              <Chip
                selected={itemOwner === "kid"}
                onPress={() => setItemOwner("kid")}
                style={{ marginRight: 8 }}
              >
                {t("tags.kids", "Niños")}
              </Chip>
            )}
            {tripInfo?.babies_count > 0 && (
              <Chip
                selected={itemOwner === "baby"}
                onPress={() => setItemOwner("baby")}
                style={{ marginRight: 8 }}
              >
                {t("tags.baby", "Bebés")}
              </Chip>
            )}
          </ScrollView>

          <View style={styles.quantityRow}>
            <Text variant="bodyLarge">
              {t("tripDetail.modalQuantity", "Cantidad")}
            </Text>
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
            label={t("tripDetail.modalNotes", "Notas (opcional)")}
            mode="outlined"
            value={notes}
            onChangeText={setNotes}
            style={styles.input}
          />

          <Button
            mode="contained"
            onPress={addItem}
            loading={loading}
            disabled={loading || !newItemName.trim() || !selectedCategoryId}
            style={{ marginTop: 15 }}
          >
            {t("tripDetail.modalAddBtn", "Añadir")}
          </Button>
        </Modal>

        <Modal
          visible={saveTemplateVisible}
          onDismiss={() => setSaveTemplateVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>
            {t("tripDetail.modalSaveTitle", "Guardar Plantilla")}
          </Text>
          <Text style={{ marginBottom: 15, color: "#666" }}>
            {t(
              "tripDetail.saveTemplateFullInfo",
              "Guardarás todos los objetos de la maleta como una nueva plantilla.",
            )}
          </Text>
          <TextInput
            label={t("tripDetail.modalSaveInput", "Nombre de la plantilla")}
            mode="outlined"
            value={customTemplateName}
            onChangeText={setCustomTemplateName}
            style={styles.input}
            maxLength={35}
          />

          <Button
            mode="contained"
            buttonColor="#000"
            onPress={saveAsCustomTemplate}
            loading={loading}
            disabled={loading || !customTemplateName.trim()}
            style={{ marginTop: 15 }}
          >
            {t("tripDetail.modalSaveBtn", "Guardar")}
          </Button>
        </Modal>
        {/* 👇 NUEVO MODAL PARA INVITAR AMIGOS 👇 */}
        <Modal
          visible={inviteVisible}
          onDismiss={() => setInviteVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>
            {t("tripDetail.inviteTitle", "Invitar compañero")}
          </Text>
          <Text style={{ marginBottom: 15, color: "#666" }}>
            {t(
              "tripDetail.inviteSubtitle",
              "Escribe el email de tu compañero de viaje para compartir esta maleta.",
            )}
          </Text>

          <TextInput
            label={t("tripDetail.inviteInput", "Email del invitado")}
            mode="outlined"
            value={inviteEmail}
            onChangeText={setInviteEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />

          <Button
            mode="contained"
            buttonColor="#000"
            icon="send"
            onPress={sendInvitation}
            loading={inviting}
            disabled={inviting || !inviteEmail.trim()}
            style={{ marginTop: 15 }}
          >
            {t("tripDetail.inviteBtn", "Enviar invitación")}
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
  content: { flex: 1, paddingHorizontal: 16 },

  tabsScroll: { flexGrow: 0, flexShrink: 0, marginTop: 10, marginBottom: 5 },
  tabsContainer: {
    paddingRight: 20,
    paddingBottom: 15,
    paddingTop: 5,
    alignItems: "center",
  },
  tabChip: {
    marginRight: 8,
    backgroundColor: "white",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    height: 36,
    justifyContent: "center",
  },

  emptyText: {
    textAlign: "center",
    color: "#666",
    marginTop: 40,
    fontStyle: "italic",
  },
  sectionHeader: {
    fontWeight: "bold",
    fontSize: 18,
    color: "#333",
    marginTop: 15,
    marginBottom: 5,
    backgroundColor: "#f5f5f5",
    paddingVertical: 5,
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
  modalLabel: {
    marginTop: 5,
    marginBottom: 5,
    color: "#555",
    fontWeight: "bold",
  },
  input: { marginBottom: 10, backgroundColor: "white" },
  suggestionsContainer: {
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 15,
    marginTop: -5,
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
  suggestionTitle: {
    fontWeight: "bold",
    color: "#666",
    marginBottom: 8,
    marginTop: 10,
  },
  accordionStyle: {
    backgroundColor: "white",
    borderRadius: 8,
    marginBottom: 8,
    elevation: 1,
  },
  accordionItem: { backgroundColor: "#fafafa", paddingLeft: 40 },
  suggestionActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    padding: 10,
    gap: 10,
    backgroundColor: "#fafafa",
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  magicContainer: {
    backgroundColor: "#F3E5F5",
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  magicTitle: { fontWeight: "bold", color: "#6A1B9A", marginBottom: 4 },
  magicSubtitle: { color: "#4A148C", fontSize: 13, marginBottom: 10 },
  magicButtonsRow: {
    flexDirection: "row",
    marginTop: 15,
    gap: 10,
    alignItems: "center",
  },
  magicMainBtn: { flex: 2 },
  flexButton: { flex: 1 },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  chip: { backgroundColor: "rgba(106, 27, 154, 0.1)" },
  weatherText: { fontSize: 12, color: "#666", fontStyle: "italic" },
  lockContainer: {
    flexDirection: "row",
    justifyContent: "space-between", // Empuja los elementos a los extremos
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 4,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  lockLabel: {
    marginLeft: 8, // Margen a la izquierda porque el Switch va antes
    fontWeight: "bold",
    color: "#666",
    fontSize: 14,
  },
});
