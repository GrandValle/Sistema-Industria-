import React, { useState, useContext, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Picker } from "@react-native-picker/picker";
import { AuthContext } from "../../contexts/AuthContext";
import { api } from "../../services/api";

type Operador = {
  id: number;
  nmUsuario: string;
};

export function LoginScreen() {
  const [modo, setModo] = useState<"selecionar" | "cadastrar">("selecionar");

  const [operadores, setOperadores] = useState<Operador[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [novoNome, setNovoNome] = useState("");
  const [senha, setSenha] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const { entrarNoTurno } = useContext(AuthContext);

  useEffect(() => {
    carregarOperadores();
  }, []);

  async function carregarOperadores() {
    try {
      const response = await api.get("/auth/operadores");
      setOperadores(response.data);
      if (response.data.length > 0) {
        setSelectedId(response.data[0].id);
      }
    } catch (error) {
      console.error("Erro ao carregar operadores:", error);
    } finally {
      setLoadingUsers(false);
    }
  }

  async function handleAcao() {
    if (senha.length < 3) {
      Alert.alert("Atenção", "A senha deve ter pelo menos 3 caracteres.");
      return;
    }

    setLoading(true);

    try {
      let response;

      if (modo === "selecionar") {
        if (!selectedId) {
          Alert.alert("Atenção", "Selecione um operador.");
          setLoading(false);
          return;
        }

        response = await api.post("/auth/app/login", {
          id: selectedId,
          senha: senha,
          role: "OPERADOR",
        });
      } else {
        if (novoNome.trim() === "") {
          Alert.alert("Atenção", "Digite o nome para cadastrar.");
          setLoading(false);
          return;
        }

        response = await api.post("/auth/app/cadastrar", {
          nome: novoNome.trim(),
          senha: senha,
          role: "OPERADOR",
        });
      }

      const idRealDoBanco = response.data.usuario?.id || response.data.id;
      const nomeOficial =
        response.data.usuario?.nome ||
        response.data.nmUsuario ||
        response.data.nome;

      const token = response.data.token;

      await entrarNoTurno(idRealDoBanco, nomeOficial, token);
    } catch (error: any) {
      const mensagemErro =
        error.response?.data?.error ||
        "Erro na autenticação. Verifique sua senha.";
      Alert.alert("Falha", mensagemErro);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.headerSection}>
            <View style={styles.iconCircle}>
              <MaterialCommunityIcons
                name="shield-lock-outline"
                size={48}
                color="#0F172A"
              />
            </View>
            <Text style={styles.title}>Controle de Produção</Text>
            <Text style={styles.subtitle}>
              Acesse com sua senha para iniciar
            </Text>
          </View>

          <View style={styles.formSection}>
            {/* ABAS */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, modo === "selecionar" && styles.tabActive]}
                onPress={() => {
                  setModo("selecionar");
                  setSenha("");
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    modo === "selecionar" && styles.tabTextActive,
                  ]}
                >
                  Entrar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, modo === "cadastrar" && styles.tabActive]}
                onPress={() => {
                  setModo("cadastrar");
                  setSenha("");
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    modo === "cadastrar" && styles.tabTextActive,
                  ]}
                >
                  Novo Cadastro
                </Text>
              </TouchableOpacity>
            </View>

            {/* CAMPO USUÁRIO (PICKER OU INPUT) */}
            {modo === "selecionar" ? (
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons
                  name="account-outline"
                  size={22}
                  color="#64748B"
                  style={styles.inputIcon}
                />
                {loadingUsers ? (
                  <ActivityIndicator
                    size="small"
                    color="#0F172A"
                    style={{ flex: 1 }}
                  />
                ) : (
                  <Picker
                    selectedValue={selectedId}
                    onValueChange={(itemValue) => setSelectedId(itemValue)}
                    style={{ flex: 1, color: "#0F172A" }}
                  >
                    {operadores.map((op) => (
                      <Picker.Item
                        key={op.id}
                        label={op.nmUsuario}
                        value={op.id}
                      />
                    ))}
                  </Picker>
                )}
              </View>
            ) : (
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons
                  name="account-plus-outline"
                  size={22}
                  color="#64748B"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nome do Operador"
                  value={novoNome}
                  onChangeText={setNovoNome}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={styles.inputContainer}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={22}
                color="#64748B"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Sua senha"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry={!showPassword}
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialCommunityIcons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleAcao}
              disabled={loading || loadingUsers}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="check-circle-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.buttonText}>
                    {modo === "selecionar"
                      ? "Confirmar Entrada"
                      : "Cadastrar Operador"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              ID da Sessão: {selectedId || "---"}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  scrollContent: {
    paddingHorizontal: 24,
    paddingVertical: 40,
    justifyContent: "center",
    flexGrow: 1,
  },
  headerSection: { alignItems: "center", marginBottom: 32 },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    elevation: 2,
  },
  title: { fontSize: 24, fontWeight: "800", color: "#0F172A", marginBottom: 8 },
  subtitle: { fontSize: 14, color: "#64748B", textAlign: "center" },
  formSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    elevation: 4,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 8 },
  tabActive: { backgroundColor: "#FFFFFF" },
  tabText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  tabTextActive: { color: "#0F172A" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 12,
    height: 56,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 16, color: "#0F172A" },
  button: {
    backgroundColor: "#0F172A",
    height: 56,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  footer: { marginTop: 24, alignItems: "center" },
  footerText: { fontSize: 11, color: "#94A3B8" },
});
