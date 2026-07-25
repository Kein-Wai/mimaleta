import React, { useState } from "react";
import { StyleSheet, View, Alert } from "react-native";
import { TextInput, Button, Text } from "react-native-paper";
import { supabase } from "../lib/supabase";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function signInWithEmail() {
    const correoLimpio = email.trim();
    const passLimpia = password.trim();

    if (correoLimpio === "" || passLimpia === "") {
      Alert.alert("Aviso", "Por favor, rellena el email y la contraseña.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: correoLimpio,
      password: passLimpia,
    });

    if (error) Alert.alert("Error", error.message);
    setLoading(false);
  }

  async function signUpWithEmail() {
    const correoLimpio = email.trim();
    const passLimpia = password.trim();

    if (correoLimpio === "" || passLimpia === "") {
      Alert.alert("Aviso", "Por favor, rellena el email y la contraseña.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: correoLimpio,
      password: passLimpia,
    });

    if (error) Alert.alert("Error", error.message);
    else Alert.alert("¡Registrado!", "Usuario creado correctamente.");
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineLarge" style={styles.title}>
        Mi Maleta 🧳
      </Text>

      <TextInput
        label="Tu email"
        mode="outlined"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />

      <TextInput
        label="Tu contraseña"
        mode="outlined"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={true}
        autoCapitalize="none"
        style={styles.input}
      />

      <Button
        mode="contained"
        onPress={signInWithEmail}
        loading={loading}
        disabled={loading}
        style={styles.button}
      >
        Iniciar Sesión
      </Button>

      <Button
        mode="outlined"
        onPress={signUpWithEmail}
        disabled={loading}
        style={styles.button}
      >
        Crear Cuenta
      </Button>
    </View>
  );
}

// ¡Mira qué pequeño se ha quedado el StyleSheet!
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    padding: 20,
  },
  title: {
    textAlign: "center",
    fontWeight: "bold",
    marginBottom: 40,
    color: "#333",
  },
  input: {
    marginBottom: 15,
    backgroundColor: "white", // Para que no se vea el gris de fondo del contenedor
  },
  button: {
    marginTop: 10,
    paddingVertical: 5,
  },
});
