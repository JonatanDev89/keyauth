import { Layout } from "@/components/Layout";
import { DataTable } from "@/components/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Ban, UserCheck, Trash2, RefreshCw, RotateCcw } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Client {
  id: string;
  username: string;
  email: string | null;
  hwid: string | null;
  ip: string | null;
  subscription_expires: string | null;
  last_login: string | null;
  banned: boolean;
  ban_reason: string | null;
  created_at: string;
}

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchClients = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("app_users")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setClients(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const toggleBan = async (client: Client) => {
    const { error } = await supabase
      .from("app_users")
      .update({ 
        banned: !client.banned,
        ban_reason: !client.banned ? "Banido pelo admin" : null
      })
      .eq("id", client.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ 
        title: client.banned ? "Desbaneado" : "Banido", 
        description: `${client.username} foi ${client.banned ? "desbaneado" : "banido"}`
      });
      fetchClients();
    }
  };

  const deleteClient = async (client: Client) => {
    const { error } = await supabase
      .from("app_users")
      .delete()
      .eq("id", client.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Deletado", description: `${client.username} foi removido` });
      fetchClients();
    }
  };

  const resetHwid = async (client: Client) => {
    const { error } = await supabase
      .from("app_users")
      .update({ hwid: null })
      .eq("id", client.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "HWID Resetado", description: `HWID de ${client.username} foi resetado` });
      fetchClients();
    }
  };

  const filteredClients = clients.filter(
    (c) =>
      c.username.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.ip?.includes(search)
  );

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const getExpirationStatus = (expires: string | null) => {
    if (!expires) return { text: "Sem licença", isExpired: true };
    const expDate = new Date(expires);
    const now = new Date();
    if (expDate < now) return { text: "Expirado", isExpired: true };
    return { text: formatDate(expires), isExpired: false };
  };

  const columns = [
    { key: "username", label: "Usuário" },
    { key: "email", label: "Email", render: (c: Client) => c.email || "-" },
    {
      key: "hwid",
      label: "HWID",
      render: (c: Client) => (
        <code className="text-xs bg-muted px-2 py-1 rounded max-w-[100px] truncate block">
          {c.hwid || "-"}
        </code>
      ),
    },
    { key: "ip", label: "IP", render: (c: Client) => c.ip || "-" },
    {
      key: "subscription_expires",
      label: "Expira em",
      render: (c: Client) => {
        const status = getExpirationStatus(c.subscription_expires);
        return (
          <span className={`px-2 py-1 rounded text-xs border ${
            status.isExpired
              ? "bg-destructive/10 text-destructive border-destructive/20"
              : "bg-primary/10 text-primary border-primary/20"
          }`}>
            {status.text}
          </span>
        );
      },
    },
    {
      key: "last_login",
      label: "Último Login",
      render: (c: Client) => formatDate(c.last_login),
    },
    {
      key: "banned",
      label: "Status",
      render: (c: Client) => (
        <span
          className={`px-2 py-1 rounded text-xs border ${
            c.banned
              ? "bg-destructive/10 text-destructive border-destructive/20"
              : "bg-primary/10 text-primary border-primary/20"
          }`}
        >
          {c.banned ? "Banido" : "Ativo"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Ações",
      render: (c: Client) => (
        <div className="flex gap-1">
          {c.hwid && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-primary"
              onClick={() => resetHwid(c)}
              title="Resetar HWID"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8"
            onClick={() => toggleBan(c)}
            title={c.banned ? "Desbanir" : "Banir"}
          >
            {c.banned ? <UserCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-destructive"
            onClick={() => deleteClient(c)}
            title="Deletar"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground text-glow">Clientes</h1>
            <p className="text-muted-foreground mt-1">Gerencie seus usuários registrados</p>
          </div>
          <Button variant="outline" onClick={fetchClients} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por usuário, email ou IP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Carregando...</div>
        ) : (
          <DataTable columns={columns} data={filteredClients} />
        )}
      </div>
    </Layout>
  );
}
