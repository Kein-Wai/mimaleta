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
      {backgroundImage ? (
        <ImageBackground
          source={
            typeof backgroundImage === "string"
              ? { uri: backgroundImage }
              : backgroundImage
          }
          style={styles.bgImage}
          resizeMode="cover"
        >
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
