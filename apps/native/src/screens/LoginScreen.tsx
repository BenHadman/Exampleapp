import React from "react";
import { StyleSheet, View, Text, TouchableOpacity } from "react-native";
import { useSSO } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";

type OAuthStrategy = "oauth_strava";

const LoginScreen = () => {
  const router = useRouter();
  const { startSSOFlow } = useSSO();

  const onPressOAuth = async (strategy: OAuthStrategy) => {
    const { createdSessionId, setActive } = await startSSOFlow({ strategy: strategy as any });
    if (!createdSessionId || !setActive) return;
    await setActive({ session: createdSessionId });
    router.replace("/");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Marathon Predictor</Text>
      <Text style={styles.subtitle}>Sign in with Strava, or continue with mobile number in Clerk native auth screens.</Text>
      <TouchableOpacity style={styles.button} onPress={() => onPressOAuth("oauth_strava")}>
        <Text style={styles.buttonText}>Continue with Strava</Text>
      </TouchableOpacity>
      <Text style={styles.help}>Alternative: enable phone number authentication in Clerk dashboard and use the fallback sign-in form.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#fff" },
  title: { fontSize: 28, fontWeight: "700" },
  subtitle: { marginTop: 12, textAlign: "center", color: "#4b5563" },
  button: { marginTop: 24, backgroundColor: "#fc4c02", borderRadius: 8, paddingVertical: 14, paddingHorizontal: 22 },
  buttonText: { color: "white", fontWeight: "700" },
  help: { marginTop: 16, fontSize: 12, textAlign: "center", color: "#6b7280" },
});

export default LoginScreen;
