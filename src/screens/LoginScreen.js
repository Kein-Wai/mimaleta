import React, { useState } from "react";
import { StyleSheet, View, Alert, ImageBackground } from "react-native";
import { TextInput, Button, Text, Menu } from "react-native-paper";
import { supabase } from "../lib/supabase";

import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";

WebBrowser.maybeCompleteAuthSession();

import { useTranslation } from "react-i18next";

export default function LoginScreen() {
  const { t, i18n } = useTranslation();
  const [menuVisible, setMenuVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // --- ESTADOS DE LA UX ROBUSTA ---
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [loading, setLoading] = useState(false);

  // --- LOGIN CON EMAIL ---
  async function signInWithEmail() {
    const correoLimpio = email.trim();
    const passLimpia = password.trim();

    if (correoLimpio === "" || passLimpia === "") {
      Alert.alert(
        t("login.alerts.warningTitle"),
        t("login.alerts.emptyFields"),
      );
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: correoLimpio,
      password: passLimpia,
    });

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        Alert.alert(
          t("login.alerts.errorTitle"),
          t("login.alerts.invalidCredentials"),
        );
      } else {
        Alert.alert(t("login.alerts.errorTitle"), error.message);
      }
    }
    setLoading(false);
  }

  // --- REGISTRO CON EMAIL ---
  async function signUpWithEmail() {
    const correoLimpio = email.trim();
    const passLimpia = password.trim();
    const confirmPassLimpia = confirmPassword.trim();

    if (correoLimpio === "" || passLimpia === "") {
      Alert.alert(
        t("login.alerts.warningTitle"),
        t("login.alerts.emptyFields"),
      );
      return;
    }

    if (passLimpia !== confirmPassLimpia) {
      Alert.alert(
        t("login.alerts.attentionTitle"),
        t("login.alerts.passwordsDoNotMatch"),
      );
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: correoLimpio,
      password: passLimpia,
      options: {
        // 👇 Aquí indicamos a Supabase cómo volver a nuestra app 👇
        emailRedirectTo: "mimaleta://",
      },
    });

    if (error) {
      if (
        error.message.includes("User already registered") ||
        error.message.includes("already exists")
      ) {
        Alert.alert(
          t("login.alerts.helloAgainTitle"),
          t("login.alerts.emailExists"),
        );
      } else {
        Alert.alert(t("login.alerts.registerErrorTitle"), error.message);
      }
    } else if (
      data?.user &&
      data.user.identities &&
      data.user.identities.length === 0
    ) {
      Alert.alert(
        t("login.alerts.helloAgainTitle"),
        t("login.alerts.emailExistsAlert"),
      );
    } else {
      // 👇 Alerta inteligente: Cambia a login y limpia contraseñas tras registrar 👇
      Alert.alert(
        t("login.alerts.almostReadyTitle"),
        t("login.alerts.confirmEmail"),
        [
          {
            text: t("login.alerts.understoodButton"),
            onPress: () => {
              setIsLoginMode(true);
              setPassword("");
              setConfirmPassword("");
            },
          },
        ],
      );
    }
    setLoading(false);
  }

  // --- LOGIN CON GOOGLE ---
  async function signInWithGoogle() {
    try {
      const redirectUrl = AuthSession.makeRedirectUri({ scheme: "mimaleta" });
      console.log("🚪 Mi app está escuchando en esta URL:", redirectUrl);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) throw error;

      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUrl,
        );
        console.log("🌐 Resultado del navegador:", result.type);

        if (result.type === "success" && result.url) {
          const paramsString =
            result.url.split("#")[1] || result.url.split("?")[1];

          if (paramsString) {
            const params = paramsString.split("&").reduce((acc, current) => {
              const [key, value] = current.split("=");
              acc[key] = value;
              return acc;
            }, {});

            if (params.access_token && params.refresh_token) {
              const { error: sessionError } = await supabase.auth.setSession({
                access_token: params.access_token,
                refresh_token: params.refresh_token,
              });

              if (sessionError) throw sessionError;
              console.log("✅ ¡Sesión de Google iniciada con éxito!");
            }
          }
        }
      }
    } catch (error) {
      console.log("❌ Error con Google:", error);
      Alert.alert(t("login.alerts.googleErrorTitle"), error.message);
    }
  }

  return (
    <ImageBackground
      source={require("../../assets/login.jpeg")}
      style={styles.bgImage}
      resizeMode="cover"
    >
      <View style={styles.langContainer}>
        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchor={
            <Button
              mode="text"
              onPress={() => setMenuVisible(true)}
              textColor="#333"
              icon="chevron-down"
              contentStyle={{ flexDirection: "row-reverse" }}
            >
              {i18n.language.startsWith("es") ? "🇪🇸 ES" : "🇬🇧 EN"}
            </Button>
          }
        >
          <Menu.Item
            onPress={() => {
              i18n.changeLanguage("es");
              setMenuVisible(false);
            }}
            title="🇪🇸 Español"
          />
          <Menu.Item
            onPress={() => {
              i18n.changeLanguage("en");
              setMenuVisible(false);
            }}
            title="🇬🇧 English"
          />
        </Menu>
      </View>
      <View style={styles.container}>
        <Text variant="headlineLarge" style={styles.mainTitle}>
          {t("login.title")}🧳
        </Text>

        <Text variant="titleMedium" style={styles.subtitle}>
          {isLoginMode ? t("login.welcomeBack") : t("login.createAccount")}
        </Text>

        <TextInput
          label={t("login.emailLabel")}
          mode="outlined"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />

        <TextInput
          label={t("login.passwordLabel")}
          mode="outlined"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={true}
          autoCapitalize="none"
          style={styles.input}
        />

        {!isLoginMode && (
          <TextInput
            label={t("login.confirmPasswordLabel")}
            mode="outlined"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={true}
            autoCapitalize="none"
            style={styles.input}
          />
        )}

        <Button
          mode="contained"
          onPress={isLoginMode ? signInWithEmail : signUpWithEmail}
          loading={loading}
          disabled={loading}
          style={styles.button}
        >
          {isLoginMode ? t("login.loginButton") : t("login.registerButton")}
        </Button>

        {/* BOTÓN PARA CAMBIAR DE MODO */}
        <Button
          mode="text"
          onPress={() => setIsLoginMode(!isLoginMode)}
          style={{ marginBottom: 15 }}
        >
          {isLoginMode ? t("login.switchToRegister") : t("login.switchToLogin")}
        </Button>

        {/* SEPARADOR VISUAL */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>O</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* BOTÓN DE GOOGLE */}
        <Button
          mode="outlined"
          icon="google"
          onPress={signInWithGoogle}
          style={{ marginTop: 10, backgroundColor: "white" }}
          textColor="#DB4437"
        >
          {t("login.googleButton")}
        </Button>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bgImage: { flex: 1, width: "100%", height: "100%" },
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 30,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
  },
  mainTitle: {
    textAlign: "center",
    fontWeight: "bold",
    color: "#333",
  },
  subtitle: {
    textAlign: "center",
    marginBottom: 30,
    color: "#666",
    marginTop: 5,
  },
  input: {
    marginBottom: 15,
    backgroundColor: "white",
  },
  button: {
    marginTop: 10,
    paddingVertical: 5,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 15,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#ccc",
  },
  dividerText: {
    marginHorizontal: 10,
    color: "#888",
  },
  langContainer: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    backgroundColor: "rgba(255,255,255,0.7)",
    borderRadius: 20,
  },
});
