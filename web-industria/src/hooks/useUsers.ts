import { useState, useEffect } from "react";
import { api } from "@/services/api";

export function useUsers() {
  const [userMap, setUserMap] = useState<Record<number, string>>({});
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await api.get("/auth/operadores");

        const map = res.data.reduce((acc: any, user: any) => {
          acc[user.id] = user.nmUsuario;
          return acc;
        }, {});
        setUserMap(map);
      } catch (err) {
        console.error("Erro ao mapear usuários", err);
      } finally {
        setLoadingUsers(false);
      }
    }
    loadUsers();
  }, []);

  const getUsername = (id: number) => userMap[id] || `ID: ${id}`;

  return { getUsername, loadingUsers };
}
