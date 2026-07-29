import "react-native-url-polyfill/auto";
import React from "react";
import AppNavigator from "./src/navigation/AppNavigator";
import {
  PaperProvider,
  MD3LightTheme as DefaultTheme,
} from "react-native-paper";
import "./src/i18n";

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: "#007BFF", // Tu azul principal
    secondary: "#FF3B30", // Rojo para alertas/salir
  },
};
export default function App() {
  return (
    <PaperProvider theme={theme}>
      <AppNavigator />
    </PaperProvider>
  );
}
