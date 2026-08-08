import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { Appbar, Menu } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import { supabase } from "../lib/supabase";
import { useTranslation } from "react-i18next";

export default function CustomHeader({
  title,
  subtitle,
  showBack = false,
  rightIcon,
  onRightPress,
  rightColor,
  showLogout = true,
}) {
  const navigation = useNavigation();
  const { i18n } = useTranslation();
  const [menuVisible, setMenuVisible] = useState(false);

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    setMenuVisible(false);
  };

  return (
    <Appbar.Header elevated={true} style={styles.header}>
      {showBack && <Appbar.BackAction onPress={() => navigation.goBack()} />}

      <Appbar.Content title={title} subtitle={subtitle} />

      {/* 👇 NUEVO MENÚ DE IDIOMAS 👇 */}
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <Appbar.Action
            icon="web"
            onPress={() => setMenuVisible(true)}
            color="#333"
          />
        }
      >
        <Menu.Item onPress={() => changeLanguage("es")} title="🇪🇸 Español" />
        <Menu.Item onPress={() => changeLanguage("en")} title="🇬🇧 English" />
      </Menu>

      {/* Si la pantalla nos pide un icono específico, lo pinta. Si no, pinta el de Salir por defecto */}
      {rightIcon ? (
        <Appbar.Action
          icon={rightIcon}
          onPress={onRightPress}
          color={rightColor}
        />
      ) : showLogout ? (
        <Appbar.Action icon="logout" onPress={handleSignOut} color="#FF3B30" />
      ) : null}
    </Appbar.Header>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "white",
  },
});
