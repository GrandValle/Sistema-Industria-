import React, { createContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { api } from "../services/api";

type AuthContextData = {
  usuarioId: number | null;
  nomeOperador: string | null;

  entrarNoTurno: (id: number, nome: string, token: string) => Promise<void>;
  sairDoTurno: () => Promise<void>;
  carregando: boolean;
};

export const AuthContext = createContext<AuthContextData>(
  {} as AuthContextData,
);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [usuarioId, setUsuarioId] = useState<number | null>(null);
  const [nomeOperador, setNomeOperador] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregarDadosDoCofre() {
      try {
        const idSalvo = await AsyncStorage.getItem("@FabricaApp:usuarioId");
        const nomeSalvo = await AsyncStorage.getItem("@FabricaApp:nome");
        const tokenSalvo = await AsyncStorage.getItem("@FabricaApp:token");

        if (idSalvo && nomeSalvo && tokenSalvo) {
          api.defaults.headers.common["Authorization"] = `Bearer ${tokenSalvo}`;

          setUsuarioId(Number(idSalvo));
          setNomeOperador(nomeSalvo);
        }
      } catch (error) {
        console.error("Erro ao carregar dados do storage", error);
      } finally {
        setCarregando(false);
      }
    }
    carregarDadosDoCofre();
  }, []);

  async function entrarNoTurno(id: number, nome: string, token: string) {
    try {
      await AsyncStorage.setItem("@FabricaApp:usuarioId", String(id));
      await AsyncStorage.setItem("@FabricaApp:nome", nome);
      await AsyncStorage.setItem("@FabricaApp:token", token);

      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

      setUsuarioId(id);
      setNomeOperador(nome);

      console.log("✅ Autenticação concluída e Token configurado!");
    } catch (error) {
      console.error("Erro ao salvar dados do turno:", error);
      Alert.alert("Erro", "Não foi possível salvar os dados do login.");
    }
  }

  async function sairDoTurno() {
    try {
      await AsyncStorage.removeItem("@FabricaApp:usuarioId");
      await AsyncStorage.removeItem("@FabricaApp:nome");
      await AsyncStorage.removeItem("@FabricaApp:token");

      delete api.defaults.headers.common["Authorization"];

      setUsuarioId(null);
      setNomeOperador(null);
    } catch (error) {
      console.error("Erro ao sair do turno", error);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        usuarioId,
        nomeOperador,
        entrarNoTurno,
        sairDoTurno,
        carregando,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
