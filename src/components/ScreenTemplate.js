import React from "react";
import { StyleSheet, View, ImageBackground } from "react-native";
import CustomHeader from "./CustomHeader";

export default function ScreenTemplate({
  children,
  title,
  subtitle,
  showBack,
  rightIcon,
  onRightPress,
  rightColor,
  showLogout,
  backgroundImage, // <-- Nueva propiedad
}) {
  return (
    <View style={styles.container}>
      <CustomHeader
        title={title}
        subtitle={subtitle}
        showBack={showBack}
        rightIcon={rightIcon}
        onRightPress={onRightPress}
        rightColor={rightColor}
        showLogout={showLogout}
      />

      {/* Si hay imagen de fondo, usamos ImageBackground, si no, un View normal */}
      {backgroundImage ? (
        <ImageBackground
          source={{ uri: backgroundImage }}
          style={styles.bgImage}
          resizeMode="cover"
        >
          {/* Capa semitransparente para que el contenido se lea bien */}
          <View style={styles.overlay}>{children}</View>
        </ImageBackground>
      ) : (
        <View style={styles.content}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  content: { flex: 1 },
  bgImage: { flex: 1, width: "100%", height: "100%" },
  overlay: { flex: 1, backgroundColor: "rgba(255, 255, 255, 0.85)" }, // 85% de opacidad blanca
});
