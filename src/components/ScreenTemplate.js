import React from "react";
import { StyleSheet, View } from "react-native";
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
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  content: { flex: 1 },
});
