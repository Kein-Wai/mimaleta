import React from "react";
import { StyleSheet } from "react-native";
import { Appbar } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import { supabase } from "../lib/supabase";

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

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  return (
    <Appbar.Header elevated={true} style={styles.header}>
      {showBack && <Appbar.BackAction onPress={() => navigation.goBack()} />}

      <Appbar.Content title={title} subtitle={subtitle} />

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
