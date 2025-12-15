import { Layout } from "@/components/Layout";
import { StatsCard } from "@/components/StatsCard";
import { Button } from "@/components/ui/button";
import { Users, Key, Terminal, Copy, Shield, Eye, EyeOff, RefreshCw } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface Application {
  id: string;
  name: string;
  secret: string;
  enabled: boolean;
  hwid_lock: boolean;
}

export default function Index() {
  const { user } = useAuth();
  const [app, setApp] = useState<Application | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [stats, setStats] = useState({
    totalClients: 0,
    totalLicenses: 0,
    usedLicenses: 0,
    availableLicenses: 0,
  });

  const apiEndpoint = "https://drhgfevzkfeipakrxrsi.supabase.co/functions/v1/keyauth";

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      // Fetch or create user's application
      let { data: apps } = await supabase
        .from("applications")
        .select("*")
        .eq("owner_id", user.id)
        .limit(1);

      if (!apps || apps.length === 0) {
        const { data: newApp, error } = await supabase
          .from("applications")
          .insert({ 
            name: "Minha Aplicação", 
            owner_id: user.id,
            hwid_lock: true 
          })
          .select()
          .single();

        if (!error && newApp) {
          setApp(newApp);
        }
      } else {
        setApp(apps[0]);
      }

      // Fetch stats for user's apps only
      const [clientsRes, licensesRes] = await Promise.all([
        supabase.from("app_users").select("id", { count: "exact" }),
        supabase.from("licenses").select("*"),
      ]);

      const licenses = licensesRes.data || [];
      const usedCount = licenses.filter((l) => l.used_count >= l.max_uses).length;

      setStats({
        totalClients: clientsRes.count || 0,
        totalLicenses: licenses.length,
        usedLicenses: usedCount,
        availableLicenses: licenses.length - usedCount,
      });
    };

    fetchData();
  }, [user]);

  const copyEndpoint = () => {
    navigator.clipboard.writeText(apiEndpoint);
    toast({
      title: "Copiado!",
      description: "Endpoint da API copiado",
    });
  };

  const copyApiKey = () => {
    if (app?.secret) {
      navigator.clipboard.writeText(app.secret);
      toast({
        title: "Copiado!",
        description: "API Key copiada - mantenha em segredo!",
      });
    }
  };

  const regenerateApiKey = async () => {
    if (!app) return;
    
    const newSecret = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    
    const { error } = await supabase
      .from("applications")
      .update({ secret: newSecret })
      .eq("id", app.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setApp({ ...app, secret: newSecret });
      toast({ 
        title: "API Key regenerada!", 
        description: "A key antiga foi invalidada" 
      });
    }
  };

  const toggleHwidLock = async (enabled: boolean) => {
    if (!app) return;
    
    const { error } = await supabase
      .from("applications")
      .update({ hwid_lock: enabled })
      .eq("id", app.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setApp({ ...app, hwid_lock: enabled });
      toast({ 
        title: enabled ? "HWID Lock ativado" : "HWID Lock desativado",
        description: enabled 
          ? "Usuários só poderão usar em um dispositivo" 
          : "Usuários podem usar em qualquer dispositivo"
      });
    }
  };

  const maskedSecret = app?.secret ? app.secret.substring(0, 8) + "..." + app.secret.substring(app.secret.length - 4) : "";

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground text-glow">
              Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Painel de controle KeyAuth
            </p>
          </div>
        </div>

        {/* API Configuration */}
        <div className="glass cyber-border rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-primary" />
            <h2 className="font-display font-semibold">Configuração da API</h2>
          </div>

          {/* API Endpoint */}
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              Endpoint da API
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-muted px-4 py-2 rounded font-mono text-sm text-primary">
                {apiEndpoint}
              </code>
              <Button variant="outline" size="icon" onClick={copyEndpoint}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* API Key (Secret) */}
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              Sua API Key (x-api-key header)
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-muted px-4 py-2 rounded font-mono text-sm text-accent">
                {showSecret ? app?.secret : maskedSecret}
              </code>
              <Button variant="outline" size="icon" onClick={() => setShowSecret(!showSecret)}>
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button variant="outline" size="icon" onClick={copyApiKey}>
                <Copy className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={regenerateApiKey} title="Regenerar API Key">
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-destructive">
              ⚠️ Nunca compartilhe sua API Key! Ela identifica sua aplicação.
            </p>
          </div>

          {/* HWID Lock Toggle */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div className="space-y-1">
              <Label className="text-sm font-medium">HWID Lock</Label>
              <p className="text-xs text-muted-foreground">
                Trava cada licença a um único dispositivo
              </p>
            </div>
            <Switch 
              checked={app?.hwid_lock ?? true}
              onCheckedChange={toggleHwidLock}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Clientes"
            value={stats.totalClients.toString()}
            icon={Users}
          />
          <StatsCard
            title="Total Keys"
            value={stats.totalLicenses.toString()}
            icon={Key}
          />
          <StatsCard
            title="Keys Usadas"
            value={stats.usedLicenses.toString()}
            icon={Key}
          />
          <StatsCard
            title="Keys Disponíveis"
            value={stats.availableLicenses.toString()}
            icon={Key}
          />
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link to="/licenses" className="block">
            <div className="glass cyber-border rounded-lg p-6 hover:border-primary/50 hover:box-glow transition-all cursor-pointer h-full">
              <Key className="w-8 h-8 text-primary mb-4" />
              <h3 className="font-display font-semibold mb-2">Gerar Keys</h3>
              <p className="text-sm text-muted-foreground">
                Crie novas licenças com tempo definido ou lifetime
              </p>
            </div>
          </Link>
          <Link to="/clients" className="block">
            <div className="glass cyber-border rounded-lg p-6 hover:border-primary/50 hover:box-glow transition-all cursor-pointer h-full">
              <Users className="w-8 h-8 text-primary mb-4" />
              <h3 className="font-display font-semibold mb-2">Ver Clientes</h3>
              <p className="text-sm text-muted-foreground">
                Gerencie usuários registrados via API
              </p>
            </div>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
